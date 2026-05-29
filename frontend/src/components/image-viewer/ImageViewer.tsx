"use client";

import type { ImageDetail, ImageViolation, ImageViolationsResponse } from "@/types";

interface ImageViewerProps {
  imageDetail: ImageDetail | null;
  violations: ImageViolationsResponse | null;
  loading: boolean;
  violationsLoading: boolean;
  error: string | null;
  violationsError: string | null;
}

export default function ImageViewer({
  imageDetail,
  violations,
  loading,
  violationsLoading,
  error,
  violationsError,
}: ImageViewerProps) {
  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <span className="text-sm text-slate-400">Đang tải ảnh...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center px-4">
        <span className="text-sm text-red-500">Lỗi: {error}</span>
      </div>
    );
  }

  if (!imageDetail) {
    return (
      <div className="flex h-full items-center justify-center">
        <span className="text-sm text-slate-400">Chọn một điểm trên bản đồ để xem ảnh</span>
      </div>
    );
  }

  return (
    <div className="flex h-full gap-3 overflow-hidden p-3">

      {/* Left: image + metadata */}
      <div className="flex w-2/5 flex-col gap-2">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
          <img
            src={imageDetail.image_url}
            alt={`Ảnh ${imageDetail.provider_image_id}`}
            className="h-36 w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).alt = "Không tải được ảnh";
              (e.target as HTMLImageElement).className = "h-36 w-full object-cover opacity-20";
            }}
          />
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs text-slate-600">
          <p className="mb-1 font-semibold text-slate-700">Thông tin ảnh</p>
          <p className="truncate">ID: {imageDetail.provider_image_id}</p>
          {imageDetail.captured_at && (
            <p>Thời gian: {new Date(imageDetail.captured_at).toLocaleString("vi-VN")}</p>
          )}
          {imageDetail.compass_angle !== null && (
            <p>Góc la bàn: {imageDetail.compass_angle}°</p>
          )}
          <p>
            Tọa độ: {imageDetail.latitude.toFixed(5)}, {imageDetail.longitude.toFixed(5)}
          </p>
        </div>
      </div>

      {/* Right: assessment cards */}
      <div className="flex w-3/5 flex-col overflow-hidden">
        <p className="mb-2 text-xs font-semibold text-slate-700">
          Đánh giá hiện trường
          {violations && (
            <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 font-normal text-slate-500">
              {violations.violations.length} hạng mục
            </span>
          )}
        </p>

        <div className="flex-1 overflow-auto">
          {violationsLoading ? (
            <ViolationsLoadingSkeleton />
          ) : violationsError ? (
            <p className="text-xs text-red-500">Lỗi phân tích: {violationsError}</p>
          ) : !violations || violations.violations.length === 0 ? (
            <p className="text-xs text-slate-400">Chưa có dữ liệu đánh giá</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {violations.violations.map((v) => (
                <AssessmentCard key={v.label} violation={v} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ViolationsLoadingSkeleton() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="mb-1 flex items-center gap-2 text-xs text-slate-400">
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-400" />
        <span>Đang phân tích ảnh bằng AI...</span>
      </div>
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-lg border border-slate-100 bg-slate-100 p-2"
          style={{ animationDelay: `${i * 80}ms` }}
        >
          <div className="mb-1.5 h-2.5 w-1/3 rounded bg-slate-200" />
          <div className="h-2 w-full rounded bg-slate-200" />
          <div className="mt-1 h-2 w-4/5 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

function AssessmentCard({ violation }: { violation: ImageViolation }) {
  const isIssue = violation.description
    ? !/không thấy|không có|không thể/i.test(violation.description)
    : false;

  return (
    <div
      className={`rounded-lg border p-2 text-xs ${
        isIssue ? "border-amber-200 bg-amber-50" : "border-slate-100 bg-slate-50"
      }`}
    >
      <p className={`mb-0.5 font-semibold ${isIssue ? "text-amber-700" : "text-slate-700"}`}>
        {violation.label}
      </p>
      <p className="leading-relaxed text-slate-600">{violation.description}</p>
    </div>
  );
}
