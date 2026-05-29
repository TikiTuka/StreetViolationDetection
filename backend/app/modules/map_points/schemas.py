from datetime import datetime

from pydantic import BaseModel


class MapPoint(BaseModel):
    id: int
    provider_image_id: str
    sequence_id: str | None = None
    latitude: float
    longitude: float
    captured_at: datetime | None = None
    compass_angle: float | None = None
    is_pano: bool = False  # BOOLEAN column is nullable in DB


class MapPointsResponse(BaseModel):
    points: list[MapPoint]
    total: int
