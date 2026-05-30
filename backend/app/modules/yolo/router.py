import os
import tempfile

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app.modules.yolo.schemas import (
    TrackResultResponse,
    TrackStatusResponse,
    TrackTaskResponse,
    VideoDetectionResponse,
    VideoUploadResponse,
)
from app.modules.yolo.service import (
    detect_violations_from_url,
    detect_violations_from_video,
    get_cached_video_path,
    get_track_result,
    get_track_status,
    submit_track_task,
    upload_video_to_r2,
)

router = APIRouter()

_VIDEO_EXTS = {".mp4", ".mov", ".avi", ".mkv", ".webm", ".flv", ".wmv"}


# ── R2 upload ──────────────────────────────────────────────────────────────

@router.post("/upload", response_model=VideoUploadResponse)
async def upload_video(video: UploadFile = File(...)) -> VideoUploadResponse:
    filename = video.filename or "video.mp4"
    ext = os.path.splitext(filename)[1].lower()
    is_video = (video.content_type and video.content_type.startswith("video/")) or ext in _VIDEO_EXTS
    if not is_video:
        raise HTTPException(400, f"File must be a video (got {video.content_type})")

    tmp_path: str | None = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext or ".mp4") as tmp:
            tmp.write(await video.read())
            tmp_path = tmp.name
        return upload_video_to_r2(tmp_path, filename)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(500, str(exc)) from exc
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)


# ── Async YOLO tracking ────────────────────────────────────────────────────

class TrackRequest(BaseModel):
    video_url: str


@router.post("/track", response_model=TrackTaskResponse)
def track_video(body: TrackRequest) -> TrackTaskResponse:
    if not body.video_url:
        raise HTTPException(400, "video_url is required")
    try:
        return submit_track_task(body.video_url)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(500, str(exc)) from exc


@router.get("/status/{result_id}", response_model=TrackStatusResponse)
def check_track_status(result_id: str) -> TrackStatusResponse:
    try:
        return get_track_status(result_id)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(500, str(exc)) from exc


@router.get("/result/{result_id}", response_model=TrackResultResponse)
def fetch_track_result(result_id: str) -> TrackResultResponse:
    try:
        return get_track_result(result_id)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(500, str(exc)) from exc


@router.get("/result/{result_id}/video")
def stream_result_video(result_id: str) -> FileResponse:
    path = get_cached_video_path(result_id)
    if path is None:
        raise HTTPException(404, "Video not found. Fetch the result first.")
    return FileResponse(path, media_type="video/mp4", filename="tracking.mp4")


# ── Legacy endpoints ───────────────────────────────────────────────────────

class VideoUrlRequest(BaseModel):
    url: str


@router.post("/video-url", response_model=VideoDetectionResponse)
def detect_from_url(body: VideoUrlRequest) -> VideoDetectionResponse:
    if not body.url:
        raise HTTPException(400, "url is required")
    try:
        return detect_violations_from_url(body.url)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(500, str(exc)) from exc


@router.post("/video", response_model=VideoDetectionResponse)
async def detect_video_violations(video: UploadFile = File(...)) -> VideoDetectionResponse:
    if not video.content_type or not video.content_type.startswith("video/"):
        raise HTTPException(400, "Uploaded file must be a video")
    suffix = os.path.splitext(video.filename or "video.mp4")[1] or ".mp4"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await video.read())
        tmp_path = tmp.name
    try:
        return detect_violations_from_video(tmp_path)
    finally:
        os.unlink(tmp_path)
