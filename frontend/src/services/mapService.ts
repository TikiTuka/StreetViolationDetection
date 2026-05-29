import { apiGet } from "./api";
import type { MapPointsResponse } from "@/types";

export const fetchMapPoints = (sample = 5000): Promise<MapPointsResponse> =>
  apiGet<MapPointsResponse>(`/api/map/points?sample=${sample}`);
