"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Camera,
  ChevronDown,
  Info,
} from "lucide-react";
import type {
  AnalyzeResponse,
  DebugLandmarks,
  FaceMetrics,
  Hairstyle,
  JawlineShape,
  OccupancyLevel,
} from "@/types/hairstyle";
import FaceDebugOverlay from "@/components/FaceDebugOverlay";

interface StepAnalysisProps {
  imageBase64: string;
  analysis: AnalyzeResponse | null;
  metrics: FaceMetrics | null;
  qualityGateFailed: boolean;
  qualityGateReason: string | null;
  debugLandmarks: DebugLandmarks | null;
  ratioSum: number | null;
  failureReason: string | null;
  analyzeDurationMs: number | null;
  fallbackMessage: string | null;
  hairstyles: Hairstyle[];
  onSelectRecommendedStyle: (styleId: string) => void;
  onGoToAllStyles: () => void;
  onBack: () => void;
}

function formatDelta(val: number): string {
  return val >= 0 ? `+${val.toFixed(1)}%p` : `${val.toFixed(1)}%p`;
}

function occupancyBadge(level: OccupancyLevel): string {
  if (level === "spacious") return "여백 여유";
  if (level === "concentrated") return "중심 집중";
  return "균형 배치";
}

function jawlineBadge(shape: JawlineShape): string {
  if (shape === "angular") return "직선·각진형";
  if (shape === "curved") return "곡선형";
  return "자연형";
}

