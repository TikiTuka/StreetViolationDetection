import base64
import io
import logging
import os
import random
import tempfile
import time
import uuid
import xml.sax.saxutils as saxutils
import zipfile
from pathlib import Path, PurePosixPath

# Temp dir to cache result videos keyed by result_id
_VIDEO_CACHE_DIR = Path(tempfile.gettempdir()) / "svd_result_videos"
_VIDEO_CACHE_DIR.mkdir(exist_ok=True)

import boto3
import httpx
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import HTTPException

from app.config import get_settings
from app.modules.yolo.schemas import (
    BoundingBox,
    TrackResultResponse,
    TrackStatusResponse,
    TrackTaskResponse,
    VideoDetectionResponse,
    VideoUploadResponse,
    VideoViolation,
    ViolationImage,
)

logger = logging.getLogger(__name__)

_MOCK_LABELS = [
    "Vượt đèn đỏ", "Không đội mũ bảo hiểm", "Đi ngược chiều",
    "Vượt quá tốc độ", "Đỗ xe trái phép", "Không thắt dây an toàn",
    "Lấn làn đường", "Sử dụng điện thoại khi lái xe",
]
_FRAME_W, _FRAME_H = 640, 480
_SVG_W, _SVG_H = 320, 180


# ── Helpers ────────────────────────────────────────────────────────────────

def _get_r2_client():
    s = get_settings()
    return boto3.client(
        "s3",
        endpoint_url=f"https://{s.account_id}.r2.cloudflarestorage.com",
        aws_access_key_id=s.access_key,
        aws_secret_access_key=s.secret_key,
        region_name="auto",
    )


def _r2_credentials_ok() -> bool:
    s = get_settings()
    return bool(s.account_id and s.access_key and s.secret_key and s.r2_video_public_url)


# ── R2 upload ──────────────────────────────────────────────────────────────

def upload_video_to_r2(local_path: str, original_filename: str) -> VideoUploadResponse:
    s = get_settings()
    if not _r2_credentials_ok():
        raise HTTPException(503, "R2 credentials or R2_VIDEO_PUBLIC_URL not configured")

    ext = os.path.splitext(original_filename)[1].lower() or ".mp4"
    key = f"{uuid.uuid4().hex}{ext}"
    _ct = {"mp4": "video/mp4", "mov": "video/quicktime",
           "avi": "video/x-msvideo", "webm": "video/webm", "mkv": "video/x-matroska"}
    content_type = _ct.get(ext.lstrip("."), "video/octet-stream")

    try:
        r2 = _get_r2_client()
        with open(local_path, "rb") as f:
            r2.put_object(Bucket=s.r2_video_bucket, Key=key, Body=f, ContentType=content_type)
    except (BotoCoreError, ClientError) as exc:
        logger.exception("R2 upload failed")
        raise HTTPException(502, f"R2 upload error: {exc}") from exc

    url = f"{s.r2_video_public_url.rstrip('/')}/{key}"
    logger.info("Uploaded to R2: %s", url)
    return VideoUploadResponse(url=url, key=key)


def _upload_bytes_to_r2(data: bytes, key: str, content_type: str = "video/mp4") -> str:
    """Upload raw bytes to R2 and return public URL. Returns '' if R2 not configured."""
    if not _r2_credentials_ok():
        return ""
    s = get_settings()
    try:
        r2 = _get_r2_client()
        r2.put_object(Bucket=s.r2_video_bucket, Key=key, Body=data, ContentType=content_type)
        return f"{s.r2_video_public_url.rstrip('/')}/{key}"
    except Exception as exc:
        logger.warning("R2 upload failed for key %s: %s", key, exc)
        return ""


# ── Async YOLO tracking API ────────────────────────────────────────────────

