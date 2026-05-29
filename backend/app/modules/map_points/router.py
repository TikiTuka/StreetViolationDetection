from fastapi import APIRouter, HTTPException, Query

from app.modules.map_points.schemas import MapPointsResponse
from app.modules.map_points.service import get_map_points

router = APIRouter()


@router.get("/points", response_model=MapPointsResponse)
def list_map_points(
    sample: int = Query(default=5000, ge=1, le=50_000, description="Number of points to randomly sample from the full dataset"),
) -> MapPointsResponse:
    try:
        return get_map_points(sample)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
