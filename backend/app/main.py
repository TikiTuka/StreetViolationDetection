import logging
import logging.config

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.requests import Request

from app.config import get_settings
from app.modules.yolo.router import router as yolo_router
from app.modules.map_points.router import router as map_points_router
from app.modules.images.router import router as images_router
from app.modules.violations.router import router as violations_router

logging.basicConfig(
    level=logging.INFO,
    format="%(levelname)s:     %(name)s - %(message)s",
)
logger = logging.getLogger(__name__)
settings = get_settings()

app = FastAPI(title="Street Violation Detection API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # dev: open; restrict in prod via BACKEND_CORS_ORIGINS
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(yolo_router, prefix="/api/detect", tags=["detection"])
app.include_router(map_points_router, prefix="/api/map", tags=["map"])
app.include_router(images_router, prefix="/api/images", tags=["images"])
app.include_router(violations_router, prefix="/api/violations", tags=["violations"])


# FastAPI's CORSMiddleware does NOT add headers when an exception escapes the
# ASGI scope (unhandled 500). This handler catches everything that slips through,
# converts it to a proper JSONResponse so the middleware can add CORS headers.
@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled exception on %s %s", request.method, request.url)
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc)},
    )


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
