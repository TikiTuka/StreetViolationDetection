"use client";

import { useCallback, useState } from "react";
import { fetchImageDetail, fetchImageViolations } from "@/services/imageService";
import type { ImageDetail, ImageViolationsResponse } from "@/types";

export function useImageDetail() {
  const [imageDetail, setImageDetail] = useState<ImageDetail | null>(null);
  const [violations, setViolations] = useState<ImageViolationsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [violationsLoading, setViolationsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [violationsError, setViolationsError] = useState<string | null>(null);

  const loadImage = useCallback(async (providerImageId: string) => {
    // Reset everything for the new selection
    setLoading(true);
    setError(null);
    setViolations(null);
    setViolationsError(null);
    setViolationsLoading(false);

    // Step 1: image metadata (fast — Supabase lookup)
    try {
      const detail = await fetchImageDetail(providerImageId);
      setImageDetail(detail);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không tải được ảnh");
      setLoading(false);
      return;
    }
    setLoading(false);

    // Step 2: violation analysis (slow — external LLM API)
    setViolationsLoading(true);
    try {
      const viol = await fetchImageViolations(providerImageId);
      setViolations(viol);
    } catch (err: unknown) {
      setViolationsError(
        err instanceof Error ? err.message : "Không phân tích được vi phạm"
      );
    } finally {
      setViolationsLoading(false);
    }
  }, []);

  return {
    imageDetail,
    violations,
    loading,
    violationsLoading,
    error,
    violationsError,
    loadImage,
  };
}