def submit_track_task(video_url: str) -> TrackTaskResponse:
    api_url = _track_api_url()
    print(f"[TRACK] Submitting: POST {api_url}/track  video_url={video_url}", flush=True)
    try:
        resp = httpx.post(
            f"{api_url}/track",
            files={"video_url": (None, video_url)},
            timeout=30.0,
        )
        resp.raise_for_status()
        print(f"[TRACK] Response: {resp.text}", flush=True)
    except httpx.HTTPStatusError as exc:
        print(f"[TRACK] HTTP error {exc.response.status_code}: {exc.response.text}", flush=True)
        raise HTTPException(502, f"Track API returned {exc.response.status_code}") from exc
    except httpx.RequestError as exc:
        print(f"[TRACK] Request error: {exc}", flush=True)
        raise HTTPException(502, f"Track API unreachable: {exc}") from exc

    data = resp.json()
    result_id = data["result_id"]
    print(f"[TRACK] Task created, result_id={result_id}", flush=True)
    return TrackTaskResponse(result_id=result_id)


def get_track_status(result_id: str) -> TrackStatusResponse:
    api_url = _track_api_url()
    try:
        resp = httpx.get(f"{api_url}/status/{result_id}", timeout=10.0)
        resp.raise_for_status()
        print(f"[STATUS] result_id={result_id}  response={resp.text}", flush=True)
    except httpx.HTTPStatusError as exc:
        raise HTTPException(502, f"Status API returned {exc.response.status_code}") from exc
    except httpx.RequestError as exc:
        raise HTTPException(502, f"Status API unreachable: {exc}") from exc

    return TrackStatusResponse(**resp.json())


def get_track_result(result_id: str) -> TrackResultResponse:
    api_url = _track_api_url()
    logger.info("Fetching result zip for %s", result_id)
    try:
        resp = httpx.get(f"{api_url}/result/{result_id}", timeout=180.0)
        resp.raise_for_status()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(502, f"Result API returned {exc.response.status_code}") from exc
    except httpx.RequestError as exc:
        raise HTTPException(502, f"Result API unreachable: {exc}") from exc

    return _extract_zip(resp.content, result_id)


def get_cached_video_path(result_id: str) -> Path | None:
    p = _VIDEO_CACHE_DIR / f"{result_id}.mp4"
    return p if p.exists() else None


def _track_api_url() -> str:
    url = get_settings().yolo_track_api_url.strip()
    if not url:
        raise HTTPException(503, "YOLO_TRACK_API_URL not configured")
    return url.rstrip("/")


def _extract_zip(zip_bytes: bytes, result_id: str) -> TrackResultResponse:
    violations: list[ViolationImage] = []
    result_video_url = ""

    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
        names_lower = {n.lower(): n for n in zf.namelist()}

        # Read manifest to get exact file list
        manifest_key = names_lower.get("manifest.json")
        if manifest_key:
            import json as _json
            manifest = _json.loads(zf.read(manifest_key))
            violation_filenames: list[str] = manifest.get("violation_images", [])
        else:
            # Fallback: scan violations/ folder
            violation_filenames = [
                os.path.basename(n) for n in zf.namelist()
                if PurePosixPath(n).parts[0].lower() == "violations"
                and n.lower().endswith(".jpg")
            ]

        # Result video: tracking.mp4 — cache to disk, served via /result/{id}/video
        video_key = names_lower.get("tracking.mp4")
        if video_key:
            video_bytes = zf.read(video_key)
            cache_path = _VIDEO_CACHE_DIR / f"{result_id}.mp4"
            cache_path.write_bytes(video_bytes)
            result_video_url = f"/api/detect/result/{result_id}/video"
            logger.info("Result video cached: %s (%d bytes)", cache_path, len(video_bytes))

        # Violation images from violations/ folder
        for filename in violation_filenames:
            zip_path_key = names_lower.get(f"violations/{filename.lower()}")
            if zip_path_key is None:
                # Try finding by basename match
                zip_path_key = next(
                    (v for k, v in names_lower.items()
                     if os.path.basename(k) == filename.lower()),
                    None,
                )
            if zip_path_key:
                img_bytes = zf.read(zip_path_key)
                b64 = base64.b64encode(img_bytes).decode()
                violations.append(ViolationImage(
                    filename=filename,
                    image_b64=f"data:image/jpeg;base64,{b64}",
                ))

    logger.info("Extracted %d violations from zip", len(violations))
    return TrackResultResponse(
        result_video_url=result_video_url,
        violations=violations,
        violation_count=len(violations),
    )


