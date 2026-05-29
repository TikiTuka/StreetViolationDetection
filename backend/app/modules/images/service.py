from fastapi import HTTPException

from app.config import get_settings
from app.db import get_supabase_client
from app.modules.images.schemas import ImageDetail

_SELECT_COLS = (
    "provider_image_id, sequence_id, latitude, longitude, "
    "captured_at, compass_angle, is_pano"
)


def get_image_detail(provider_image_id: str) -> ImageDetail:
    client = get_supabase_client()
    response = (
        client.table("mapillary_images")
        .select(_SELECT_COLS)
        .eq("provider_image_id", provider_image_id)
        .limit(1)
        .execute()
    )

    if not response.data:
        raise HTTPException(status_code=404, detail=f"Image '{provider_image_id}' not found")

    row = response.data[0]
    r2_url = get_settings().r2_public_url
    image_url = f"{r2_url}/{row['sequence_id']}/{row['provider_image_id']}.jpg"

    return ImageDetail(
        provider_image_id=row["provider_image_id"],
        sequence_id=row.get("sequence_id"),
        image_url=image_url,
        latitude=row["latitude"],
        longitude=row["longitude"],
        captured_at=row.get("captured_at"),
        compass_angle=row.get("compass_angle"),
        is_pano=row.get("is_pano", False),
    )
