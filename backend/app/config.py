from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT_ENV = str(Path(__file__).parent.parent.parent / ".env")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_ROOT_ENV,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    supabase_url: str = ""
    supabase_service_key: str = ""
    r2_public_url: str = ""
    r2_bucket_name: str = "bigdata-street-violation-sequence"

    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    backend_cors_origins: str = "http://localhost:3000"

    # Leave empty to use built-in mock (development mode)
    yolo_api_url: str = ""
    caption_api_url: str = ""
    yolo_track_api_url: str = ""  # async YOLO track/status/result API

    # Cloudflare R2 — video bucket (separate from image bucket)
    access_key: str = ""       # R2 API access key
    secret_key: str = ""       # R2 API secret key
    account_id: str = ""       # Cloudflare account ID
    r2_video_bucket: str = "videos"          # R2 bucket name for uploaded videos
    r2_video_public_url: str = ""            # Public URL of the videos bucket

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.backend_cors_origins.split(",")]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
