"use client";

import { useEffect, useState } from "react";
import { fetchMapPoints } from "@/services/mapService";
import type { MapPoint } from "@/types";

export function useMapPoints() {
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // `cancelled` guards against React StrictMode double-invocation in dev,
    // which would otherwise fire two concurrent requests to the backend.
    let cancelled = false;

    fetchMapPoints(5000)
      .then((res) => { if (!cancelled) setPoints(res.points); })
      .catch((err: unknown) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Không thể tải dữ liệu bản đồ");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, []);

  return { points, loading, error };
}
