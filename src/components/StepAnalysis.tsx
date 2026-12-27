"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Info,
  Heart,
} from "lucide-react";
import type {
  AnalyzeResponse,
  DebugLandmarks,
  FaceMetrics,
  FaceShape,
  Hairstyle,
  MidFaceBand,
} from "@/types/hairstyle";
import FaceDebugOverlay from "@/components/FaceDebugOverlay";

const FACE_SHAPES: FaceShape[] = [
  "계란형",
  "둥근형",
  "각진형",
  "긴형",
  "역삼각형",
  "하트형",
];

const MID_FACE_OPTIONS: Array<{ value: MidFaceBand; label: string }> = [
  { value: "짧은 편", label: "짧음" },
  { value: "평균 범위", label: "보통" },
  { value: "긴 편", label: "김" },
];

interface StepAnalysisProps {
  imageBase64: string;
  analysis: AnalyzeResponse;
  metrics: FaceMetrics | null;
  debugLandmarks: DebugLandmarks | null;
  ratioSum: number | null;
  failureReason: string | null;
  analyzeDurationMs: number | null;
  fallbackMessage: string | null;
  selectedFaceShape: FaceShape;
  onFaceShapeChange: (shape: FaceShape) => void;
  selectedMidFaceBand: MidFaceBand;
  onMidFaceBandChange: (band: MidFaceBand) => void;
  hairstyles: Hairstyle[];
  onSelectRecommendedStyle: (styleId: string) => void;
  onGoToAllStyles: () => void;
  onBack: () => void;
}

