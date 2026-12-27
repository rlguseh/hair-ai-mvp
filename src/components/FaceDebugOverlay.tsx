"use client";

import React from "react";
import { AlertTriangle, Bug } from "lucide-react";
import type {
  AnalyzeResponse,
  DebugLandmarks,
  FaceMetrics,
} from "@/types/hairstyle";

interface FaceDebugOverlayProps {
  imageBase64: string;
  metrics: FaceMetrics | null;
  debugLandmarks: DebugLandmarks | null;
  ratioSum: number | null;
  failureReason: string | null;
  analysis: AnalyzeResponse;
  analyzeDurationMs: number | null;
}

export default function FaceDebugOverlay({
  imageBase64,
  metrics,
  debugLandmarks,
  ratioSum,
  failureReason,
  analysis,
  analyzeDurationMs,
}: FaceDebugOverlayProps) {
  if (false) {
    return null;
  }

  const extremeWarnings: string[] = [];
  if (metrics) {
    const sum =
      ratioSum ?? metrics.upperRatio + metrics.midRatio + metrics.lowerRatio;
    if (sum < 98 || sum > 102) {
      extremeWarnings.push(`비율 합계 이상 (${sum}%)`);
    }
    if (metrics.jawWidthRatio < 50 || metrics.jawWidthRatio > 120) {
      extremeWarnings.push(`턱 너비 극단값 (${metrics.jawWidthRatio})`);
    }
    if (metrics.symmetryScore < 60) {
      extremeWarnings.push(`대칭 점수 낮음 (${metrics.symmetryScore}점)`);
    }
  }

  const landmarkPoints = debugLandmarks
    ? [
        { key: "foreheadTop", pt: debugLandmarks.foreheadTop },
        { key: "browCenter", pt: debugLandmarks.browCenter },
        { key: "noseBase", pt: debugLandmarks.noseBase },
        { key: "chinBottom", pt: debugLandmarks.chinBottom },
        { key: "foreheadLeft", pt: debugLandmarks.foreheadLeft },
        { key: "foreheadRight", pt: debugLandmarks.foreheadRight },
        { key: "cheekLeft", pt: debugLandmarks.cheekLeft },
        { key: "cheekRight", pt: debugLandmarks.cheekRight },
        { key: "jawLeft", pt: debugLandmarks.jawLeft },
        { key: "jawRight", pt: debugLandmarks.jawRight },
      ]
    : [];

  return (
    <section className="rounded-2xl border-2 border-dashed border-neutral-800 bg-neutral-950 text-neutral-100 p-3.5 space-y-3">
      {/* Debug Header + API Status Badge */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
          <Bug className="w-4 h-4" />
          <span>개발 모드 디버그 오버레이</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              analysis.mock
                ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                : "bg-emerald-400/20 text-emerald-300 border border-emerald-400/40"
            }`}
          >
            {analysis.mock ? "MOCK 모드" : "실제 Gemini 응답"}
          </span>
          {analyzeDurationMs !== null && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300">
              {analyzeDurationMs}ms
            </span>
          )}
        </div>
      </div>

      {/* Extreme Value Warnings */}
      {extremeWarnings.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap rounded-lg bg-amber-400/15 border border-amber-400/40 px-2.5 py-2 text-[11px] font-semibold text-amber-300">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>극단값 경고: {extremeWarnings.join(" · ")}</span>
        </div>
      )}

      {/* Image + SVG Landmark Visualization (natural aspect ratio box) */}
      <div className="relative w-full rounded-xl overflow-hidden border border-neutral-800 bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageBase64}
          alt="디버그 랜드마크 이미지"
          className="w-full h-auto block"
        />

        {debugLandmarks && (
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {/* Vertical 3-thirds line */}
            <polyline
              points={[
                `${debugLandmarks.foreheadTop.x * 1000},${
                  debugLandmarks.foreheadTop.y * 1000
                }`,
                `${debugLandmarks.browCenter.x * 1000},${
                  debugLandmarks.browCenter.y * 1000
                }`,
                `${debugLandmarks.noseBase.x * 1000},${
                  debugLandmarks.noseBase.y * 1000
                }`,
                `${debugLandmarks.chinBottom.x * 1000},${
                  debugLandmarks.chinBottom.y * 1000
                }`,
              ].join(" ")}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3"
              strokeDasharray="8 6"
            />

            {/* Forehead width line */}
            <line
              x1={debugLandmarks.foreheadLeft.x * 1000}
              y1={debugLandmarks.foreheadLeft.y * 1000}
              x2={debugLandmarks.foreheadRight.x * 1000}
              y2={debugLandmarks.foreheadRight.y * 1000}
              stroke="#fbbf24"
              strokeWidth="3"
            />

            {/* Cheekbone width line */}
            <line
              x1={debugLandmarks.cheekLeft.x * 1000}
              y1={debugLandmarks.cheekLeft.y * 1000}
              x2={debugLandmarks.cheekRight.x * 1000}
              y2={debugLandmarks.cheekRight.y * 1000}
              stroke="#34d399"
              strokeWidth="3"
            />

            {/* Jaw width line */}
            <line
              x1={debugLandmarks.jawLeft.x * 1000}
              y1={debugLandmarks.jawLeft.y * 1000}
              x2={debugLandmarks.jawRight.x * 1000}
              y2={debugLandmarks.jawRight.y * 1000}
              stroke="#f472b6"
              strokeWidth="3"
            />

            {/* 10 Key Landmarks */}
            {landmarkPoints.map(({ key, pt }) => (
              <circle
                key={key}
                cx={pt.x * 1000}
                cy={pt.y * 1000}
                r="7"
                fill="#ef4444"
                stroke="#ffffff"
                strokeWidth="2"
              />
            ))}
          </svg>
        )}
      </div>

      {/* Numerical Verification Panel */}
      {metrics ? (
        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-neutral-900 rounded-xl p-3 border border-neutral-800">
          <div>
            <span className="text-neutral-400 block">상/중/하안부 (합)</span>
            <span className="font-bold text-white">
              {metrics.upperRatio}/{metrics.midRatio}/{metrics.lowerRatio} (
              {ratioSum ??
                metrics.upperRatio + metrics.midRatio + metrics.lowerRatio}
              %)
            </span>
          </div>
          <div>
            <span className="text-neutral-400 block">이마:광대:턱 너비</span>
            <span className="font-bold text-white">
              {metrics.foreheadWidthRatio} : {metrics.cheekWidthRatio} :{" "}
              {metrics.jawWidthRatio}
            </span>
          </div>
          <div>
            <span className="text-neutral-400 block">세로/가로 · 턱선</span>
            <span className="font-bold text-white">
              {metrics.faceLengthToWidthRatio} · {metrics.jawAngleEstimate}
            </span>
          </div>
          <div>
            <span className="text-neutral-400 block">좌우 대칭 점수</span>
            <span className="font-bold text-white">
              {metrics.symmetryScore} / 100
            </span>
          </div>
          <div className="col-span-2 border-t border-neutral-800 pt-2 flex items-center justify-between">
            <span className="text-neutral-400">얼굴형 추정 vs 최종 진단</span>
            <span className="font-bold text-emerald-300">
              {metrics.detectedFaceShape} → {analysis.faceShapeLabel}
            </span>
          </div>
        </div>
      ) : (
        <div className="text-[11px] font-mono bg-neutral-900 rounded-xl p-3 border border-neutral-800 text-rose-300">
          감지 실패 사유: {failureReason ?? "알 수 없는 사유"}
        </div>
      )}
    </section>
  );
}
