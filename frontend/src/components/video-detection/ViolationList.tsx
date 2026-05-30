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
    <div className="flex h-full flex-col overflow-hidden">
      <div className="shrink-0 border-b border-slate-200 px-3 py-2 text-xs text-slate-500">
        <span className="font-semibold text-slate-700">{violations.length} vi phạm</span>
        {" "}phát hiện từ video
      </div>
      <div className="flex-1 overflow-y-auto">
        {violations.map((v, i) => (
          <ViolationRow key={v.filename} index={i + 1} violation={v} />
        ))}
      </div>
    </div>
  );
}

function ViolationRow({ index, violation: v }: { index: number; violation: ViolationImage }) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 px-3 py-2 hover:bg-slate-50">
      <div className="relative shrink-0">
        <img
          src={v.image_url}
          alt={v.filename}
          className="h-16 w-24 rounded object-cover bg-slate-900"
        />
        <span className="absolute left-1 top-1 rounded bg-black/60 px-1 py-0.5 text-[10px] font-mono text-white">
          #{index}
        </span>
      </div>
      <p className="flex-1 truncate text-xs text-slate-600" title={v.filename}>
        {v.filename}
      </p>
    </div>
  );
}
