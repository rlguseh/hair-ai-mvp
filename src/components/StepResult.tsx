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
  Heart,
  Scissors,
} from "lucide-react";
import type {
  CustomOrder,
  FaceShape,
  Hairstyle,
  HairTexture,
  HairDensity,
  HairThickness,
  MidFaceBand,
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
  matchedReason?: string | null;
  customOrder: CustomOrder | null;
  faceShape: FaceShape;
  midFaceBand: MidFaceBand;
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
  matchedReason,
  customOrder,
  faceShape,
  midFaceBand,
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
      `[${selectedStyle.name} 미용실 오더지]`,
      `- 옆·윗머리 기장: ${selectedStyle.lengthSpec.side} / ${selectedStyle.lengthSpec.frontTop}`,
      `- 뒷머리 · 다운펌: ${selectedStyle.lengthSpec.back} (다운펌 ${selectedStyle.lengthSpec.downPerm})`,
      `- 내 모발 조건: ${hairTexture} · ${volumeLabel} · ${thicknessLabel}`,
    ].join("\n");

    const combined = `${summaryBlock}\n\n[전체 주문 멘트]\n${selectedStyle.barberScript}\n\n[내 모발 굵기 맞춤 추가 요청]\n${thicknessNote.barberTip}`;
    await copyTextWithFallback(combined);
  }

  async function handleCopyCustomAll() {
    if (!customOrder) return;
    const summaryBlock = [
      "[직접 입력 기반 미용실 오더지]",
      ...customOrder.orderChecklist.map((item) => `- ${item}`),
    ].join("\n");

    const combined = `${summaryBlock}\n\n[전체 주문 멘트]\n${customOrder.barberScript}\n\n[내 모발 굵기 맞춤 추가 요청]\n${customOrder.thicknessTip}`;
    await copyTextWithFallback(combined);
  }

  return (
    <div className="px-4 py-4 space-y-4 pb-28">
      {/* Capture-Ready 2-Tier Viral Card */}
      <article className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
        {/* TIER 1: Core Header (Face Shape + Midface + Style Name + Female Appeal Point) */}
        <div className="p-4 space-y-3 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#0F172A] text-[#F8F6F1]">
              {faceShape} · 중안부 {midFaceBand}
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F8F6F1] border border-[#E2E8F0] text-[#334155]">
              {hairTexture} · {volumeLabel} · {thicknessLabel}
            </span>
            {selectedStyle && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F8F6F1] text-[#64748B]">
                <Clock className="w-3 h-3" />
                {selectedStyle.stylingMinutes}
              </span>
            )}
          </div>

          <h2 className="text-[22px] font-bold text-[#0F172A] tracking-tight leading-tight">
            {styleName}
          </h2>

          {selectedStyle && (
            <div className="space-y-2">
              {matchedReason && (
                <p className="text-xs text-[#334155] bg-[#F8F6F1] border border-[#E2E8F0] rounded-xl px-3 py-2 leading-snug">
                  <strong className="text-[#0F172A]">내 조건 매칭 · </strong>
                  {matchedReason}
                </p>
              )}
              <div className="flex items-start gap-2 rounded-xl bg-[#F8F6F1] border border-[#B89B5E]/60 px-3 py-2.5">
                <Heart className="w-4 h-4 shrink-0 mt-0.5 text-[#B89B5E]" />
                <p className="text-xs text-[#0F172A] font-semibold leading-snug">
                  <span className="text-[#B89B5E] font-bold">
                    여자 시선 포인트 ·{" "}
                  </span>
                  {selectedStyle.femaleAppealPoint}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Before / After Slider */}
        <div className="p-4 pb-3 space-y-2 border-b border-[#E2E8F0]">
          <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#0F172A] select-none">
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

            <span className="absolute top-3 left-3 text-[11px] font-bold px-2 py-0.5 rounded bg-[#0F172A]/80 text-[#F8F6F1]">
              Before
            </span>
            <span className="absolute top-3 right-3 text-[11px] font-bold px-2 py-0.5 rounded bg-[#0F172A]/85 text-[#B89B5E]">
              {isMock ? "미리보기(모의 결과)" : "After"}
            </span>

            <div
              className="absolute top-0 bottom-0 w-0.5 bg-[#F8F6F1] shadow-[0_0_6px_rgba(15,23,42,0.6)] pointer-events-none"
              style={{ left: `${sliderPos}%` }}
            >
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#F8F6F1] text-[#0F172A] shadow-md flex items-center justify-center border border-[#E2E8F0]">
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
            <p className="text-[11px] text-[#64748B] text-center font-medium">
              테스트 모드: 외부 API 호출 없이 모의 결과를 표시합니다 (좌우
              슬라이더 비교)
            </p>
          )}
        </div>

        {/* TIER 2: Practical Barber Order Checklist + Copy Button */}
        <div className="p-4 bg-[#0F172A] text-[#F8F6F1] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold tracking-wide text-[#B89B5E] uppercase">
              미용실 오더지 (디자이너에게 보여주세요)
            </h3>
            {thicknessFit && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${fitBadgeClass(
                  thicknessFit
                )}`}
              >
                굵기 적합도 {thicknessFit}
              </span>
            )}
          </div>

          {selectedStyle && thicknessNote ? (
            <>
              {/* Clean 3-row practical checklist */}
              <ul className="space-y-1.5 text-xs bg-[#1E293B] rounded-xl p-3 border border-[#334155]">
                <li className="flex items-start gap-2">
                  <span className="text-[#B89B5E] font-bold shrink-0">•</span>
                  <span>
                    <strong className="text-[#F8F6F1]">옆·윗머리 기장:</strong>{" "}
                    <span className="text-[#CBD5E1]">
                      {selectedStyle.lengthSpec.side} /{" "}
                      {selectedStyle.lengthSpec.frontTop}
                    </span>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#B89B5E] font-bold shrink-0">•</span>
                  <span>
                    <strong className="text-[#F8F6F1]">펌·질감/다운펌:</strong>{" "}
                    <span className="text-[#CBD5E1]">
                      {selectedStyle.lengthSpec.back} · 다운펌{" "}
                      {selectedStyle.lengthSpec.downPerm}
                    </span>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#B89B5E] font-bold shrink-0">•</span>
                  <span>
                    <strong className="text-[#F8F6F1]">
                      내 모발({thicknessLabel}) 보완:
                    </strong>{" "}
                    <span className="text-[#CBD5E1]">
                      {thicknessNote.barberTip}
                    </span>
                  </span>
                </li>
              </ul>

              <p className="text-xs leading-relaxed text-[#E2E8F0]">
                {selectedStyle.barberScript}
              </p>

              <button
                type="button"
                onClick={handleCopyPresetAll}
                className="w-full py-2.5 px-3 rounded-xl bg-[#B89B5E] text-[#0F172A] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#C5A059] active:scale-[0.99] transition"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>오더지 복사 완료</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>오더지 문장 한 번에 복사하기</span>
                  </>
                )}
              </button>
            </>
          ) : (
            customOrder && (
              <>
                <ul className="space-y-1.5 text-xs bg-[#1E293B] rounded-xl p-3 border border-[#334155]">
                  {customOrder.orderChecklist.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#B89B5E] font-bold shrink-0">
                        •
                      </span>
                      <span className="text-[#E2E8F0]">{item}</span>
                    </li>
                  ))}
                  <li className="flex items-start gap-2">
                    <span className="text-[#B89B5E] font-bold shrink-0">
                      •
                    </span>
                    <span className="text-[#CBD5E1]">
                      <strong className="text-[#F8F6F1]">
                        내 모발({thicknessLabel}) 보완:
                      </strong>{" "}
                      {customOrder.thicknessTip}
                    </span>
                  </li>
                </ul>

                <p className="text-xs leading-relaxed text-[#E2E8F0]">
                  {customOrder.barberScript}
                </p>

                <button
                  type="button"
                  onClick={handleCopyCustomAll}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#B89B5E] text-[#0F172A] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#C5A059] active:scale-[0.99] transition"
                >
                  {copiedScript ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>오더지 복사 완료</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>오더지 문장 한 번에 복사하기</span>
                    </>
                  )}
                </button>
              </>
            )
          )}

          {copyError && (
            <p className="text-[11px] text-[#B89B5E] font-medium">
              {copyError}
            </p>
          )}
        </div>

        {/* Bottom Viral Watermark & Trust Disclaimer */}
        <div className="px-4 py-3 bg-[#F8F6F1] border-t border-[#E2E8F0] space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#0F172A]">
            <span className="inline-flex items-center gap-1">
              <Scissors className="w-3 h-3 text-[#B89B5E]" />
              헤어핏 AI
            </span>
            <span className="font-mono text-[#64748B]">
              hair-ai-mvp.vercel.app
            </span>
          </div>
          <p className="text-[10px] text-[#64748B] leading-snug">
            AI 시뮬레이션 및 미용 전문가 일반 원칙 기반 (실제와 다를 수 있음 ·
            정면 촬영 기준)
          </p>
        </div>
      </article>

      {/* Pros & Cons Report (Below main capture card) */}
      {selectedStyle && thicknessNote && (
        <section className="space-y-4 rounded-2xl border border-[#E2E8F0] p-4 bg-white">
          <h3 className="text-sm font-bold text-[#0F172A] tracking-tight">
            스타일 장단점 리포트
          </h3>

          {thicknessFit === "하" && (
            <div className="flex items-center gap-1.5 rounded-lg bg-[#F8F6F1] border border-[#B89B5E] px-3 py-2 text-xs font-semibold text-[#0F172A]">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#B89B5E]" />
              <span>
                현재 선택한 모발 굵기에서는 손질 난이도가 높을 수 있어요
              </span>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-[#0F172A] flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#B89B5E]" />
              장점
            </h4>
            <div className="rounded-lg bg-[#F8F6F1] border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A] font-medium">
              <span className="font-bold">[{thicknessLabel} 모발 장점] </span>
              {thicknessNote.pros}
            </div>
            <ul className="space-y-1 text-xs text-[#334155] list-disc pl-4">
              {selectedStyle.pros.map((pro, idx) => (
                <li key={idx}>{pro}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-[#334155] flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-[#64748B]" />
              솔직한 단점
            </h4>
            <div className="rounded-lg bg-[#F8F6F1] border border-[#E2E8F0] px-3 py-2 text-xs text-[#334155] font-medium">
              <span className="font-bold">[{thicknessLabel} 모발 주의점] </span>
              {thicknessNote.cons}
            </div>
            <ul className="space-y-1 text-xs text-[#64748B] list-disc pl-4">
              {selectedStyle.cons.map((con, idx) => (
                <li key={idx}>{con}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Bottom 2 Action Buttons */}
      <div className="fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-4 pt-3 bg-[#F8F6F1]/95 backdrop-blur border-t border-[#E2E8F0] pointer-events-auto grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onTryAnotherStyle}
            className="py-3.5 px-3 rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] font-bold text-xs flex items-center justify-center gap-1.5 hover:border-[#0F172A] active:scale-[0.99] transition"
          >
            <RotateCcw className="w-4 h-4" />
            다른 스타일 해보기
          </button>
          <button
            type="button"
            onClick={onRetakePhoto}
            className="py-3.5 px-3 rounded-xl bg-[#0F172A] text-[#F8F6F1] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#1E293B] active:scale-[0.99] transition"
          >
            <Camera className="w-4 h-4 text-[#B89B5E]" />
            사진 다시 찍기
          </button>
        </div>
      </div>
    </div>
  );
}
