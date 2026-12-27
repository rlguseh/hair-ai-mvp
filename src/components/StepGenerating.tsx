"use client";

import React from "react";
import { Loader2, Sparkles } from "lucide-react";

interface StepGeneratingProps {
  styleName: string;
  isMockMode: boolean;
}

export default function StepGenerating({
  styleName,
  isMockMode,
}: StepGeneratingProps) {
  return (
    <div className="px-6 py-20 flex flex-col items-center justify-center text-center space-y-5">
      <div className="relative w-16 h-16 rounded-2xl bg-neutral-900 text-white flex items-center justify-center shadow-md">
        <Loader2 className="w-8 h-8 animate-spin" />
        <Sparkles className="w-4 h-4 text-amber-300 absolute -top-1.5 -right-1.5" />
      </div>

      <div className="space-y-2 max-w-xs">
        <span className="inline-block text-xs font-bold px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-800">
          {styleName}
        </span>
        <h2 className="text-base font-bold text-neutral-900">
          얼굴형과 모발 조건을 반영해 스타일을 준비 중입니다…
        </h2>
        <p className="text-xs text-neutral-500 leading-relaxed">
          {isMockMode
            ? "테스트 모드: 외부 유료 API 호출 없이 모의 결과를 생성하고 있습니다."
            : "잠시만 기다려 주세요. 최적의 헤어 라인을 합성하고 있습니다."}
        </p>
      </div>
    </div>
  );
}
