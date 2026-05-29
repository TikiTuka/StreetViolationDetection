from fastapi import APIRouter

from app.modules.images.schemas import ImageDetail
from app.modules.images.service import get_image_detail

router = APIRouter()


@router.get("/{provider_image_id}", response_model=ImageDetail)
def get_image(provider_image_id: str) -> ImageDetail:
    return get_image_detail(provider_image_id)
