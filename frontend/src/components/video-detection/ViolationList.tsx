"use client";

import type { ViolationImage } from "@/types";

interface ViolationListProps {
  violations: ViolationImage[];
  detecting: boolean;
  detectionStatus: string | null;
  error: string | null;
}

export default function ViolationList({
  violations,
  detecting,
  detectionStatus,
  error,
}: ViolationListProps) {
  if (error) {
    return (
      <div className="flex h-full items-center justify-center px-4">
        <span className="text-sm text-red-500">Lỗi: {error}</span>
      </div>
    );
  }

  if (detecting) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-blue-500" />
        <span className="text-sm text-slate-500">
          {detectionStatus === "processing" ? "YOLO đang xử lý video..." : "Đang tải kết quả..."}
        </span>
        {detectionStatus === "processing" && (
          <span className="text-xs text-slate-400">Có thể mất 1–2 phút</span>
        )}
      </div>
    );
  }

  if (violations.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <span className="text-sm text-slate-400">
          {detectionStatus === "ready"
            ? "Không phát hiện vi phạm nào"
            : "Tải video và bấm 'Xác định vi phạm'"}
        </span>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden p-3">
      <div className="mb-2 text-xs text-slate-500">
        <span className="font-semibold text-slate-700">{violations.length} vi phạm</span>
        {" "}phát hiện từ video
      </div>
      <div className="grid flex-1 grid-cols-2 gap-2 overflow-auto">
        {violations.map((v, i) => (
          <ViolationCard key={v.filename} index={i + 1} violation={v} />
        ))}
      </div>
    </div>
  );
}

function ViolationCard({ index, violation: v }: { index: number; violation: ViolationImage }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="relative bg-slate-900">
        <img
          src={v.image_b64}
          alt={v.filename}
          className="h-24 w-full object-cover"
        />
        <span className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1 py-0.5 text-[10px] font-mono text-white">
          #{index}
        </span>
      </div>
      <div className="p-2">
        <p className="truncate text-xs text-slate-500" title={v.filename}>
          {v.filename}
        </p>
      </div>
    </div>
  );
}
