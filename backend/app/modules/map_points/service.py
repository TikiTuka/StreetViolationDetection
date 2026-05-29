import logging
import math
import random

from app.db import get_supabase_client
from app.modules.map_points.schemas import MapPoint, MapPointsResponse

logger = logging.getLogger(__name__)

_SELECT_COLS = (
    "id, provider_image_id, sequence_id, latitude, longitude, "
    "captured_at, compass_angle, is_pano"
)
_PAGE_SIZE = 1000


def _get_total_count() -> int:
    client = get_supabase_client()
    resp = (
        client.table("mapillary_images")
        .select("id", count="exact")
        .limit(1)
        .execute()
    )
    total = resp.count
    if total is None:
        logger.warning("Could not get exact count from Supabase, falling back to 50000")
        return 50_000
    return int(total)


def get_map_points(sample: int = 5000) -> MapPointsResponse:
    total = _get_total_count()
    logger.info("mapillary_images total rows: %d, requested sample: %d", total, sample)

    if total == 0:
        return MapPointsResponse(points=[], total=0)

    # Number of 1000-row pages needed to cover the sample
    n_pages = math.ceil(sample / _PAGE_SIZE)

    # Divide the table into n_pages equal windows, pick one random offset per window.
    # This guarantees coverage across the full table (= diverse sequences) while
    # making exactly n_pages requests instead of total/1000 requests.
    max_offset = max(0, total - _PAGE_SIZE)
    window = max(1, (max_offset + 1) // n_pages)
    offsets = [
        random.randint(i * window, min((i + 1) * window - 1, max_offset))
        for i in range(n_pages)
    ]

    client = get_supabase_client()
    seen_ids: set[str] = set()
    all_rows: list[dict] = []

    for offset in offsets:
        resp = (
            client.table("mapillary_images")
            .select(_SELECT_COLS)
            .range(offset, offset + _PAGE_SIZE - 1)
            .execute()
        )
        for row in (resp.data or []):
            pid = row.get("provider_image_id")
            if pid and pid not in seen_ids:
                seen_ids.add(pid)
                all_rows.append(row)

    random.shuffle(all_rows)
    if len(all_rows) > sample:
        all_rows = all_rows[:sample]

    logger.info("Returning %d points from %d candidates", len(all_rows), len(seen_ids))
    points = [MapPoint(**row) for row in all_rows]
    return MapPointsResponse(points=points, total=len(points))
