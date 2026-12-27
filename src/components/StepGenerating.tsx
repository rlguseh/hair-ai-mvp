"use client";

import React from "react";
import { Loader2 } from "lucide-react";

interface StepGeneratingProps {
  imageBase64: string;
  styleName: string;
  isMockMode: boolean;
}

export default function StepGenerating({
  imageBase64,
  styleName,
  isMockMode,
}: StepGeneratingProps) {
  return (
    <div className="px-4 py-12 flex flex-col items-center justify-center text-center space-y-6">
      {/* User photo with minimal landmark scan animation */}
      <div className="relative w-52 aspect-[3/4] rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#0F172A] shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageBase64}
          alt="분석 중인 내 사진"
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-[#0F172A]/30" />
        <div className="animate-scanline absolute inset-x-0 h-0.5 bg-[#B89B5E] shadow-[0_0_12px_#B89B5E]" />
        {/* Corner brackets */}
        <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-[#B89B5E]" />
        <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-[#B89B5E]" />
        <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-[#B89B5E]" />
        <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-[#B89B5E]" />
      </div>

      <div className="space-y-2 max-w-xs">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#0F172A] text-[#F8F6F1]">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B89B5E]" />
          {styleName}
        </span>
        <h2 className="text-base font-bold text-[#0F172A] tracking-tight">
          얼굴형과 모발 조건을 반영해 스타일을 준비 중입니다…
        </h2>
        <p className="text-xs text-[#64748B] leading-relaxed">
          {isMockMode
            ? "테스트 모드: 외부 유료 API 호출 없이 모의 결과를 생성하고 있습니다."
            : "잠시만 기다려 주세요. 최적의 헤어 라인을 합성하고 있습니다."}
        </p>
      </div>
    </div>
  );
}
