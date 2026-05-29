import logging
import re
from datetime import datetime, timezone

import httpx
from fastapi import HTTPException

from app.config import get_settings
from app.db import get_supabase_client
from app.modules.violations.schemas import ImageViolation, ImageViolationsResponse

logger = logging.getLogger(__name__)


def get_image_violations(provider_image_id: str) -> ImageViolationsResponse:
    image_url = _build_image_url(provider_image_id)
    body = _call_caption_api(image_url)
    violations = _parse_body(body)
    return ImageViolationsResponse(
        provider_image_id=provider_image_id,
        violations=violations,
        analyzed_at=datetime.now(timezone.utc),
        source="caption_api",
    )


def _build_image_url(provider_image_id: str) -> str:
    """Look up sequence_id from Supabase and construct the R2 image URL."""
    client = get_supabase_client()
    response = (
        client.table("mapillary_images")
        .select("sequence_id")
        .eq("provider_image_id", provider_image_id)
        .limit(1)
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=404,
            detail=f"Image '{provider_image_id}' not found in database",
        )
    sequence_id = response.data[0].get("sequence_id")
    if not sequence_id:
        raise HTTPException(
            status_code=422,
            detail=f"Image '{provider_image_id}' has no sequence_id",
        )
    r2_url = get_settings().r2_public_url.rstrip("/")
    return f"{r2_url}/{sequence_id}/{provider_image_id}.jpg"


def _call_caption_api(image_url: str) -> str:
    """POST image URL to the caption/analysis API and return the body text."""
    api_url = get_settings().caption_api_url.strip()
    if not api_url:
        raise HTTPException(
            status_code=503,
            detail="CAPTION_API_URL is not configured",
        )

    logger.info("Calling caption API for image: %s", image_url)
    try:
        response = httpx.post(
            api_url,
            json={"url": image_url},
            timeout=90.0,
        )
        response.raise_for_status()
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="Caption API timed out") from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Caption API returned {exc.response.status_code}",
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Caption API unreachable: {exc}",
        ) from exc

    # The API may return either a JSON envelope {"body": "..."} or plain text directly.
    content_type = response.headers.get("content-type", "")
    if "application/json" in content_type:
        data = response.json()
        body: str = data.get("body", "") if isinstance(data, dict) else str(data)
    else:
        body = response.text

    logger.debug("Caption API body: %s", body[:200])
    return body


def _parse_body(body: str) -> list[ImageViolation]:
    """
    Parse numbered assessment lines into ImageViolation objects.

    Expected format:
        1. Vỉa hè: Bị chiếm dụng bởi xe máy và hàng hóa, không thông thoáng.
        2. Lòng đường & đỗ xe: Không thấy xe đỗ, không thể xác định tình trạng.
        ...
    """
    violations: list[ImageViolation] = []
    pattern = re.compile(r"^\d+\.\s*([^:]+):\s*(.+)$")

    for line in body.splitlines():
        line = line.strip()
        if not line:
            continue
        match = pattern.match(line)
        if match:
            violations.append(
                ImageViolation(
                    label=match.group(1).strip(),
                    confidence=1.0,
                    description=match.group(2).strip(),
                )
            )

    return violations
