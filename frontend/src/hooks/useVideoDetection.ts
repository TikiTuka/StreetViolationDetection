"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getTrackResult, getTrackStatus, trackVideo, uploadVideo } from "@/services/videoService";
import type { ViolationImage } from "@/types";

const POLL_INTERVAL_MS = 3000;

export function useVideoDetection() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const [detectionStatus, setDetectionStatus] = useState<string | null>(null);

  const [resultVideoUrl, setResultVideoUrl] = useState<string | null>(null);
  const [resultViolations, setResultViolations] = useState<ViolationImage[]>([]);

  // Holds the pending setTimeout id; cleared to cancel pending poll
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelPoll = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => () => cancelPoll(), [cancelPoll]);

  const upload = useCallback(async (file: File) => {
    cancelPoll();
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
  }, [cancelPoll]);

  const detect = useCallback(async () => {
    if (!videoUrl) return;
    cancelPoll();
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

    // Step 2: Poll with recursive setTimeout.
    // Each poll fires only AFTER the previous request completes — no overlap.
    const poll = async () => {
      try {
        const statusData = await getTrackStatus(resultId);
        setDetectionStatus(statusData.status);

        if (statusData.status === "ready") {
          // Step 3: Fetch result zip
          try {
            const result = await getTrackResult(resultId);
            setResultVideoUrl(result.result_video_url || null);
            setResultViolations(result.violations);
          } catch (err: unknown) {
            setDetectError(err instanceof Error ? err.message : "Lấy kết quả thất bại");
          } finally {
            setDetecting(false);
          }
        } else if (statusData.status === "processing") {
          // Only "processing" → schedule next poll
          timeoutRef.current = setTimeout(poll, POLL_INTERVAL_MS);
        } else {
          // "error", "not_found", or any unknown status → stop
          const msg = statusData.message ?? `Task không hợp lệ (status: ${statusData.status})`;
          setDetectError(msg);
          setDetecting(false);
        }
      } catch (err: unknown) {
        setDetectError(err instanceof Error ? err.message : "Kiểm tra trạng thái thất bại");
        setDetecting(false);
      }
    };

    // First poll after initial delay
    timeoutRef.current = setTimeout(poll, POLL_INTERVAL_MS);
  }, [videoUrl, cancelPoll]);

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
