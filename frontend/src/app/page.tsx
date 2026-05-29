"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import ImageViewer from "@/components/image-viewer/ImageViewer";
import VideoUploader from "@/components/video-detection/VideoUploader";
import ViolationList from "@/components/video-detection/ViolationList";
import { useImageDetail } from "@/hooks/useImageDetail";
import { useMapPoints } from "@/hooks/useMapPoints";
import { useVideoDetection } from "@/hooks/useVideoDetection";

const MapView = dynamic(() => import("@/components/map/MapView"), { ssr: false });

export default function HomePage() {
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

  const { points, loading: mapLoading, error: mapError } = useMapPoints();
  const {
    imageDetail, violations,
    loading: imageLoading, violationsLoading,
    error: imageError, violationsError,
    loadImage,
  } = useImageDetail();
  const {
    videoUrl, uploading, uploadError,
    detecting, detectError, detectionStatus,
    resultVideoUrl, resultViolations,
    upload, detect,
  } = useVideoDetection();

  const handlePointSelect = (id: string) => {
    setSelectedPointId(id);
    loadImage(id);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100">
      {/* ── Header ── */}
      <div className="fixed inset-x-0 top-0 z-50 flex h-12 items-center gap-3 bg-slate-800 px-5 shadow-md">
        <div className="h-2 w-2 rounded-full bg-blue-400" />
        <span className="text-sm font-semibold tracking-wide text-white">
          Hệ thống Phát hiện Vi phạm Đường phố
        </span>
        <span className="ml-auto text-xs text-slate-400">
          {points.length > 0 && `${points.length} điểm ảnh đã tải`}
        </span>
      </div>

      {/* ── Main area ── */}
      <div className="flex w-full gap-2 px-2 pb-2 pt-14">

        {/* ── Left panel ── */}
        <div className="flex w-1/2 flex-col gap-2">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <PanelHeader title="Bản đồ thu thập ảnh">
              {mapError && <span className="text-xs text-red-500">{mapError}</span>}
            </PanelHeader>
            <div className="flex-1 overflow-hidden">
              <MapView
                points={points}
                selectedId={selectedPointId}
                onPointSelect={handlePointSelect}
                loading={mapLoading}
              />
            </div>
          </div>

          <div className="flex h-[42%] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <PanelHeader title="Chi tiết ảnh & Vi phạm phát hiện" />
            <div className="min-h-0 flex-1 overflow-auto">
              <ImageViewer
                imageDetail={imageDetail}
                violations={violations}
                loading={imageLoading}
                violationsLoading={violationsLoading}
                error={imageError}
                violationsError={violationsError}
              />
            </div>
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className="flex w-1/2 flex-col gap-2">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <PanelHeader title="Phát hiện vi phạm từ video">
              <span className="text-xs text-slate-400">YOLO tracking API</span>
            </PanelHeader>
            <div className="min-h-0 flex-1 overflow-hidden">
              <VideoUploader
                videoUrl={videoUrl}
                resultVideoUrl={resultVideoUrl}
                uploading={uploading}
                uploadError={uploadError}
                detecting={detecting}
                detectionStatus={detectionStatus}
                onFileSelect={upload}
                onDetect={detect}
              />
            </div>
          </div>

          <div className="flex h-[40%] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <PanelHeader title="Danh sách vi phạm">
              {resultViolations.length > 0 && (
                <span className="text-xs text-slate-500">{resultViolations.length} ảnh</span>
              )}
            </PanelHeader>
            <div className="min-h-0 flex-1 overflow-hidden">
              <ViolationList
                violations={resultViolations}
                detecting={detecting}
                detectionStatus={detectionStatus}
                error={detectError}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PanelHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5">
      <span className="text-sm font-semibold text-slate-700">{title}</span>
      {children && <div className="ml-auto">{children}</div>}
    </div>
  );
}
