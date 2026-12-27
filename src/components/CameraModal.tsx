"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, X, AlertCircle, Loader2 } from "lucide-react";
import { compressVideoFrameToBase64 } from "@/lib/imageCompress";

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (base64: string) => void;
  onFallbackError?: (message: string) => void;
}

const CAMERA_UNAVAILABLE_MESSAGE =
  "카메라 권한이 필요하거나 HTTPS 환경에서만 지원됩니다. 아래 앨범 선택을 이용해 주세요.";

export default function CameraModal({
  isOpen,
  onClose,
  onCapture,
  onFallbackError,
}: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      return;
    }

    let cancelled = false;

    async function startCamera() {
      setIsLoading(true);
      setErrorMessage(null);

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        if (!cancelled) {
          setErrorMessage(CAMERA_UNAVAILABLE_MESSAGE);
          setIsLoading(false);
          onFallbackError?.(CAMERA_UNAVAILABLE_MESSAGE);
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          const name = err instanceof DOMException ? err.name : "";
          const msg =
            name === "NotAllowedError" ||
            name === "NotFoundError" ||
            name === "NotReadableError"
              ? CAMERA_UNAVAILABLE_MESSAGE
              : CAMERA_UNAVAILABLE_MESSAGE;
          setErrorMessage(msg);
          onFallbackError?.(msg);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, stopStream, onFallbackError]);

  function handleClose() {
    stopStream();
    onClose();
  }

  function handleCapture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    try {
      const base64 = compressVideoFrameToBase64(video);
      stopStream();
      onCapture(base64);
      onClose();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "사진 캡처 중 오류가 발생했습니다. 앨범 선택을 이용해 주세요.";
      setErrorMessage(message);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center">
      <div className="relative w-full max-w-md h-full max-h-[860px] bg-black flex flex-col justify-between overflow-hidden">
        {/* Top bar */}
        <div className="relative z-20 flex items-center justify-between px-4 pt-4 pb-2 bg-gradient-to-b from-black/70 to-transparent">
          <span className="text-xs font-semibold text-white/90">
            정면 카메라 촬영
          </span>
          <button
            type="button"
            onClick={handleClose}
            aria-label="닫기"
            className="p-2 rounded-full bg-white/15 text-white hover:bg-white/25 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Preview + Oval Face Guide */}
        <div className="relative flex-1 flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1]"
          />

          {/* Oval Guide Overlay */}
          {!errorMessage && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6">
              <div className="w-56 h-72 rounded-[50%] border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.42)]" />
              <p className="relative z-10 mt-5 text-xs font-semibold text-white bg-black/60 px-3.5 py-1.5 rounded-full text-center">
                얼굴을 가이드 안에 맞추고 눈높이에서 촬영해 주세요
              </p>
            </div>
          )}

          {isLoading && !errorMessage && (
            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-2 text-white">
              <Loader2 className="w-7 h-7 animate-spin" />
              <span className="text-xs font-medium">카메라 준비 중...</span>
            </div>
          )}

          {errorMessage && (
            <div className="absolute inset-0 bg-neutral-950/95 flex flex-col items-center justify-center px-6 text-center space-y-4">
              <AlertCircle className="w-10 h-10 text-rose-400" />
              <p className="text-sm text-white leading-relaxed font-medium">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 rounded-xl bg-white text-neutral-900 text-xs font-bold"
              >
                앨범 선택으로 돌아가기
              </button>
            </div>
          )}
        </div>

        {/* Bottom Controls */}
        <div className="relative z-20 px-6 pb-8 pt-4 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={handleClose}
            className="px-5 py-3 rounded-xl bg-white/15 text-white text-sm font-semibold hover:bg-white/25 transition"
          >
            닫기
          </button>
          <button
            type="button"
            disabled={isLoading || Boolean(errorMessage)}
            onClick={handleCapture}
            className="flex-1 max-w-[200px] py-3 px-5 rounded-xl bg-white text-neutral-900 text-sm font-bold flex items-center justify-center gap-2 hover:bg-neutral-100 active:scale-[0.98] transition disabled:opacity-40"
          >
            <Camera className="w-4 h-4" />
            촬영
          </button>
        </div>
      </div>
    </div>
  );
}
