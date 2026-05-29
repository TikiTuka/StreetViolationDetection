from datetime import datetime

from pydantic import BaseModel


class ViolationBBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float


class ImageViolation(BaseModel):
    label: str
    confidence: float
    description: str | None = None
    bbox: ViolationBBox | None = None


class ImageViolationsResponse(BaseModel):
    provider_image_id: str
    violations: list[ImageViolation]
    analyzed_at: datetime
    source: str
