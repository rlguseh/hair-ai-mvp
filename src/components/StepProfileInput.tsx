"use client";

import React, { useRef, useState } from "react";
import {
  Camera,
  Image as ImageIcon,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { compressImageToBase64 } from "@/lib/imageCompress";
import CameraModal from "@/components/CameraModal";
import type {
  HairDensity,
  HairTexture,
  HairThickness,
} from "@/types/hairstyle";
import {
  TEXTURES,
  VOLUME_OPTIONS,
  THICKNESS_OPTIONS,
} from "@/components/hairOptions";

interface StepProfileInputProps {
  imageBase64: string | null;
  onImageChange: (base64: string | null) => void;
  hairTexture: HairTexture;
  onTextureChange: (texture: HairTexture) => void;
  hairDensity: HairDensity;
  onDensityChange: (density: HairDensity) => void;
  hairThickness: HairThickness;
  onThicknessChange: (thickness: HairThickness) => void;
  isMockMode: boolean;
  isAnalyzing: boolean;
  analyzeError: string | null;
  onNext: () => void;
}

export default function StepProfileInput({
  imageBase64,
  onImageChange,
  hairTexture,
  onTextureChange,
  hairDensity,
  onDensityChange,
  hairThickness,
  onThicknessChange,
  isMockMode,
  isAnalyzing,
  analyzeError,
  onNext,
}: StepProfileInputProps) {
  const albumInputRef = useRef<HTMLInputElement>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImageError(null);
    setIsCompressing(true);

    try {
      const compressed = await compressImageToBase64(file);
      onImageChange(compressed);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "이미지를 처리하는 중 오류가 발생했습니다.";
      setImageError(message);
    } finally {
      setIsCompressing(false);
    }
  }

  return (
    <div className="px-4 py-5 space-y-6 pb-28">
      {/* Short Intro */}
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-neutral-900 tracking-tight">
          나에게 맞는 헤어스타일 찾기
        </h2>
        <p className="text-xs text-neutral-500">
          정면 사진 1장과 내 모발 조건만 선택하면 바로 스타일을 시뮬레이션할 수
          있어요.
        </p>
      </div>

      {/* Photo Upload */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-neutral-900">1. 정면 사진</h3>
          {imageBase64 && (
            <button
              type="button"
              onClick={() => {
                onImageChange(null);
                setImageError(null);
              }}
              className="text-xs text-neutral-500 underline"
            >
              다시 올리기
            </button>
          )}
        </div>

        <p className="text-xs text-neutral-600 bg-neutral-100 rounded-xl px-3.5 py-2.5 leading-relaxed">
          팔을 쭉 펴고 눈높이에서 정면으로 찍어주세요. 사진은 합성을 위해
          외부 AI 서비스로 전송됩니다.
          {isMockMode && (
            <span className="block mt-1 font-semibold text-amber-800">
              (현재 테스트 모드: 사진이 외부로 전송되지 않습니다)
            </span>
          )}
          <span className="block mt-1 text-[11px] text-neutral-500">
            카톡 안에서는 기본 브라우저(사파리/크롬)로 열면 가장 잘 됩니다
          </span>
        </p>

        <input
          ref={albumInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {imageBase64 ? (
          <div className="relative rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 aspect-[3/4] max-h-72 mx-auto w-56">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageBase64}
              alt="업로드된 정면 사진"
              className="w-full h-full object-cover"
            />
            <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/70 text-white px-2.5 py-1 text-[11px] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              사진 준비 완료
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isCompressing}
              onClick={() => {
                setImageError(null);
                setIsCameraOpen(true);
              }}
              className="flex flex-col items-center justify-center gap-2 py-6 px-3 rounded-2xl border border-neutral-200 bg-white hover:bg-neutral-50 active:scale-[0.99] transition text-sm font-semibold disabled:opacity-50"
            >
              <Camera className="w-5 h-5 text-neutral-800" />
              <span>카메라 촬영</span>
            </button>
            <button
              type="button"
              disabled={isCompressing}
              onClick={() => albumInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 py-6 px-3 rounded-2xl border border-neutral-200 bg-white hover:bg-neutral-50 active:scale-[0.99] transition text-sm font-semibold disabled:opacity-50"
            >
              <ImageIcon className="w-5 h-5 text-neutral-800" />
              <span>앨범 선택</span>
            </button>
          </div>
        )}

        {imageError && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{imageError}</span>
          </div>
        )}
      </section>

      {/* Hair Condition Chips (3 groups) */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold text-neutral-900">2. 내 모발 조건</h3>

        {/* 1. 모질 */}
        <div className="space-y-2">
          <p className="text-xs text-neutral-500 font-medium">모질</p>
          <div className="flex flex-wrap gap-2">
            {TEXTURES.map((texture) => {
              const active = hairTexture === texture;
              return (
                <button
                  key={texture}
                  type="button"
                  onClick={() => onTextureChange(texture)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                    active
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
                  }`}
                >
                  {texture}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. 숱 */}
        <div className="space-y-2">
          <p className="text-xs text-neutral-500 font-medium">숱</p>
          <div className="flex flex-wrap gap-2">
            {VOLUME_OPTIONS.map((option) => {
              const active = hairDensity === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onDensityChange(option.value)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                    active
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. 굵기 */}
        <div className="space-y-2">
          <p className="text-xs text-neutral-500 font-medium">굵기</p>
          <div className="flex flex-wrap gap-2">
            {THICKNESS_OPTIONS.map((option) => {
              const active = hairThickness === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onThicknessChange(option.value)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                    active
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {analyzeError && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{analyzeError}</span>
        </div>
      )}

      {/* Sticky Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-4 pt-3 bg-gradient-to-t from-white via-white to-transparent pointer-events-auto">
          <button
            type="button"
            disabled={!imageBase64 || isCompressing || isAnalyzing}
            onClick={onNext}
            className="w-full py-3.5 px-4 rounded-xl bg-neutral-900 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:bg-neutral-800 active:scale-[0.99] transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>얼굴형 비율 측정 및 진단 중...</span>
              </>
            ) : (
              <>
                <span>다음: 내 얼굴형 무료 정밀 진단</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(base64) => {
          setImageError(null);
          onImageChange(base64);
        }}
        onFallbackError={(msg) => setImageError(msg)}
      />
    </div>
  );
}
