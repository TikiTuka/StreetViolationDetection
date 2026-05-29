"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getTrackResult, getTrackStatus, trackVideo, uploadVideo } from "@/services/videoService";
import type { ViolationImage } from "@/types";

export function useVideoDetection() {
  // Upload phase
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Detection phase
  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const [detectionStatus, setDetectionStatus] = useState<string | null>(null);

  // Results
  const [resultVideoUrl, setResultVideoUrl] = useState<string | null>(null);
  const [resultViolations, setResultViolations] = useState<ViolationImage[]>([]);

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollingRef.current !== null) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  // Clean up interval on unmount
  useEffect(() => () => stopPolling(), [stopPolling]);

  const upload = useCallback(async (file: File) => {
    stopPolling();
    setUploading(true);
    setUploadError(null);
    setVideoUrl(null);
    setResultVideoUrl(null);
    setResultViolations([]);
    setDetectError(null);
    setDetectionStatus(null);
    try {
      const { url } = await uploadVideo(file);
      setVideoUrl(url);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Upload thất bại");
    } finally {
      setUploading(false);
    }
  }, [stopPolling]);

  const detect = useCallback(async () => {
    if (!videoUrl) return;
    stopPolling();
    setDetecting(true);
    setDetectError(null);
    setDetectionStatus(null);
    setResultVideoUrl(null);
    setResultViolations([]);

    // Step 1: Submit tracking task
    let resultId: string;
    try {
      const { result_id } = await trackVideo(videoUrl);
      resultId = result_id;
      setDetectionStatus("processing");
    } catch (err: unknown) {
      setDetectError(err instanceof Error ? err.message : "Gửi task thất bại");
      setDetecting(false);
      return;
    }

    // Step 2: Poll status every 500ms
    pollingRef.current = setInterval(async () => {
      try {
        const statusData = await getTrackStatus(resultId);
        setDetectionStatus(statusData.status);

        if (statusData.status === "ready") {
          stopPolling();
          // Step 3: Fetch result zip (backend extracts & uploads to R2)
          try {
            const result = await getTrackResult(resultId);
            setResultVideoUrl(result.result_video_url || null);
            setResultViolations(result.violations);
          } catch (err: unknown) {
            setDetectError(err instanceof Error ? err.message : "Lấy kết quả thất bại");
          } finally {
            setDetecting(false);
          }
        } else if (statusData.status === "error") {
          stopPolling();
          setDetectError(statusData.message ?? "YOLO xử lý thất bại");
          setDetecting(false);
        }
      } catch (err: unknown) {
        stopPolling();
        setDetectError(err instanceof Error ? err.message : "Kiểm tra trạng thái thất bại");
        setDetecting(false);
      }
    }, 500);
  }, [videoUrl, stopPolling]);

  return {
    videoUrl,
    uploading,
    uploadError,
    detecting,
    detectError,
    detectionStatus,
    resultVideoUrl,
    resultViolations,
    upload,
    detect,
  };
}