# ── Legacy detection (kept for backward compat) ────────────────────────────

def detect_violations_from_video(video_path: str) -> VideoDetectionResponse:
    api_url = get_settings().yolo_api_url.strip()
    start = time.time()
    if api_url:
        return _call_external_api(video_path, api_url, start)
    return _mock_detection(start)


def detect_violations_from_url(video_url: str) -> VideoDetectionResponse:
    suffix = os.path.splitext(video_url.split("?")[0])[1] or ".mp4"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp_path = tmp.name
    try:
        with httpx.stream("GET", video_url, timeout=120.0) as resp:
            resp.raise_for_status()
            with open(tmp_path, "wb") as f:
                for chunk in resp.iter_bytes(chunk_size=65536):
                    f.write(chunk)
        return detect_violations_from_video(tmp_path)
    except httpx.HTTPStatusError as exc:
        raise HTTPException(502, f"Could not download video: {exc}") from exc
    finally:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)


def _call_external_api(video_path: str, api_url: str, start: float) -> VideoDetectionResponse:
    with open(video_path, "rb") as f:
        resp = httpx.post(f"{api_url}/detect", files={"video": f}, timeout=300.0)
    resp.raise_for_status()
    return VideoDetectionResponse(**resp.json())


def _mock_detection(start: float) -> VideoDetectionResponse:
    time.sleep(0.4)
    n = random.randint(2, 5)
    violations: list[VideoViolation] = []
    for _ in range(n):
        label = random.choice(_MOCK_LABELS)
        conf = round(random.uniform(0.60, 0.98), 2)
        bbox = BoundingBox(
            x1=float(random.randint(30, 200)), y1=float(random.randint(30, 150)),
            x2=float(random.randint(201, 500)), y2=float(random.randint(151, 380)),
        )
        violations.append(VideoViolation(
            label=label, confidence=conf,
            timestamp_sec=round(random.uniform(0.5, 60.0), 1),
            bbox=bbox, cropped_image_b64=_make_annotated_frame(label, conf, bbox),
        ))
    return VideoDetectionResponse(
        violations=violations, total_violations=n,
        processing_time_ms=round((time.time() - start) * 1000, 1), model_used="mock",
    )


def _make_annotated_frame(label: str, confidence: float, bbox: BoundingBox) -> str:
    sx, sy = _SVG_W / _FRAME_W, _SVG_H / _FRAME_H
    x1, y1 = int(bbox.x1 * sx), int(bbox.y1 * sy)
    x2, y2 = int(bbox.x2 * sx), int(bbox.y2 * sy)
    bw, bh = max(1, x2 - x1), max(1, y2 - y1)
    label_safe = saxutils.escape(label)
    tag_y = max(y1 - 2, 11)
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{_SVG_W}" height="{_SVG_H}">'
        f'<rect width="{_SVG_W}" height="{_SVG_H}" fill="#0f172a"/>'
        f'<line x1="0" y1="140" x2="{_SVG_W}" y2="140" stroke="#1e293b" stroke-width="1"/>'
        f'<rect x="{x1}" y="{y1}" width="{bw}" height="{bh}" fill="rgba(239,68,68,0.15)" stroke="#ef4444" stroke-width="1.5"/>'
        f'<rect x="{x1}" y="{tag_y-11}" width="{min(len(label_safe)*7+40,_SVG_W-x1)}" height="13" fill="#ef4444" rx="2"/>'
        f'<text x="{x1+3}" y="{tag_y}" fill="white" font-size="9" font-family="monospace" font-weight="bold">'
        f'{label_safe} {confidence*100:.0f}%</text></svg>'
    )
    return f"data:image/svg+xml;base64,{base64.b64encode(svg.encode()).decode()}"
