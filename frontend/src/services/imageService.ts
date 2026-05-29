import { apiGet } from "./api";
import type { ImageDetail, ImageViolationsResponse } from "@/types";

export const fetchImageDetail = (providerImageId: string): Promise<ImageDetail> =>
  apiGet<ImageDetail>(`/api/images/${providerImageId}`);

export const fetchImageViolations = (providerImageId: string): Promise<ImageViolationsResponse> =>
  apiGet<ImageViolationsResponse>(`/api/violations/image/${providerImageId}`);
