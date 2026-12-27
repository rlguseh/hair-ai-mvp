"use client";

import React, { useRef, useState } from "react";
import {
  Camera,
  Image as ImageIcon,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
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
    <div className="px-4 py-5 space-y-5 pb-28">
      {/* Hero Section (Above the fold) */}
      <section className="space-y-2.5">
        <span className="inline-block text-[11px] font-bold tracking-wider uppercase text-[#B89B5E]">
          MEN&apos;S GROOMING LAB
        </span>
        <h2 className="text-[22px] font-bold text-[#0F172A] tracking-tight leading-snug">
          내 얼굴형·중안부에 딱 맞는
          <br />
          훈남 헤어 &amp; 미용실 오더지
        </h2>
        <p className="text-[15px] text-[#334155] leading-relaxed">
          정면 사진 1장과 모발 조건으로 어울리는 스타일과 미용실 주문 멘트를
          바로 받아보세요.
        </p>
        <div className="inline-flex items-center gap-1.5 text-xs text-[#64748B] font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-[#B89B5E]" />
          <span>AI 분석은 참고 범위 · 정면 촬영 기준</span>
        </div>
      </section>

      {/* Photo Upload */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-[#0F172A] tracking-tight">
            1. 정면 사진
          </h3>
          {imageBase64 && !isAnalyzing && (
            <button
              type="button"
              onClick={() => {
                onImageChange(null);
                setImageError(null);
              }}
              className="text-xs font-semibold text-[#64748B] underline"
            >
              다시 올리기
            </button>
          )}
        </div>

        <input
          ref={albumInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {imageBase64 ? (
          <div className="relative rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#0F172A] aspect-[3/4] max-h-72 mx-auto w-56">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageBase64}
              alt="업로드된 정면 사진"
              className="w-full h-full object-cover"
            />
            {isAnalyzing ? (
              <div className="absolute inset-0 bg-[#0F172A]/45">
                <div className="animate-scanline absolute inset-x-0 h-0.5 bg-[#B89B5E] shadow-[0_0_12px_#B89B5E]" />
                <div className="absolute inset-x-0 bottom-3 flex justify-center">
                  <span className="text-[11px] font-bold text-[#F8F6F1] bg-[#0F172A]/85 px-3 py-1 rounded-full border border-[#B89B5E]/50">
                    얼굴 비율 랜드마크 스캔 중…
                  </span>
                </div>
              </div>
            ) : (
              <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#0F172A]/85 text-[#F8F6F1] px-2.5 py-1 text-[11px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#B89B5E]" />
                사진 준비 완료
              </div>
            )}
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
              className="flex flex-col items-center justify-center gap-2 py-5 px-3 rounded-xl border border-[#E2E8F0] bg-[#F8F6F1] hover:border-[#0F172A] active:scale-[0.99] transition text-[15px] font-bold text-[#0F172A] disabled:opacity-50"
            >
              <Camera className="w-5 h-5 text-[#0F172A]" />
              <span>카메라 촬영</span>
            </button>
            <button
              type="button"
              disabled={isCompressing}
              onClick={() => albumInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 py-5 px-3 rounded-xl border border-[#E2E8F0] bg-[#F8F6F1] hover:border-[#0F172A] active:scale-[0.99] transition text-[15px] font-bold text-[#0F172A] disabled:opacity-50"
            >
              <ImageIcon className="w-5 h-5 text-[#0F172A]" />
              <span>앨범 선택</span>
            </button>
          </div>
        )}

        <div className="text-xs text-[#64748B] leading-relaxed space-y-0.5">
          <p>
            팔을 쭉 펴고 눈높이에서 정면으로 찍어주세요.
            {isMockMode
              ? " (테스트 모드: 사진이 외부로 전송되지 않습니다)"
              : " 사진은 합성을 위해 외부 AI 서비스로 전송됩니다."}
          </p>
          <p className="text-[11px] text-[#64748B]">
            카톡 안에서는 기본 브라우저(사파리/크롬)로 열면 가장 잘 됩니다
          </p>
        </div>

        {imageError && (
          <div className="flex items-start gap-2 rounded-xl bg-[#F8F6F1] border border-[#B89B5E] px-3 py-2.5 text-xs text-[#0F172A]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B89B5E]" />
            <span>{imageError}</span>
          </div>
        )}
      </section>

      {/* Hair Condition Chips (3 groups) */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-4">
        <h3 className="text-[15px] font-bold text-[#0F172A] tracking-tight">
          2. 내 모발 조건
        </h3>

        {/* 1. 모질 */}
        <div className="space-y-2">
          <p className="text-xs text-[#64748B] font-semibold">모질</p>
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
                      ? "bg-[#0F172A] text-[#F8F6F1] border-[#0F172A]"
                      : "bg-[#F8F6F1] text-[#334155] border-[#E2E8F0] hover:border-[#64748B]"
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
          <p className="text-xs text-[#64748B] font-semibold">숱</p>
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
                      ? "bg-[#0F172A] text-[#F8F6F1] border-[#0F172A]"
                      : "bg-[#F8F6F1] text-[#334155] border-[#E2E8F0] hover:border-[#64748B]"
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
          <p className="text-xs text-[#64748B] font-semibold">굵기</p>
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
                      ? "bg-[#0F172A] text-[#F8F6F1] border-[#0F172A]"
                      : "bg-[#F8F6F1] text-[#334155] border-[#E2E8F0] hover:border-[#64748B]"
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
        <div className="flex items-start gap-2 rounded-xl bg-white border border-[#B89B5E] px-3 py-2.5 text-xs text-[#0F172A]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B89B5E]" />
          <span>{analyzeError}</span>
        </div>
      )}

      {/* Sticky Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-4 pt-3 bg-[#F8F6F1]/95 backdrop-blur border-t border-[#E2E8F0] pointer-events-auto">
          <button
            type="button"
            disabled={!imageBase64 || isCompressing || isAnalyzing}
            onClick={onNext}
            className="w-full py-3.5 px-4 rounded-xl bg-[#0F172A] text-[#F8F6F1] font-bold text-[15px] flex items-center justify-center gap-2 hover:bg-[#1E293B] active:scale-[0.99] transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#B89B5E]" />
                <span>얼굴형 비율 측정 및 진단 중...</span>
              </>
            ) : (
              <>
                <span>다음: 내 얼굴형 무료 정밀 진단</span>
                <ArrowRight className="w-4 h-4 text-[#B89B5E]" />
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
