"use client";

import { useEffect, useRef, useState } from "react";

interface VideoUploaderProps {
  videoUrl: string | null;          // R2 URL of the uploaded source video
  resultVideoUrl: string | null;    // R2 URL of the YOLO result video
  uploading: boolean;
  uploadError: string | null;
  detecting: boolean;
  detectionStatus: string | null;
  onFileSelect: (file: File) => void;
  onDetect: () => void;
}

export default function VideoUploader({
  videoUrl,
  resultVideoUrl,
  uploading,
  uploadError,
  detecting,
  detectionStatus,
  onFileSelect,
  onDetect,
}: VideoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localBlob, setLocalBlob] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localBlob) URL.revokeObjectURL(localBlob);
    setLocalBlob(URL.createObjectURL(file));
    onFileSelect(file);
  };

  useEffect(() => {
    if (videoUrl && localBlob) {
      URL.revokeObjectURL(localBlob);
      setLocalBlob(null);
    }
  }, [videoUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClear = () => {
    if (localBlob) URL.revokeObjectURL(localBlob);
    setLocalBlob(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  // Priority: YOLO result > R2 upload > local blob
  const displayUrl = resultVideoUrl ?? videoUrl ?? localBlob;
  const isResult = !!resultVideoUrl;

  const buttonLabel = () => {
    if (uploading) return <Spinner label="Đang tải lên R2..." />;
    if (detecting) {
      const msg = detectionStatus === "processing" ? "YOLO đang xử lý..." : "Đang lấy kết quả...";
      return <Spinner label={msg} />;
    }
    return "Xác định vi phạm";
  };

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <input ref={inputRef} type="file" accept="video/*" className="hidden" onChange={handleFileChange} />

      {!displayUrl ? (
        <button
          onClick={() => inputRef.current?.click()}
          className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 text-sm text-slate-400 transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-500"
        >
          <VideoIcon />
          <span>Nhấn để chọn video</span>
          <span className="text-xs text-slate-300">MP4, AVI, MOV, MKV</span>
        </button>
      ) : (
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-slate-200 bg-black">
          <video key={displayUrl} src={displayUrl} controls className="h-full w-full object-contain" />

          {/* Upload overlay */}
          {uploading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60">
              <span className="h-7 w-7 animate-spin rounded-full border-4 border-white/20 border-t-white" />
              <span className="text-sm font-medium text-white">Đang tải lên R2...</span>
            </div>
          )}

          {/* Badge */}
          {!uploading && (
            <span className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-[10px] font-semibold text-white shadow ${isResult ? "bg-green-600/90" : "bg-orange-500/90"}`}>
              {isResult ? "YOLO Result" : "R2"}
            </span>
          )}

          {/* Clear button */}
          {!uploading && !detecting && (
            <button
              onClick={handleClear}
              className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-slate-600 shadow hover:bg-white"
              title="Xóa video"
            >
              <CloseIcon />
            </button>
          )}
        </div>
      )}

      {uploadError && <p className="text-xs text-red-500">Lỗi tải lên: {uploadError}</p>}

      <button
        onClick={onDetect}
        disabled={!videoUrl || uploading || detecting}
        className="rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-400"
      >
        {buttonLabel()}
      </button>
    </div>
  );
}

function Spinner({ label }: { label: string }) {
  return (
    <span className="flex items-center justify-center gap-2">
      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      {label}
    </span>
  );
}

function VideoIcon() {
  return (
    <svg className="h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