export default function StepAnalysis({
  imageBase64,
  analysis,
  metrics,
  qualityGateFailed,
  qualityGateReason,
  debugLandmarks,
  ratioSum,
  failureReason,
  analyzeDurationMs,
  fallbackMessage,
  hairstyles,
  onSelectRecommendedStyle,
  onGoToAllStyles,
  onBack,
}: StepAnalysisProps) {
  const [showDebug, setShowDebug] = useState<boolean>(false);
  const [expandedOrderIds, setExpandedOrderIds] = useState<
    Record<string, boolean>
  >({});
  const isDev = process.env.NODE_ENV === "development";

  function toggleOrderSummary(id: string) {
    setExpandedOrderIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  // Hard Reject -> Clean Retake Card with 2-line general selfie tips
  if (qualityGateFailed) {
    return (
      <div className="px-4 py-6 space-y-5 pb-32">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#334155] hover:text-[#0F172A] px-2 py-1 rounded-lg hover:bg-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            이전
          </button>
        </div>

        <section className="rounded-2xl border border-[#B89B5E] bg-white p-5 space-y-4 text-center">
          <div className="w-12 h-12 rounded-full bg-[#F8F6F1] border border-[#E2E8F0] mx-auto flex items-center justify-center">
            <Camera className="w-6 h-6 text-[#B89B5E]" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-[#0F172A] tracking-tight">
              정면 비율 재촬영이 필요합니다
            </h2>
            <p className="text-sm text-[#334155] leading-relaxed">
              {qualityGateReason ??
                "고개가 기울어지거나 돌아가 있어 정확한 정면 비율 측정이 어렵습니다."}
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-3 text-xs text-[#334155] text-left space-y-1">
            <p className="font-semibold text-[#0F172A]">셀카 촬영 가이드</p>
            <p>• 팔을 쭉 편 눈높이 정면에서 촬영해 주세요</p>
            <p>• 입을 다문 무표정 상태에서 비율이 가장 정확합니다</p>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="w-full py-3.5 px-4 rounded-xl bg-[#0F172A] text-[#F8F6F1] font-bold text-[15px] flex items-center justify-center gap-2 hover:bg-[#1E293B] transition"
          >
            <Camera className="w-4 h-4 text-[#B89B5E]" />
            <span>정면으로 다시 촬영하기</span>
          </button>
        </section>
      </div>
    );
  }

  if (!analysis) return null;

  const recommendedStyles = analysis.recommendedStyleIds
    .map((id) => hairstyles.find((h) => h.id === id))
    .filter((h): h is Hairstyle => Boolean(h));

  const avoidStyle = hairstyles.find((h) => h.id === analysis.avoidStyleId);
  const harmony = metrics?.harmonyMetrics ?? analysis.harmonyMetrics ?? null;
  const captureQuality =
    metrics?.captureQuality ?? analysis.captureQuality ?? null;

  return (
    <div className="px-4 py-4 space-y-4 pb-32">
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

      {/* Fallback notice (only when MediaPipe couldn't run) */}
      {fallbackMessage && (
        <div className="flex items-start gap-2 rounded-xl bg-white border border-[#B89B5E] px-3 py-2.5 text-xs text-[#0F172A]">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B89B5E]" />
          <span>{fallbackMessage}</span>
        </div>
      )}

      {/* CARD 1: 확정 요약 헤더 */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#0F172A] text-[#F8F6F1]">
            {analysis.faceShapeLabel}
          </span>
          {metrics && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F8F6F1] border border-[#E2E8F0] text-[#334155]">
              중안부 {formatDelta(metrics.deltaMid)} ({metrics.midFaceBand})
            </span>
          )}
          {captureQuality?.confidence === "medium" ? (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F8F6F1] border border-[#B89B5E]/60 text-[#334155] ml-auto">
              셀카 각도 자동 보정 적용
            </span>
          ) : (
            metrics && (
              <span className="text-[11px] font-medium text-[#64748B] ml-auto">
                정면 계측 완료
              </span>
            )
          )}
        </div>

        <h2 className="text-[17px] font-bold text-[#0F172A] tracking-tight leading-snug">
          {analysis.headlineVerdict}
        </h2>
      </section>

      {/* CARD 2: 얼굴 비율 정량 계측 카드 */}
      {metrics && (
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3.5">
          <h3 className="text-xs font-bold text-[#0F172A] tracking-tight">
            얼굴 비율 정량 계측
          </h3>

          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-1 text-center">
              <div className="rounded-lg bg-[#F8F6F1] px-1.5 py-1">
                <span className="text-[10px] text-[#64748B] block">상안부</span>
                <span className="text-xs font-bold text-[#0F172A] block">
                  {metrics.upperRatio}%
                </span>
                <span className="text-[10px] font-semibold text-[#334155] block">
                  ({formatDelta(metrics.deltaUpper)})
                </span>
              </div>
              <div className="rounded-lg bg-[#F8F6F1] px-1.5 py-1 border border-[#B89B5E]/40">
                <span className="text-[10px] text-[#64748B] block">중안부</span>
                <span className="text-xs font-bold text-[#0F172A] block">
                  {metrics.midRatio}%
                </span>
                <span className="text-[10px] font-semibold text-[#B89B5E] block">
                  ({formatDelta(metrics.deltaMid)})
                </span>
              </div>
              <div className="rounded-lg bg-[#F8F6F1] px-1.5 py-1">
                <span className="text-[10px] text-[#64748B] block">하안부</span>
                <span className="text-xs font-bold text-[#0F172A] block">
                  {metrics.lowerRatio}%
                </span>
                <span className="text-[10px] font-semibold text-[#334155] block">
                  ({formatDelta(metrics.deltaLower)})
                </span>
              </div>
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
          </div>

          <div className="grid grid-cols-3 gap-2">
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
                광대 기준
              </span>
              <span className="text-sm font-bold text-[#0F172A]">
                {metrics.cheekWidthRatio}
              </span>
            </div>
            <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-2.5 text-center">
              <span className="text-[10px] text-[#64748B] block">턱 너비</span>
              <span className="text-sm font-bold text-[#0F172A]">
                {metrics.jawWidthRatio}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-2.5 text-center">
              <span className="text-[10px] text-[#64748B] block">
                세로/가로 비율
              </span>
              <span className="text-sm font-bold text-[#0F172A]">
                {metrics.faceLengthToWidthRatio}
              </span>
            </div>
            <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-2.5 text-center">
              <span className="text-[10px] text-[#64748B] block">
                좌우 대칭 점수
              </span>
              <span className="text-sm font-bold text-[#0F172A]">
                {metrics.symmetryScore}점
              </span>
            </div>
          </div>

          <p className="text-[10px] text-[#64748B] text-center">
            정면 픽셀 계측 · 한국인 남성 평균 참고(30.6 : 33.7 : 35.7) 기준
          </p>
        </section>
      )}

      {/* NEW COMPACT CARD: 이목구비 조화 · 라인 진단 (2x2 Grid) */}
      {harmony && (
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3">
          <h3 className="text-xs font-bold text-[#0F172A] tracking-tight">
            이목구비 조화 · 라인 진단
          </h3>

          <div className="grid grid-cols-2 gap-2">
            {/* 1. 여백 배치 */}
            <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold text-[#64748B]">
                  여백 배치
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0F172A] text-[#F8F6F1]">
                  {occupancyBadge(harmony.featureOccupancy.level)}
                </span>
              </div>
              <p className="text-[11px] text-[#334155] leading-snug">
                {harmony.featureOccupancy.summary}
              </p>
            </div>

            {/* 2. 눈썹·눈 라인 */}
            <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold text-[#64748B]">
                  눈썹·눈 라인
                </span>
                <span className="text-[10px] font-bold text-[#B89B5E]">
                  {harmony.browEyeHarmony.eyeTiltDeg >= 0 ? "+" : ""}
                  {harmony.browEyeHarmony.eyeTiltDeg}°
                </span>
              </div>
              <p className="text-[11px] text-[#334155] leading-snug">
                {harmony.browEyeHarmony.summary}
              </p>
            </div>

            {/* 3. 하안부 내부 */}
            <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold text-[#64748B]">
                  하안부 내부
                </span>
                <span className="text-[10px] font-bold text-[#0F172A]">
                  {harmony.lowerThirdSplit.philtrumPct} :{" "}
                  {harmony.lowerThirdSplit.chinPct}
                </span>
              </div>
              <p className="text-[11px] text-[#334155] leading-snug">
                {harmony.lowerThirdSplit.summary}
              </p>
            </div>

            {/* 4. 정면 턱선 */}
            <div className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold text-[#64748B]">
                  정면 턱선
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#0F172A]">
                  {jawlineBadge(harmony.jawlineShape.shape)}
                </span>
              </div>
              <p className="text-[11px] text-[#334155] leading-snug">
                테이퍼 {harmony.jawlineShape.taperRatio} ·{" "}
                {harmony.jawlineShape.jawAngleDeg}°
              </p>
            </div>
          </div>

          <p className="text-[10px] text-[#64748B] text-center">
            정면 픽셀 계측 · 좌우 반전·각도 자동 보정 적용 (코 폭·입술 두께
            미반영)
          </p>
        </section>
      )}

      {/* CARD 3: 종합 스타일링 진단 (3단 구조 + 피할 방향) */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-4">
        <h3 className="text-[15px] font-bold text-[#0F172A] tracking-tight">
          종합 스타일링 진단
        </h3>

        <div className="space-y-1.5">
          <h4 className="text-xs font-bold text-[#0F172A]">
            <span className="text-[#B89B5E] mr-1">01</span>현재 얼굴형의 강점
          </h4>
          <ul className="space-y-1.5">
            {analysis.faceStrengths.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-[#334155] leading-relaxed"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B89B5E]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-1.5">
          <h4 className="text-xs font-bold text-[#0F172A]">
            <span className="text-[#B89B5E] mr-1">02</span>현재 스타일·모발의
            강점
          </h4>
          <ul className="space-y-1.5">
            {analysis.currentStyleStrengths.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-[#334155] leading-relaxed"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#64748B]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-bold text-[#0F172A]">
            <span className="text-[#B89B5E] mr-1">03</span>이렇게 바꾸면 더
            좋아집니다
          </h4>
          <div className="space-y-2">
            {analysis.improvementPlan.map((plan, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#F8F6F1] border border-[#E2E8F0] p-3 space-y-1"
              >
                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-[#0F172A] text-[#F8F6F1]">
                  {plan.area}
                </span>
                <p className="text-xs font-semibold text-[#0F172A] leading-snug">
                  {plan.action}
                </p>
                <p className="text-[11px] text-[#64748B] leading-snug">
                  {plan.reason}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8F6F1] p-3 space-y-1">
          <span className="text-[11px] font-bold text-[#0F172A] block">
            피하면 좋은 방향
          </span>
          <p className="text-xs text-[#334155] leading-relaxed">
            {analysis.avoidDirection}
          </p>
        </div>
      </section>

      {/* 추천 스타일 3~4개 카드 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-[#0F172A] tracking-tight">
            맞춤 추천 스타일 {recommendedStyles.length}종
          </h3>
          <span className="text-xs text-[#64748B]">누르면 바로 선택</span>
        </div>

        <div className="space-y-3">
          {recommendedStyles.map((style) => {
            const isExpanded = Boolean(expandedOrderIds[style.id]);
            return (
              <div
                key={style.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectRecommendedStyle(style.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectRecommendedStyle(style.id);
                  }
                }}
                className="w-full text-left rounded-2xl border border-[#E2E8F0] bg-white hover:border-[#0F172A] p-4 transition space-y-3 cursor-pointer"
              >
                {/* ① 상단: 스타일명 + 맞춤 추천 배지 */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[17px] font-bold text-[#0F172A] tracking-tight truncate">
                    {style.name}
                  </span>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#0F172A] text-[#B89B5E] shrink-0">
                    맞춤 추천
                  </span>
                </div>

                {/* ② 변화 포인트 (고정 1층: 좌측 Muted Gold 바) */}
                <div className="border-l-2 border-[#B89B5E] pl-2.5 space-y-0.5">
                  <span className="text-[10px] font-bold text-[#B89B5E] block">
                    변화 포인트
                  </span>
                  <p className="text-[15px] font-medium text-[#0F172A] leading-snug">
                    {style.visualChangePoint}
                  </p>
                </div>

                {/* ③ 내 조건 매칭 (동적 2층) */}
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold text-[#64748B] block">
                    내 조건 매칭
                  </span>
                  <p className="text-[15px] text-[#334155] leading-snug">
                    {analysis.recommendedReasons[style.id]}
                  </p>
                </div>

                {/* ④ 오더지 요약 칩 (접힘 토글) */}
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleOrderSummary(style.id);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748B] hover:text-[#0F172A]"
                  >
                    <span>오더지 요약 보기</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isExpanded && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-2 flex flex-wrap gap-1.5"
                    >
                      <span className="text-[11px] font-medium px-2 py-1 rounded-md bg-[#F8F6F1] border border-[#E2E8F0] text-[#334155]">
                        윗머리: {style.orderSummary.topLength}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-1 rounded-md bg-[#F8F6F1] border border-[#E2E8F0] text-[#334155]">
                        옆머리: {style.orderSummary.sideLength}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-1 rounded-md bg-[#F8F6F1] border border-[#E2E8F0] text-[#334155]">
                        펌/질감: {style.orderSummary.permOrTexture}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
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

      {/* Trust Note (Single footnote for recommendation section) */}
      <p className="text-[11px] text-[#64748B] text-center pt-1 leading-relaxed">
        미용 전문가 일반 원칙 기반 · 모질 및 손질 상태에 따라 실제 결과는
        달라질 수 있습니다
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
