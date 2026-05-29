from fastapi import APIRouter, HTTPException

from app.modules.violations.schemas import ImageViolationsResponse
from app.modules.violations.service import get_image_violations

router = APIRouter()


@router.get("/image/{provider_image_id}", response_model=ImageViolationsResponse)
def get_violations_for_image(provider_image_id: str) -> ImageViolationsResponse:
    try:
        return get_image_violations(provider_image_id)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
