"use client";

import React, { useState } from "react";
import { Scissors } from "lucide-react";
import hairstylesData from "@/data/hairstyles.json";
import { measureFaceMetricsFromBase64 } from "@/lib/faceMetrics";
import type {
  AnalyzeResponse,
  CustomOrder,
  DebugLandmarks,
  FaceMetrics,
  FaceShape,
  Hairstyle,
  HairTexture,
  HairDensity,
  HairThickness,
  MidFaceBand,
} from "@/types/hairstyle";
import StepProfileInput from "@/components/StepProfileInput";
import StepAnalysis from "@/components/StepAnalysis";
import StepStyleSelect from "@/components/StepStyleSelect";
import StepGenerating from "@/components/StepGenerating";
import StepResult from "@/components/StepResult";
import { getVolumeShortLabel } from "@/components/hairOptions";

const hairstyles = hairstylesData as Hairstyle[];

type FlowStep = 1 | 2 | 3 | 4 | 5;

interface HairFitClientProps {
  initialMockMode: boolean;
}

export default function HairFitClient({ initialMockMode }: HairFitClientProps) {
  const [step, setStep] = useState<FlowStep>(1);

  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [hairTexture, setHairTexture] = useState<HairTexture>("반곱슬");
  const [hairDensity, setHairDensity] = useState<HairDensity>("보통");
  const [hairThickness, setHairThickness] = useState<HairThickness>("medium");

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [faceMetrics, setFaceMetrics] = useState<FaceMetrics | null>(null);
  const [qualityGateFailed, setQualityGateFailed] = useState<boolean>(false);
  const [qualityGateReason, setQualityGateReason] = useState<string | null>(
    null
  );
  const [debugLandmarks, setDebugLandmarks] = useState<DebugLandmarks | null>(
    null
  );
  const [ratioSum, setRatioSum] = useState<number | null>(null);
  const [failureReason, setFailureReason] = useState<string | null>(null);
  const [analyzeDurationMs, setAnalyzeDurationMs] = useState<number | null>(
    null
  );
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(
    null
  );
  const [selectedFaceShape, setSelectedFaceShape] =
    useState<FaceShape>("계란형");
  const [selectedMidFaceBand, setSelectedMidFaceBand] =
    useState<MidFaceBand>("평균 범위");

  const defaultTrendingId =
    hairstyles.find((s) => s.isTrending)?.id ?? hairstyles[0]?.id ?? null;

  const [selectedStyleId, setSelectedStyleId] = useState<string | null>(
    defaultTrendingId
  );
  const [customStyleText, setCustomStyleText] = useState<string>("");

  const [generateError, setGenerateError] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [resultIsMock, setResultIsMock] = useState<boolean>(initialMockMode);
  const [resultStyleName, setResultStyleName] = useState<string>("");
  const [resultCustomOrder, setResultCustomOrder] =
    useState<CustomOrder | null>(null);

  const selectedStyle =
    hairstyles.find((s) => s.id === selectedStyleId) ?? null;

  const progressNumber =
    step === 1 ? 1 : step === 2 ? 2 : step === 3 || step === 4 ? 3 : 4;
  const progressPercent = (progressNumber / 4) * 100;

  async function handleRunAnalysis() {
    if (!imageBase64 || isAnalyzing) return;

    setIsAnalyzing(true);
    setAnalyzeError(null);

    try {
      const measurement = await measureFaceMetricsFromBase64(imageBase64);
      setFaceMetrics(measurement.metrics);
      setQualityGateFailed(measurement.qualityGateFailed);
      setQualityGateReason(measurement.qualityGateReason);
      setDebugLandmarks(measurement.debugLandmarks);
      setRatioSum(measurement.ratioSum);
      setFailureReason(measurement.failureReason);
      setFallbackMessage(measurement.fallbackMessage);

      if (measurement.qualityGateFailed) {
        setAnalysisResult(null);
        setStep(2);
        return;
      }

      const startedAt = performance.now();
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          metrics: measurement.metrics,
          hairCondition: {
            texture: hairTexture,
            volume: hairDensity,
            thickness: hairThickness,
          },
        }),
      });
      setAnalyzeDurationMs(Math.round(performance.now() - startedAt));

      const data = (await res.json()) as AnalyzeResponse & { error?: string };
      if (!res.ok || !data.faceShapeLabel) {
        setAnalyzeError(
          data.error ?? "얼굴형 정밀 진단에 실패했습니다. 다시 시도해 주세요."
        );
        return;
      }

      setAnalysisResult(data);
      setSelectedFaceShape(data.faceShapeLabel);
      setSelectedMidFaceBand(measurement.metrics?.midFaceBand ?? "평균 범위");
      if (data.recommendedStyleIds?.[0]) {
        setSelectedStyleId(data.recommendedStyleIds[0]);
      }
      setStep(2);
    } catch {
      setAnalyzeError(
        "진단 요청 중 네트워크 오류가 발생했습니다. 다시 시도해 주세요."
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleApplyStyle() {
    if (!imageBase64 || step === 4) return;

    const trimmedCustom = customStyleText.trim();
    if (!trimmedCustom && !selectedStyleId) return;

    const pendingStyleName =
      trimmedCustom || selectedStyle?.name || "선택한 스타일";
    setResultStyleName(pendingStyleName);
    setGenerateError(null);
    setStep(4);

    try {
      const res = await fetch("/api/test-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          styleId: trimmedCustom ? undefined : selectedStyleId,
          customStyleText: trimmedCustom || undefined,
          texture: hairTexture,
          volume: getVolumeShortLabel(hairDensity),
          thickness: hairThickness,
        }),
      });

      const data = (await res.json()) as {
        mock?: boolean;
        resultImage?: string;
        styleName?: string;
        customOrder?: CustomOrder;
        error?: string;
      };

      if (!res.ok || !data.resultImage) {
        setGenerateError(
          data.error ?? "헤어스타일 합성에 실패했습니다. 다시 시도해 주세요."
        );
        setStep(3);
        return;
      }

      setResultImage(data.resultImage);
      setResultIsMock(Boolean(data.mock));
      setResultStyleName(data.styleName ?? pendingStyleName);
      setResultCustomOrder(data.customOrder ?? null);
      setStep(5);
    } catch {
      setGenerateError(
        "네트워크 오류가 발생했습니다. 개발 서버 상태를 확인한 뒤 다시 시도해 주세요."
      );
      setStep(3);
    }
  }

  function handleRetakePhoto() {
    setImageBase64(null);
    setResultImage(null);
    setAnalysisResult(null);
    setFaceMetrics(null);
    setQualityGateFailed(false);
    setQualityGateReason(null);
    setFallbackMessage(null);
    setGenerateError(null);
    setAnalyzeError(null);
    setStep(1);
  }

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#0F172A]">
      <div className="max-w-md mx-auto min-h-screen bg-[#F8F6F1] flex flex-col">
        {/* Header + Progress Bar */}
        <header className="sticky top-0 z-20 bg-[#F8F6F1]/95 backdrop-blur border-b border-[#E2E8F0]">
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#0F172A] text-[#B89B5E] flex items-center justify-center">
                <Scissors className="w-3.5 h-3.5" />
              </div>
              <h1 className="text-sm font-bold tracking-tight text-[#0F172A]">
                헤어핏 AI
              </h1>
            </div>

            <div className="flex items-center gap-2">
              {initialMockMode && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B]">
                  테스트 모드
                </span>
              )}
              <span className="text-xs font-bold text-[#334155]">
                {progressNumber}/4
              </span>
            </div>
          </div>

          <div className="h-1 w-full bg-[#E2E8F0] overflow-hidden">
            <div
              className="h-full bg-[#0F172A] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </header>

        {/* Step Screens */}
        <div className="flex-1">
          {step === 1 && (
            <StepProfileInput
              imageBase64={imageBase64}
              onImageChange={setImageBase64}
              hairTexture={hairTexture}
              onTextureChange={setHairTexture}
              hairDensity={hairDensity}
              onDensityChange={setHairDensity}
              hairThickness={hairThickness}
              onThicknessChange={setHairThickness}
              isMockMode={initialMockMode}
              isAnalyzing={isAnalyzing}
              analyzeError={analyzeError}
              onNext={handleRunAnalysis}
            />
          )}

          {step === 2 && (analysisResult || qualityGateFailed) && imageBase64 && (
            <StepAnalysis
              imageBase64={imageBase64}
              analysis={analysisResult}
              metrics={faceMetrics}
              qualityGateFailed={qualityGateFailed}
              qualityGateReason={qualityGateReason}
              debugLandmarks={debugLandmarks}
              ratioSum={ratioSum}
              failureReason={failureReason}
              analyzeDurationMs={analyzeDurationMs}
              fallbackMessage={fallbackMessage}
              hairstyles={hairstyles}
              onSelectRecommendedStyle={(styleId) => {
                setSelectedStyleId(styleId);
                setCustomStyleText("");
                setGenerateError(null);
                setStep(3);
              }}
              onGoToAllStyles={() => {
                setGenerateError(null);
                setStep(3);
              }}
              onBack={() => setStep(1)}
            />
          )}

          {step === 3 && imageBase64 && (
            <StepStyleSelect
              hairstyles={hairstyles}
              recommendedStyleIds={analysisResult?.recommendedStyleIds ?? []}
              recommendedReasons={analysisResult?.recommendedReasons ?? {}}
              imageBase64={imageBase64}
              hairTexture={hairTexture}
              hairDensity={hairDensity}
              hairThickness={hairThickness}
              selectedStyleId={selectedStyleId}
              onSelectStyle={setSelectedStyleId}
              customStyleText={customStyleText}
              onCustomStyleChange={setCustomStyleText}
              errorMessage={generateError}
              onBack={() => {
                setGenerateError(null);
                setStep(analysisResult ? 2 : 1);
              }}
              onApply={handleApplyStyle}
            />
          )}

          {step === 4 && imageBase64 && (
            <StepGenerating
              imageBase64={imageBase64}
              styleName={resultStyleName}
              isMockMode={initialMockMode}
            />
          )}

          {step === 5 && imageBase64 && resultImage && (
            <StepResult
              originalImage={imageBase64}
              resultImage={resultImage}
              isMock={resultIsMock}
              styleName={resultStyleName}
              selectedStyle={customStyleText.trim() ? null : selectedStyle}
              matchedReason={
                !customStyleText.trim() && selectedStyleId
                  ? analysisResult?.recommendedReasons?.[selectedStyleId] ?? null
                  : null
              }
              customOrder={customStyleText.trim() ? resultCustomOrder : null}
              faceShape={selectedFaceShape}
              midFaceBand={selectedMidFaceBand}
              hairTexture={hairTexture}
              hairDensity={hairDensity}
              hairThickness={hairThickness}
              onTryAnotherStyle={() => {
                setGenerateError(null);
                setStep(3);
              }}
              onRetakePhoto={handleRetakePhoto}
            />
          )}
        </div>
      </div>
    </main>
  );
}
