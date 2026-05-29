from datetime import datetime

from pydantic import BaseModel


class ImageDetail(BaseModel):
    provider_image_id: str
    sequence_id: str | None
    image_url: str
    latitude: float
    longitude: float
    captured_at: datetime | None
    compass_angle: float | None
    is_pano: bool
