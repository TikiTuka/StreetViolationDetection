from pydantic import BaseModel


class BoundingBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float


class VideoViolation(BaseModel):
    label: str
    confidence: float
    timestamp_sec: float
    bbox: BoundingBox
    cropped_image_b64: str | None = None


class VideoDetectionResponse(BaseModel):
    violations: list[VideoViolation]
    total_violations: int
    processing_time_ms: float
    model_used: str


class VideoUploadResponse(BaseModel):
    url: str
    key: str


# ── Async YOLO tracking API ────────────────────────────────────────────────

class TrackTaskResponse(BaseModel):
    result_id: str


class TrackStatusResponse(BaseModel):
    status: str           # "processing" | "ready" | "error" | "not_found"
    result_id: str
    violation_count: int | None = None
    message: str | None = None


class ViolationImage(BaseModel):
    filename: str
    image_b64: str        # data:image/jpeg;base64,...


class TrackResultResponse(BaseModel):
    result_video_url: str
    violations: list[ViolationImage]
    violation_count: int
