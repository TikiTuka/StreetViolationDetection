export interface MapPoint {
  id: number;
  provider_image_id: string;
  sequence_id: string | null;
  latitude: number;
  longitude: number;
  captured_at: string | null;
  compass_angle: number | null;
  is_pano: boolean;
}

export interface MapPointsResponse {
  points: MapPoint[];
  total: number;
}

export interface ImageDetail {
  provider_image_id: string;
  sequence_id: string | null;
  image_url: string;
  latitude: number;
  longitude: number;
  captured_at: string | null;
  compass_angle: number | null;
  is_pano: boolean;
}

export interface ViolationBBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ImageViolation {
  label: string;
  confidence: number;
  description?: string;
  bbox?: ViolationBBox;
}

export interface ImageViolationsResponse {
  provider_image_id: string;
  violations: ImageViolation[];
  analyzed_at: string;
  source: string;
}

export interface VideoViolation {
  label: string;
  confidence: number;
  timestamp_sec: number;
  bbox: ViolationBBox;
  cropped_image_b64?: string;
}

export interface VideoDetectionResponse {
  violations: VideoViolation[];
  total_violations: number;
  processing_time_ms: number;
  model_used: string;
}

// Async YOLO tracking API
export interface TrackTaskResponse {
  result_id: string;
}

export interface TrackStatusResponse {
  status: "processing" | "ready" | "error" | "not_found" | string;
  result_id: string;
  violation_count?: number;
  message?: string;
}

export interface ViolationImage {
  filename: string;
  image_url: string;
}

export interface TrackResultResponse {
  result_video_url: string;
  violations: ViolationImage[];
  violation_count: number;
}
