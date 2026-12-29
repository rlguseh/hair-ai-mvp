"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Clock,
  AlertTriangle,
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type {
  Hairstyle,
  HairTexture,
  HairDensity,
  HairThickness,
} from "@/types/hairstyle";
import {
  getThicknessShortLabel,
  getVolumeShortLabel,
} from "@/components/hairOptions";

const MAX_CUSTOM_LENGTH = 150;

interface StepStyleSelectProps {
  hairstyles: Hairstyle[];
  recommendedStyleIds?: string[];
  recommendedReasons?: Record<string, string>;
  imageBase64: string;
  hairTexture: HairTexture;
  hairDensity: HairDensity;
  hairThickness: HairThickness;
  selectedStyleId: string | null;
  onSelectStyle: (id: string | null) => void;
  customStyleText: string;
  onCustomStyleChange: (text: string) => void;
  errorMessage: string | null;
  onBack: () => void;
  onApply: () => void;
}

export default function StepStyleSelect({
  hairstyles,
  recommendedStyleIds = [],
  recommendedReasons = {},
  imageBase64,
  hairTexture,
  hairDensity,
  hairThickness,
  selectedStyleId,
  onSelectStyle,
  customStyleText,
  onCustomStyleChange,
  errorMessage,
  onBack,
  onApply,
}: StepStyleSelectProps) {
  const [activeTab, setActiveTab] = useState<"preset" | "custom">(
    customStyleText.trim() ? "custom" : "preset"
  );
  const [previewStyle, setPreviewStyle] = useState<Hairstyle | null>(null);

  const orderedHairstyles = useMemo(() => {
    const trending = hairstyles.filter((s) => s.isTrending);
    const others = hairstyles.filter((s) => !s.isTrending);
    return [...trending, ...others];
  }, [hairstyles]);

  const canApply =
    activeTab === "preset"
      ? Boolean(selectedStyleId)
      : customStyleText.trim().length > 0;

  return (
    <div className="px-4 py-4 space-y-4 pb-32">
      {/* Top Bar: Back + Uploaded Thumbnail + Selected Hair Badges */}
      <div className="flex items-center justify-between gap-2 bg-white border border-[#E2E8F0] rounded-xl p-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#334155] hover:text-[#0F172A] px-2 py-1 rounded-lg hover:bg-[#F8F6F1] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          이전
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F8F6F1] border border-[#E2E8F0] text-[#334155]">
            {hairTexture} · {getVolumeShortLabel(hairDensity)} ·{" "}
            {getThicknessShortLabel(hairThickness)}
          </span>
          <div className="w-9 h-9 rounded-lg overflow-hidden border border-[#E2E8F0] shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageBase64}
              alt="내 사진 썸네일"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* 2 Tabs */}
      <div className="grid grid-cols-2 gap-1.5 bg-white border border-[#E2E8F0] p-1 rounded-xl">
        <button
          type="button"
          onClick={() => setActiveTab("preset")}
          className={`py-2 rounded-lg text-xs font-bold transition ${
            activeTab === "preset"
              ? "bg-[#0F172A] text-[#F8F6F1]"
              : "text-[#64748B] hover:text-[#0F172A]"
          }`}
        >
          추천 스타일 {orderedHairstyles.length}종
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("custom")}
          className={`py-2 rounded-lg text-xs font-bold transition ${
            activeTab === "custom"
              ? "bg-[#0F172A] text-[#F8F6F1]"
              : "text-[#64748B] hover:text-[#0F172A]"
          }`}
        >
          직접 입력
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "preset" ? (
        <div className="space-y-2.5">
          {orderedHairstyles.map((style) => {
            const isSelected = selectedStyleId === style.id;
            const isRecommended = recommendedStyleIds.includes(style.id);
            const thicknessFit = style.hairThicknessFit[hairThickness];

            return (
              <div
                key={style.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  onSelectStyle(style.id);
                  onCustomStyleChange("");
                  setPreviewStyle(style);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectStyle(style.id);
                    onCustomStyleChange("");
                    setPreviewStyle(style);
                  }
                }}
                className={`rounded-2xl border p-4 cursor-pointer transition space-y-2 ${
                  isSelected
                    ? "border-[#0F172A] bg-white ring-1 ring-[#0F172A]"
                    : "border-[#E2E8F0] bg-white hover:border-[#64748B]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isRecommended && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0F172A] text-[#B89B5E]">
                          내 얼굴형 맞춤 추천
                        </span>
                      )}
                      {style.isTrending && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F8F6F1] text-[#334155] border border-[#E2E8F0]">
                          요즘 눈에 띄는
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#0F172A] tracking-tight">
                      {style.name}
                    </h3>
                  </div>

                  {isSelected && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#0F172A] text-[#F8F6F1] shrink-0">
                      선택됨
                    </span>
                  )}
                </div>

                <div className="border-l-2 border-[#B89B5E] pl-2.5 space-y-0.5">
                  <span className="text-[10px] font-bold text-[#B89B5E] block">
                    변화 포인트
                  </span>
                  <p className="text-xs font-medium text-[#0F172A] leading-snug">
                    {style.visualChangePoint}
                  </p>
                </div>

                {isRecommended && recommendedReasons[style.id] && (
                  <p className="text-xs text-[#334155] leading-snug">
                    <strong className="text-[#0F172A]">내 조건 매칭:</strong>{" "}
                    {recommendedReasons[style.id]}
                  </p>
                )}

                <div className="flex items-center gap-2 flex-wrap pt-0.5">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#334155] font-medium">
                    <Clock className="w-3 h-3 text-[#64748B]" />
                    손질 {style.stylingMinutes}
                  </span>
                  {thicknessFit === "하" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F8F6F1] text-[#334155] border border-[#B89B5E]">
                      <AlertTriangle className="w-3 h-3 text-[#B89B5E]" />
                      손질 난이도 높음
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="custom-style-input"
              className="text-xs font-bold text-[#0F172A]"
            >
              원하는 스타일을 자유롭게 설명해 주세요
            </label>
            <span className="text-[11px] text-[#64748B]">
              {customStyleText.length}/{MAX_CUSTOM_LENGTH}자
            </span>
          </div>
          <textarea
            id="custom-style-input"
            rows={4}
            maxLength={MAX_CUSTOM_LENGTH}
            value={customStyleText}
            onChange={(e) => {
              onCustomStyleChange(e.target.value);
              if (e.target.value.trim()) {
                onSelectStyle(null);
              }
            }}
            placeholder="예: 옆머리는 깔끔하게 다운펌하고 앞머리는 눈썹 위에서 자연스럽게 넘긴 짧은 댄디컷"
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8F6F1] px-3.5 py-3 text-[15px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0F172A]"
          />
          <p className="text-xs text-[#64748B] leading-relaxed">
            직접 입력한 스타일은 모발 3조건을 반영한 맞춤 미용실 오더지로
            생성됩니다.
          </p>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-start gap-2 rounded-xl bg-white border border-[#B89B5E] px-3.5 py-3 text-xs text-[#0F172A]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B89B5E]" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Sticky Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-4 pt-3 bg-[#F8F6F1]/95 backdrop-blur border-t border-[#E2E8F0] pointer-events-auto">
          <button
            type="button"
            disabled={!canApply}
            onClick={onApply}
            className="w-full py-3.5 px-4 rounded-xl bg-[#0F172A] text-[#F8F6F1] font-bold text-[15px] flex items-center justify-center gap-2 hover:bg-[#1E293B] active:scale-[0.99] transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-4 h-4 text-[#B89B5E]" />
            <span>내 얼굴에 적용하기</span>
          </button>
        </div>
      </div>

      {/* Bottom Preview Sheet */}
      {previewStyle && (
        <div
          className="fixed inset-0 z-30 bg-[#0F172A]/60 flex items-end justify-center"
          onClick={() => setPreviewStyle(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl max-h-[80vh] overflow-y-auto p-5 space-y-4 border-t border-[#E2E8F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {previewStyle.isTrending && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F8F6F1] text-[#334155] border border-[#E2E8F0]">
                      요즘 눈에 띄는
                    </span>
                  )}
                  <h3 className="text-lg font-bold text-[#0F172A] tracking-tight">
                    {previewStyle.name}
                  </h3>
                </div>
                <p className="text-xs text-[#64748B]">
                  {previewStyle.oneLineSummary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewStyle(null)}
                aria-label="닫기"
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F8F6F1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border-l-2 border-[#B89B5E] pl-2.5 space-y-0.5">
              <span className="text-[10px] font-bold text-[#B89B5E] block">
                변화 포인트
              </span>
              <p className="text-xs text-[#0F172A] font-medium leading-snug">
                {previewStyle.visualChangePoint}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span className="px-2.5 py-1 rounded-md bg-[#F8F6F1] text-[#334155] font-medium border border-[#E2E8F0]">
                손질 {previewStyle.stylingMinutes}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-[#0F172A] text-[#F8F6F1] font-medium">
                추천: {previewStyle.bestFaceShapes.join(", ")}
              </span>
              {previewStyle.avoidFaceShapes.length > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-white text-[#64748B] font-medium border border-[#E2E8F0]">
                  주의: {previewStyle.avoidFaceShapes.join(", ")}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-[#0F172A] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#B89B5E]" />
                주요 장점
              </h4>
              <ul className="space-y-1 text-xs text-[#334155] list-disc pl-4">
                {previewStyle.pros.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-[#334155] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 text-[#64748B]" />
                참고할 단점
              </h4>
              <ul className="space-y-1 text-xs text-[#64748B] list-disc pl-4">
                {previewStyle.cons.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setPreviewStyle(null)}
              className="w-full py-3 rounded-xl bg-[#0F172A] text-[#F8F6F1] text-[15px] font-bold hover:bg-[#1E293B] transition"
            >
              확인 (스타일 선택됨)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
