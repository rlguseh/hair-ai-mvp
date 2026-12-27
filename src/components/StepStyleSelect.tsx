"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Clock,
  AlertTriangle,
  Sparkles,
  Scissors,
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

interface StyleThumbnailProps {
  styleId: string;
  styleName: string;
}

function StyleThumbnail({ styleId, styleName }: StyleThumbnailProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="w-16 h-16 rounded-xl bg-neutral-100 border border-neutral-200 flex flex-col items-center justify-center shrink-0 text-neutral-400">
        <Scissors className="w-5 h-5" />
      </div>
    );
  }

  return (
    <div className="w-16 h-16 rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/styles/${styleId}.jpg`}
        alt={styleName}
        onError={() => setHasError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

interface StepStyleSelectProps {
  hairstyles: Hairstyle[];
  recommendedStyleIds?: string[];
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
    <div className="px-4 py-4 space-y-4 pb-28">
      {/* Top Bar: Back + Uploaded Thumbnail + Selected Hair Badges */}
      <div className="flex items-center justify-between gap-2 bg-neutral-50 border border-neutral-200 rounded-xl p-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 hover:text-neutral-900 px-2 py-1 rounded-lg hover:bg-neutral-200/60 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          이전
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1 flex-wrap justify-end">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-neutral-700">
              {hairTexture} · {getVolumeShortLabel(hairDensity)} ·{" "}
              {getThicknessShortLabel(hairThickness)}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg overflow-hidden border border-neutral-200 shrink-0">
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
      <div className="grid grid-cols-2 gap-1.5 bg-neutral-100 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => setActiveTab("preset")}
          className={`py-2 rounded-lg text-xs font-bold transition ${
            activeTab === "preset"
              ? "bg-white text-neutral-900 shadow-sm"
              : "text-neutral-500 hover:text-neutral-800"
          }`}
        >
          추천 스타일 {orderedHairstyles.length}종
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("custom")}
          className={`py-2 rounded-lg text-xs font-bold transition ${
            activeTab === "custom"
              ? "bg-white text-neutral-900 shadow-sm"
              : "text-neutral-500 hover:text-neutral-800"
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
                className={`rounded-xl border p-3 cursor-pointer transition flex items-start gap-3 ${
                  isSelected
                    ? "border-neutral-900 bg-neutral-50 ring-1 ring-neutral-900"
                    : "border-neutral-200 bg-white hover:border-neutral-300"
                }`}
              >
                <StyleThumbnail styleId={style.id} styleName={style.name} />

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {recommendedStyleIds.includes(style.id) && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                          내 얼굴형 맞춤 추천
                        </span>
                      )}
                      {style.isTrending && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                          요즘 눈에 띄는
                        </span>
                      )}
                      <h3 className="text-sm font-bold text-neutral-900">
                        {style.name}
                      </h3>
                    </div>
                    {isSelected && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-900 text-white shrink-0">
                        선택됨
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-neutral-600 line-clamp-2 leading-snug">
                    {style.oneLineSummary}
                  </p>

                  <p className="text-[11px] text-rose-800 font-medium line-clamp-1">
                    여자 시선 포인트: {style.femaleAppealPoint}
                  </p>

                  <div className="flex items-center gap-2 flex-wrap pt-0.5">
                    <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
                      <Clock className="w-3 h-3" />
                      {style.stylingMinutes}
                    </span>
                    {thicknessFit === "하" && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                        <AlertTriangle className="w-3 h-3" />
                        손질 난이도 높음
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="custom-style-input"
              className="text-xs font-bold text-neutral-800"
            >
              원하는 스타일을 자유롭게 설명해 주세요
            </label>
            <span className="text-[11px] text-neutral-400">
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
            className="w-full rounded-xl border border-neutral-200 px-3.5 py-3 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900"
          />
          <p className="text-[11px] text-neutral-500 leading-relaxed">
            직접 입력한 스타일은 다음 단계에서 입력한 설명을 바탕으로
            적용됩니다.
          </p>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Sticky Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-4 pt-3 bg-gradient-to-t from-white via-white to-transparent pointer-events-auto">
          <button
            type="button"
            disabled={!canApply}
            onClick={onApply}
            className="w-full py-3.5 px-4 rounded-xl bg-neutral-900 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:bg-neutral-800 active:scale-[0.99] transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-4 h-4" />
            <span>내 얼굴에 적용하기</span>
          </button>
        </div>
      </div>

      {/* Bottom Preview Sheet */}
      {previewStyle && (
        <div
          className="fixed inset-0 z-30 bg-black/50 flex items-end justify-center"
          onClick={() => setPreviewStyle(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl max-h-[80vh] overflow-y-auto p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {previewStyle.isTrending && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                      요즘 눈에 띄는
                    </span>
                  )}
                  <h3 className="text-base font-bold text-neutral-900">
                    {previewStyle.name}
                  </h3>
                </div>
                <p className="text-xs text-neutral-500">
                  {previewStyle.oneLineSummary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewStyle(null)}
                aria-label="닫기"
                className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span className="px-2 py-1 rounded-md bg-neutral-100 text-neutral-700 font-medium">
                손질 {previewStyle.stylingMinutes}
              </span>
              <span className="px-2 py-1 rounded-md bg-emerald-50 text-emerald-800 font-medium">
                추천: {previewStyle.bestFaceShapes.join(", ")}
              </span>
              {previewStyle.avoidFaceShapes.length > 0 && (
                <span className="px-2 py-1 rounded-md bg-rose-50 text-rose-700 font-medium">
                  주의: {previewStyle.avoidFaceShapes.join(", ")}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                주요 장점
              </h4>
              <ul className="space-y-1 text-xs text-neutral-700 list-disc pl-4">
                {previewStyle.pros.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-rose-700 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                참고할 단점
              </h4>
              <ul className="space-y-1 text-xs text-neutral-700 list-disc pl-4">
                {previewStyle.cons.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setPreviewStyle(null)}
              className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-bold hover:bg-neutral-800 transition"
            >
              확인 (스타일 선택됨)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