export default function StepAnalysis({
  imageBase64,
  analysis,
  metrics,
  debugLandmarks,
  ratioSum,
  failureReason,
  analyzeDurationMs,
  fallbackMessage,
  selectedFaceShape,
  onFaceShapeChange,
  selectedMidFaceBand,
  onMidFaceBandChange,
  hairstyles,
  onSelectRecommendedStyle,
  onGoToAllStyles,
  onBack,
}: StepAnalysisProps) {
  const [showDebug, setShowDebug] = useState<boolean>(false);
  const isDev = process.env.NODE_ENV === "development";

  const recommendedStyles = analysis.recommendedStyleIds
    .map((id) => hairstyles.find((h) => h.id === id))
    .filter((h): h is Hairstyle => Boolean(h));

  const avoidStyle = hairstyles.find((h) => h.id === analysis.avoidStyleId);

  return (
    <div className="px-4 py-4 space-y-5 pb-28">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#334155] hover:text-[#0F172A] px-2 py-1 rounded-lg hover:bg-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          이전
        </button>

        <div className="flex items-center gap-1.5">
          {isDev && (
            <button
              type="button"
              onClick={() => setShowDebug((prev) => !prev)}
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition ${
                showDebug
                  ? "bg-[#0F172A] text-[#B89B5E] border-[#0F172A]"
                  : "bg-white text-[#334155] border-[#E2E8F0] hover:border-[#64748B]"
              }`}
            >
              디버그 보기 {showDebug ? "ON" : "OFF"}
            </button>
          )}
          {analysis.mock && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#64748B] border border-[#E2E8F0]">
              모의 진단 결과 (API 비용 0원 모드)
            </span>
          )}
        </div>
      </div>

      {isDev && showDebug && (
        <FaceDebugOverlay
          imageBase64={imageBase64}
          metrics={metrics}
          debugLandmarks={debugLandmarks}
          ratioSum={ratioSum}
          failureReason={failureReason}
          analysis={analysis}
          analyzeDurationMs={analyzeDurationMs}
        />
      )}

      {/* Fallback message if MediaPipe could not detect */}
      {fallbackMessage && (
        <div className="flex items-start gap-2 rounded-xl bg-white border border-[#B89B5E] px-3 py-2.5 text-xs text-[#0F172A]">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B89B5E]" />
          <span>{fallbackMessage}</span>
        </div>
      )}

      {/* Face Shape Badge + Direct Correction */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#0F172A] text-[#F8F6F1]">
              {selectedFaceShape}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F8F6F1] border border-[#E2E8F0] text-[#334155]">
              중안부 {selectedMidFaceBand}
            </span>
          </div>

          <select
            aria-label="얼굴형 직접 보정"
            value={selectedFaceShape}
            onChange={(e) => onFaceShapeChange(e.target.value as FaceShape)}
            className="text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-[#F8F6F1] px-2.5 py-1.5 text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]"
          >
            {FACE_SHAPES.map((shape) => (
              <option key={shape} value={shape}>
                {shape}
              </option>
            ))}
          </select>
        </div>

        <h2 className="text-lg font-bold text-[#0F172A] tracking-tight leading-snug">
          {analysis.summaryTitle}
        </h2>

        {/* Direct Mid-face Length Correction Chips */}
        <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
          <span className="text-xs text-[#64748B] font-medium">
            중안부 길이 직접 보정:
          </span>
          <div className="flex items-center gap-1.5">
            {MID_FACE_OPTIONS.map((opt) => {
              const active = selectedMidFaceBand === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onMidFaceBandChange(opt.value)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                    active
                      ? "bg-[#0F172A] text-[#F8F6F1] border-[#0F172A]"
                      : "bg-[#F8F6F1] text-[#334155] border-[#E2E8F0] hover:border-[#64748B]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-[#64748B]">
          참고 범위 (촬영 각도에 따라 오차 가능) · 직접 보정할 수 있어요
        </p>
      </section>

      {/* Ratio Visualization Card */}
      {metrics && (
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-xs font-bold text-[#0F172A]">
              얼굴 비율 정량 측정
            </h3>
            <span className="text-[11px] text-[#64748B] font-medium">
              참고 범위 (촬영 각도에 따라 오차 가능)
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#334155]">
              <span>상안부 {metrics.upperRatio}%</span>
              <span>
                중안부 {metrics.midRatio}% ({selectedMidFaceBand})
              </span>
              <span>하안부 {metrics.lowerRatio}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#F8F6F1] border border-[#E2E8F0]">
              <div
                className="bg-[#0F172A] h-full"
                style={{ width: `${metrics.upperRatio}%` }}
              />
              <div
                className="bg-[#B89B5E] h-full"
                style={{ width: `${metrics.midRatio}%` }}
              />
              <div
                className="bg-[#64748B] h-full"
                style={{ width: `${metrics.lowerRatio}%` }}
              />
            </div>
            <p className="text-[11px] text-[#64748B]">
              한국인 남성 평균 참고(상 30.6% · 중 33.7% · 하 35.7%) · 좌우 대칭{" "}
              {metrics.symmetryScore}점 · 턱선 {metrics.jawAngleEstimate}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-2.5 text-center">
              <span className="text-[10px] text-[#64748B] block">
                이마 너비
              </span>
              <span className="text-sm font-bold text-[#0F172A]">
                {metrics.foreheadWidthRatio}
              </span>
            </div>
            <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-2.5 text-center">
              <span className="text-[10px] text-[#64748B] block">
                광대 (기준)
              </span>
              <span className="text-sm font-bold text-[#0F172A]">
                {metrics.cheekWidthRatio}
              </span>
            </div>
            <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-2.5 text-center">
              <span className="text-[10px] text-[#64748B] block">
                턱 너비
              </span>
              <span className="text-sm font-bold text-[#0F172A]">
                {metrics.jawWidthRatio}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* 여성 관점 호감 포인트 해석 박스 */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3">
        <h3 className="text-[15px] font-bold text-[#0F172A] tracking-tight flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#B89B5E]" />
          이 얼굴형에서 호감도 올리는 핵심 포인트
        </h3>

        <div className="space-y-3 text-[15px] text-[#334155] leading-relaxed">
          <div>
            <span className="text-xs font-bold text-[#0F172A] block mb-0.5">
              비율 · 인상 포인트
            </span>
            <p className="text-sm">{analysis.ratioAnalysis}</p>
          </div>
          <div>
            <span className="text-xs font-bold text-[#0F172A] block mb-0.5">
              현재 머리 보완 포인트
            </span>
            <p className="text-sm">{analysis.currentHairIssue}</p>
          </div>
          <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-3">
            <span className="text-xs font-bold text-[#0F172A] block mb-0.5">
              앞머리 기장·볼륨으로 보완하는 법
            </span>
            <p className="text-sm">{analysis.generalTips}</p>
          </div>
        </div>
      </section>

      {/* 추천 스타일 3~4개 카드 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-[#0F172A] tracking-tight flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#B89B5E]" />
            호감도 높은 추천 스타일 {recommendedStyles.length}종
          </h3>
          <span className="text-xs text-[#64748B]">누르면 바로 선택</span>
        </div>

        <div className="space-y-2.5">
          {recommendedStyles.map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() => onSelectRecommendedStyle(style.id)}
              className="w-full text-left rounded-2xl border border-[#E2E8F0] bg-white hover:border-[#0F172A] p-4 transition space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-base font-bold text-[#0F172A] tracking-tight">
                  {style.name}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0F172A] text-[#B89B5E]">
                  맞춤 추천
                </span>
              </div>

              <div className="flex items-start gap-1.5 rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A] font-semibold">
                <Heart className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B89B5E]" />
                <span>
                  <strong className="text-[#B89B5E]">여자 시선 포인트:</strong>{" "}
                  {style.femaleAppealPoint}
                </span>
              </div>

              <p className="text-xs text-[#64748B] leading-relaxed">
                {analysis.recommendedReasons[style.id] ?? style.oneLineSummary}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* 피하면 좋은 인상을 주는 스타일 1개 카드 */}
      {avoidStyle && (
        <section className="rounded-2xl border border-[#B89B5E] bg-white p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[#0F172A]">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#B89B5E]" />
            <h3 className="text-xs font-bold">
              피하면 좋은 인상을 주는 스타일: {avoidStyle.name}
            </h3>
          </div>
          <p className="text-xs text-[#334155] leading-relaxed">
            {analysis.avoidReason}
          </p>
        </section>
      )}

      {/* Trust Note */}
      <p className="text-[11px] text-[#64748B] text-center pt-1">
        미용 전문가 일반 원칙 기반 (실제 여성 설문 데이터 연동 예정)
      </p>

      {/* Sticky Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-4 pt-3 bg-[#F8F6F1]/95 backdrop-blur border-t border-[#E2E8F0] pointer-events-auto">
          <button
            type="button"
            onClick={onGoToAllStyles}
            className="w-full py-3.5 px-4 rounded-xl bg-[#0F172A] text-[#F8F6F1] font-bold text-[15px] flex items-center justify-center gap-2 hover:bg-[#1E293B] active:scale-[0.99] transition"
          >
            <span>전체 19종 / 직접 입력 보러 가기</span>
            <ArrowRight className="w-4 h-4 text-[#B89B5E]" />
          </button>
        </div>
      </div>
    </div>
  );
}
