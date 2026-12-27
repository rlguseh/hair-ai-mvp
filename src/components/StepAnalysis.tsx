"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Info,
  Scissors,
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
          className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 hover:text-neutral-900 px-2 py-1 rounded-lg hover:bg-neutral-100 transition"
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
                  ? "bg-neutral-900 text-emerald-400 border-neutral-900"
                  : "bg-neutral-100 text-neutral-700 border-neutral-300 hover:bg-neutral-200"
              }`}
            >
              디버그 보기 {showDebug ? "ON" : "OFF"}
            </button>
          )}
          {analysis.mock && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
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
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-900">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>{fallbackMessage}</span>
        </div>
      )}

      {/* Face Shape Badge + Direct Correction (Face Shape & Mid-face Band) */}
      <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-neutral-900 text-white">
              {selectedFaceShape}
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-neutral-700">
              중안부 {selectedMidFaceBand}
            </span>
          </div>

          <select
            aria-label="얼굴형 직접 보정"
            value={selectedFaceShape}
            onChange={(e) => onFaceShapeChange(e.target.value as FaceShape)}
            className="text-xs font-semibold rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-900"
          >
            {FACE_SHAPES.map((shape) => (
              <option key={shape} value={shape}>
                {shape}
              </option>
            ))}
          </select>
        </div>

        <h2 className="text-base font-bold text-neutral-900 leading-snug">
          {analysis.summaryTitle}
        </h2>

        {/* Direct Mid-face Length Correction Chips */}
        <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
          <span className="text-[11px] text-neutral-500">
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
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                    active
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-neutral-500">
          참고 범위 (촬영 각도에 따라 오차 가능) · 직접 보정할 수 있어요
        </p>
      </section>

      {/* Ratio Visualization Card (only when metrics is available) */}
      {metrics && (
        <section className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-xs font-bold text-neutral-900">
              얼굴 비율 정량 측정
            </h3>
            <span className="text-[11px] text-neutral-500 font-medium">
              참고 범위 (촬영 각도에 따라 오차 가능)
            </span>
          </div>

          {/* 상·중·하안부 비율 막대 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-600">
              <span>상안부 {metrics.upperRatio}%</span>
              <span>
                중안부 {metrics.midRatio}% ({selectedMidFaceBand})
              </span>
              <span>하안부 {metrics.lowerRatio}%</span>
            </div>
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-neutral-100">
              <div
                className="bg-neutral-800 h-full"
                style={{ width: `${metrics.upperRatio}%` }}
              />
              <div
                className="bg-neutral-500 h-full"
                style={{ width: `${metrics.midRatio}%` }}
              />
              <div
                className="bg-neutral-300 h-full"
                style={{ width: `${metrics.lowerRatio}%` }}
              />
            </div>
            <p className="text-[10px] text-neutral-400">
              한국인 남성 평균 참고(상 30.6% · 중 33.7% · 하 35.7%) · 좌우 대칭{" "}
              {metrics.symmetryScore}점 · 턱선 {metrics.jawAngleEstimate}
            </p>
          </div>

          {/* 광대=100 대비 이마/턱 너비 */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-2.5 text-center">
              <span className="text-[10px] text-neutral-500 block">
                이마 너비
              </span>
              <span className="text-sm font-bold text-neutral-900">
                {metrics.foreheadWidthRatio}
              </span>
            </div>
            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-2.5 text-center">
              <span className="text-[10px] text-neutral-500 block">
                광대 (기준)
              </span>
              <span className="text-sm font-bold text-neutral-900">
                {metrics.cheekWidthRatio}
              </span>
            </div>
            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-2.5 text-center">
              <span className="text-[10px] text-neutral-500 block">
                턱 너비
              </span>
              <span className="text-sm font-bold text-neutral-900">
                {metrics.jawWidthRatio}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* 여성 관점 호감 포인트 해석 박스 */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 space-y-3">
        <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-neutral-700" />
          이 얼굴형에서 호감도 올리는 핵심 포인트
        </h3>

        <div className="space-y-2.5 text-xs text-neutral-700 leading-relaxed">
          <div>
            <span className="font-bold text-neutral-900 block mb-0.5">
              비율 · 인상 포인트
            </span>
            <p>{analysis.ratioAnalysis}</p>
          </div>
          <div>
            <span className="font-bold text-neutral-900 block mb-0.5">
              현재 머리 보완 포인트
            </span>
            <p>{analysis.currentHairIssue}</p>
          </div>
          <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-3">
            <span className="font-bold text-neutral-900 block mb-0.5">
              앞머리 기장·볼륨으로 보완하는 법
            </span>
            <p>{analysis.generalTips}</p>
          </div>
        </div>
      </section>

      {/* 추천 스타일 3~4개 카드 (여자 시선 포인트 포함) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            호감도 높은 추천 스타일 {recommendedStyles.length}종
          </h3>
          <span className="text-[11px] text-neutral-500">
            누르면 바로 선택됩니다
          </span>
        </div>

        <div className="space-y-2">
          {recommendedStyles.map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() => onSelectRecommendedStyle(style.id)}
              className="w-full text-left rounded-xl border border-neutral-200 bg-white hover:border-neutral-900 hover:bg-neutral-50 p-3.5 transition space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-neutral-700" />
                  <span className="text-sm font-bold text-neutral-900">
                    {style.name}
                  </span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  맞춤 추천
                </span>
              </div>

              <div className="flex items-start gap-1.5 rounded-lg bg-rose-50/70 border border-rose-100 px-2.5 py-1.5 text-[11px] text-rose-900 font-medium">
                <Heart className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-500" />
                <span>
                  <strong className="font-bold">여자 시선 포인트:</strong>{" "}
                  {style.femaleAppealPoint}
                </span>
              </div>

              <p className="text-xs text-neutral-600 leading-relaxed">
                {analysis.recommendedReasons[style.id] ?? style.oneLineSummary}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* 피하면 좋은 인상을 주는 스타일 1개 카드 */}
      {avoidStyle && (
        <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-rose-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h3 className="text-xs font-bold">
              피하면 좋은 인상을 주는 스타일: {avoidStyle.name}
            </h3>
          </div>
          <p className="text-xs text-rose-900 leading-relaxed">
            {analysis.avoidReason}
          </p>
        </section>
      )}

      {/* Trust Note */}
      <p className="text-[11px] text-neutral-400 text-center pt-1">
        미용 전문가 일반 원칙 기반 (실제 여성 설문 데이터 연동 예정)
      </p>

      {/* Sticky Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-4 pt-3 bg-gradient-to-t from-white via-white to-transparent pointer-events-auto">
          <button
            type="button"
            onClick={onGoToAllStyles}
            className="w-full py-3.5 px-4 rounded-xl bg-neutral-900 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:bg-neutral-800 active:scale-[0.99] transition"
          >
            <span>전체 19종 / 직접 입력 보러 가기</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
