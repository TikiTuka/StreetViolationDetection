import { apiGet, apiPostForm, apiPostJson } from "./api";
import type {
  TrackResultResponse,
  TrackStatusResponse,
  TrackTaskResponse,
  VideoDetectionResponse,
} from "@/types";

export interface VideoUploadResponse {
  url: string;
  key: string;
}

// Upload video file to R2 via backend
export const uploadVideo = (file: File): Promise<VideoUploadResponse> => {
  const form = new FormData();
  form.append("video", file);
  return apiPostForm<VideoUploadResponse>("/api/detect/upload", form);
};

// Submit R2 video URL to async YOLO tracking
export const trackVideo = (videoUrl: string): Promise<TrackTaskResponse> =>
  apiPostJson<TrackTaskResponse>("/api/detect/track", { video_url: videoUrl });

// Poll tracking status
export const getTrackStatus = (resultId: string): Promise<TrackStatusResponse> =>
  apiGet<TrackStatusResponse>(`/api/detect/status/${resultId}`);

// Fetch final result (backend downloads zip, extracts, returns structured data)
export const getTrackResult = (resultId: string): Promise<TrackResultResponse> =>
  apiGet<TrackResultResponse>(`/api/detect/result/${resultId}`);

// Legacy — kept for backward compat
export const detectVideoByUrl = (url: string): Promise<VideoDetectionResponse> =>
  apiPostJson<VideoDetectionResponse>("/api/detect/video-url", { url });

export const detectVideoViolations = (file: File): Promise<VideoDetectionResponse> => {
  const form = new FormData();
  form.append("video", file);
  return apiPostForm<VideoDetectionResponse>("/api/detect/video", form);
};
