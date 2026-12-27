"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Clock,
  RotateCcw,
  Camera,
  MoveHorizontal,
  Info,
} from "lucide-react";
import type {
  CustomOrder,
  Hairstyle,
  HairTexture,
  HairDensity,
  HairThickness,
} from "@/types/hairstyle";
import {
  fitBadgeClass,
  getThicknessShortLabel,
  getVolumeShortLabel,
} from "@/components/hairOptions";

interface StepResultProps {
  originalImage: string;
  resultImage: string;
  isMock: boolean;
  styleName: string;
  selectedStyle: Hairstyle | null;
  customOrder: CustomOrder | null;
  hairTexture: HairTexture;
  hairDensity: HairDensity;
  hairThickness: HairThickness;
  onTryAnotherStyle: () => void;
  onRetakePhoto: () => void;
}

export default function StepResult({
  originalImage,
  resultImage,
  isMock,
  styleName,
  selectedStyle,
  customOrder,
  hairTexture,
  hairDensity,
  hairThickness,
  onTryAnotherStyle,
  onRetakePhoto,
}: StepResultProps) {
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  const thicknessLabel = getThicknessShortLabel(hairThickness);
  const volumeLabel = getVolumeShortLabel(hairDensity);
  const thicknessFit = selectedStyle
    ? selectedStyle.hairThicknessFit[hairThickness]
    : null;
  const thicknessNote = selectedStyle
    ? selectedStyle.thicknessNotes[hairThickness]
    : null;

  async function copyTextWithFallback(text: string) {
    setCopyError(null);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (!ok) throw new Error("execCommand copy failed");
      }
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      setCopyError(
        "클립보드 복사에 실패했습니다. 주문 멘트를 길게 눌러 직접 복사해 주세요."
      );
    }
  }

  async function handleCopyPresetAll() {
    if (!selectedStyle || !thicknessNote) return;
    const summaryBlock = [
      `[${selectedStyle.name} 기준 요약]`,
      `- 옆머리: ${selectedStyle.lengthSpec.side}`,
      `- 앞·윗머리: ${selectedStyle.lengthSpec.frontTop}`,
      `- 뒷머리: ${selectedStyle.lengthSpec.back}`,
      `- 다운펌: ${selectedStyle.lengthSpec.downPerm}`,
    ].join("\n");

    const combined = `${summaryBlock}\n\n[미용실 주문 멘트]\n${selectedStyle.barberScript}\n\n[내 모발 굵기 맞춤 추가 요청]\n${thicknessNote.barberTip}`;
    await copyTextWithFallback(combined);
  }

  async function handleCopyCustomAll() {
    if (!customOrder) return;
    const summaryBlock = [
      "[직접 입력 기반 맞춤 주문서 요약]",
      ...customOrder.orderChecklist.map((item) => `- ${item}`),
    ].join("\n");

    const combined = `${summaryBlock}\n\n[미용실 주문 멘트]\n${customOrder.barberScript}\n\n[내 모발 굵기 맞춤 추가 요청]\n${customOrder.thicknessTip}`;
    await copyTextWithFallback(combined);
  }

  return (
    <div className="px-4 py-5 space-y-5 pb-28">
      {/* Top Badges */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-neutral-900 text-white">
            {hairTexture} · {volumeLabel} · {thicknessLabel}
          </span>
          {selectedStyle ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-700">
              <Clock className="w-3 h-3" />
              아침 손질 {selectedStyle.stylingMinutes}
            </span>
          ) : (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              직접 입력 기반 맞춤 주문서
            </span>
          )}
          {thicknessFit && (
            <span
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${fitBadgeClass(
                thicknessFit
              )}`}
            >
              굵기 적합도 {thicknessFit}
            </span>
          )}
        </div>
        <h2 className="text-lg font-bold text-neutral-900">{styleName}</h2>
        {selectedStyle && (
          <p className="text-xs text-rose-800 bg-rose-50/70 border border-rose-100 rounded-lg px-2.5 py-1.5 font-medium">
            <strong className="font-bold">여자 시선 포인트:</strong>{" "}
            {selectedStyle.femaleAppealPoint}
          </p>
        )}
      </div>

      {/* Preset 4-cell lengthSpec mini summary card */}
      {selectedStyle && (
        <section className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 space-y-0.5">
            <span className="text-[10px] font-bold text-neutral-500 block">
              옆머리
            </span>
            <p className="text-xs font-semibold text-neutral-900 leading-snug">
              {selectedStyle.lengthSpec.side}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 space-y-0.5">
            <span className="text-[10px] font-bold text-neutral-500 block">
              앞·윗머리
            </span>
            <p className="text-xs font-semibold text-neutral-900 leading-snug">
              {selectedStyle.lengthSpec.frontTop}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 space-y-0.5">
            <span className="text-[10px] font-bold text-neutral-500 block">
              뒷머리
            </span>
            <p className="text-xs font-semibold text-neutral-900 leading-snug">
              {selectedStyle.lengthSpec.back}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 space-y-0.5">
            <span className="text-[10px] font-bold text-neutral-500 block">
              다운펌
            </span>
            <p className="text-xs font-semibold text-neutral-900 leading-snug">
              {selectedStyle.lengthSpec.downPerm}
            </p>
          </div>
        </section>
      )}

      {/* Before / After Slider */}
      <section className="space-y-2">
        <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 select-none">
          {/* After Image */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resultImage}
            alt="스타일 적용 결과 (After)"
            className={`absolute inset-0 w-full h-full object-cover ${
              isMock
                ? "contrast-[1.08] saturate-[1.12] brightness-[1.03]"
                : ""
            }`}
          />

          {/* Before Image */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={originalImage}
              alt="원본 사진 (Before)"
              className="w-full h-full object-cover"
            />
          </div>

          <span className="absolute top-3 left-3 text-[11px] font-bold px-2 py-0.5 rounded bg-black/65 text-white">
            Before
          </span>
          <span className="absolute top-3 right-3 text-[11px] font-bold px-2 py-0.5 rounded bg-black/75 text-amber-300">
            {isMock ? "미리보기(모의 결과)" : "After"}
          </span>

          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_6px_rgba(0,0,0,0.5)] pointer-events-none"
            style={{ left: `${sliderPos}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white text-neutral-900 shadow-lg flex items-center justify-center border border-neutral-200">
              <MoveHorizontal className="w-4 h-4" />
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            value={sliderPos}
            aria-label="Before / After 비교 슬라이더"
            onChange={(e) => setSliderPos(Number(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10"
          />
        </div>

        {isMock && (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-center font-medium">
            테스트 모드: 외부 API 호출 없이 모의 결과를 표시합니다 (슬라이더로
            비교 가능)
          </p>
        )}
      </section>

      {/* Preset Barber Script Card + Report */}
      {selectedStyle && thicknessNote ? (
        <>
          <section className="rounded-2xl bg-neutral-900 text-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-neutral-200">
                미용실 주문서 (그대로 보여주세요)
              </h3>
              <button
                type="button"
                onClick={handleCopyPresetAll}
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-100 transition"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    복사 완료
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    주문 멘트 전체 복사
                  </>
                )}
              </button>
            </div>

            <p className="text-xs leading-relaxed text-neutral-100">
              {selectedStyle.barberScript}
            </p>

            <div className="rounded-xl bg-neutral-800 border border-neutral-700 p-3 space-y-1">
              <span className="text-[11px] font-bold text-amber-300 block">
                [내 모발 굵기 맞춤 추가 요청] ({thicknessLabel})
              </span>
              <p className="text-xs leading-relaxed text-neutral-100">
                {thicknessNote.barberTip}
              </p>
            </div>
            {copyError && (
              <p className="text-[11px] text-rose-300 font-medium">
                {copyError}
              </p>
            )}
          </section>

          {/* Pros & Cons Report */}
          <section className="space-y-4 rounded-2xl border border-neutral-200 p-4 bg-white">
            <h3 className="text-sm font-bold text-neutral-900">
              스타일 장단점 리포트
            </h3>

            {thicknessFit === "하" && (
              <div className="flex items-center gap-1.5 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  현재 선택한 모발 굵기에서는 손질 난이도가 높을 수 있어요
                </span>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                장점
              </h4>
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 font-medium">
                <span className="font-bold">[{thicknessLabel} 모발 장점] </span>
                {thicknessNote.pros}
              </div>
              <ul className="space-y-1 text-xs text-neutral-700 list-disc pl-4">
                {selectedStyle.pros.map((pro, idx) => (
                  <li key={idx}>{pro}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-rose-700 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                솔직한 단점
              </h4>
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900 font-medium">
                <span className="font-bold">
                  [{thicknessLabel} 모발 주의점]{" "}
                </span>
                {thicknessNote.cons}
              </div>
              <ul className="space-y-1 text-xs text-neutral-700 list-disc pl-4">
                {selectedStyle.cons.map((con, idx) => (
                  <li key={idx}>{con}</li>
                ))}
              </ul>
            </div>
          </section>
        </>
      ) : (
        customOrder && (
          <section className="space-y-4">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 space-y-1">
              <span className="text-[11px] font-bold text-neutral-500 block">
                내가 입력한 스타일 원문
              </span>
              <p className="text-xs text-neutral-800 leading-relaxed">
                {customOrder.originalText}
              </p>
            </div>

            <div className="rounded-2xl bg-neutral-900 text-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-neutral-200">
                  맞춤 미용실 주문서
                </h3>
                <button
                  type="button"
                  onClick={handleCopyCustomAll}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-100 transition"
                >
                  {copiedScript ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      복사 완료
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      주문 멘트 전체 복사
                    </>
                  )}
                </button>
              </div>

              <ul className="space-y-1 text-xs text-neutral-200 list-disc pl-4">
                {customOrder.orderChecklist.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>

              <p className="text-xs leading-relaxed text-neutral-100 border-t border-neutral-800 pt-2.5">
                {customOrder.barberScript}
              </p>

              <div className="rounded-xl bg-neutral-800 border border-neutral-700 p-3 space-y-1">
                <span className="text-[11px] font-bold text-amber-300 block">
                  [내 모발 굵기 맞춤 추가 요청] ({thicknessLabel})
                </span>
                <p className="text-xs leading-relaxed text-neutral-100">
                  {customOrder.thicknessTip}
                </p>
              </div>
              {copyError && (
                <p className="text-[11px] text-rose-300 font-medium">
                  {copyError}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-neutral-100 border border-neutral-200 px-3.5 py-2.5 text-xs text-neutral-700">
              <Info className="w-4 h-4 shrink-0 text-neutral-600" />
              <span>{customOrder.note}</span>
            </div>
          </section>
        )
      )}

      <p className="text-[11px] text-neutral-400 text-center">
        미용 전문가 일반 원칙 기반 (실제 여성 설문 데이터 연동 예정)
      </p>

      {/* Bottom 2 Action Buttons */}
      <div className="fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-4 pt-3 bg-gradient-to-t from-white via-white to-transparent pointer-events-auto grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onTryAnotherStyle}
            className="py-3.5 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-neutral-50 active:scale-[0.99] transition"
          >
            <RotateCcw className="w-4 h-4" />
            다른 스타일 해보기
          </button>
          <button
            type="button"
            onClick={onRetakePhoto}
            className="py-3.5 px-3 rounded-xl bg-neutral-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-neutral-800 active:scale-[0.99] transition"
          >
            <Camera className="w-4 h-4" />
            사진 다시 찍기
          </button>
        </div>
      </div>
    </div>
  );
}
