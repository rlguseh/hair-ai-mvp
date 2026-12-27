import { NextRequest, NextResponse } from "next/server";
import { fal } from "@fal-ai/client";
import hairstylesData from "@/data/hairstyles.json";
import type { CustomOrder, Hairstyle } from "@/types/hairstyle";

const hairstyles = hairstylesData as Hairstyle[];

interface TestGenerateRequest {
  imageBase64?: string;
  styleId?: string;
  customStyleText?: string;
  texture?: string;
  volume?: string;
  thickness?: string;
}

const DESIGNER_NOTE = "최종 mm·기장은 두상에 맞춰 디자이너와 조율 권장";

function normalizeThicknessLabel(thickness?: string): string {
  if (thickness === "thin") return "얇음";
  if (thickness === "thick") return "두꺼움";
  return "보통";
}

function buildDeterministicCustomOrder(
  customStyleText: string,
  texture = "반곱슬",
  volume = "보통",
  thickness = "medium"
): CustomOrder {
  const thicknessLabel = normalizeThicknessLabel(thickness);

  let thicknessTip =
    "보통 굵기이므로 요청한 기장과 질감 밸런스를 유지하되, 두상 굴곡에 맞춰 옆·뒷선 연결감만 자연스럽게 다듬어 주세요.";
  if (thickness === "thin") {
    thicknessTip =
      "모발이 얇아 볼륨이 꺼지기 쉬우므로 숱치기는 최소화하고, 필요한 경우 뿌리 볼륨이나 가벼운 텍스처로 힘이 실리게 정리해 주세요.";
  } else if (thickness === "thick") {
    thicknessTip =
      "모발이 두껍고 뜨기 쉬우므로 옆머리와 구레나룻은 뜨지 않게 눌러주고, 안쪽 모량과 끝 질감을 가볍게 덜어내 뭉침을 줄여 주세요.";
  }

  const orderChecklist = [
    `요청 스타일: ${customStyleText}`,
    `모발 조건 반영: ${texture} / 숱 ${volume} / 굵기 ${thicknessLabel}`,
    thickness === "thick"
      ? "뜨는 옆선·네이프 제어 및 질감 감량 조율"
      : thickness === "thin"
      ? "과한 숱치기 제외 및 뿌리 볼륨 유지 조율"
      : "전체 실루엣 균형 및 끝 질감 정리",
    DESIGNER_NOTE,
  ];

  const barberScript = `원하는 스타일은 "${customStyleText}" 느낌입니다. 제 모발은 ${texture}에 숱은 ${volume}, 굵기는 ${thicknessLabel} 편이니 두상과 모류 방향에 맞춰 자연스러운 기장과 질감으로 커트 및 정리 부탁드립니다.`;

  return {
    originalText: customStyleText,
    orderChecklist,
    barberScript,
    thicknessTip,
    note: DESIGNER_NOTE,
  };
}

async function generateCustomWithGemini(
  customStyleText: string,
  texture: string,
  volume: string,
  thickness: string,
  geminiApiKey: string
): Promise<{ fluxPrompt: string; customOrder: CustomOrder }> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    geminiApiKey
  )}`;

  const thicknessLabel = normalizeThicknessLabel(thickness);

  const instruction = `You are a senior Korean men's hair designer and FLUX.1 Kontext [pro] prompt engineer.
Given the user's hairstyle description and hair profile, return ONLY valid JSON (no markdown code fences) with these exact keys:
- "fluxPrompt": concise English prompt instructing FLUX.1 Kontext [pro] to change ONLY the hairstyle as requested while keeping the exact same face, facial features, skin tone, expression, lighting, background, and clothing.
- "orderChecklist": array of 3-4 short Korean bullet strings using practical barber terms (기장 느낌, 질감/컬 방향, 제외/주의 요청) without inventing exact mm numbers.
- "barberScript": 2-3 natural Korean sentences the customer can show directly to a barber/hair designer.
- "thicknessTip": 1 concise Korean sentence tailored to hair thickness "${thicknessLabel}" (thin: avoid over-thinning & keep root volume; thick: press down protruding sides & debulk interior; medium: balanced texture).

User description: ${customStyleText}
Hair profile: texture=${texture}, volume=${volume}, thickness=${thicknessLabel}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: instruction }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 500,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API 호출에 실패했습니다 (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!rawText) {
    throw new Error("Gemini API로부터 유효한 응답을 받지 못했습니다.");
  }

  const fallback = buildDeterministicCustomOrder(
    customStyleText,
    texture,
    volume,
    thickness
  );

  try {
    const parsed = JSON.parse(rawText) as {
      fluxPrompt?: string;
      orderChecklist?: string[];
      barberScript?: string;
      thicknessTip?: string;
    };

    const fluxPrompt =
      parsed.fluxPrompt?.trim() ||
      `Change only the person's hairstyle to: ${customStyleText}. Keep the exact same face, facial features, skin tone, expression, lighting, background, and clothing.`;

    return {
      fluxPrompt,
      customOrder: {
        originalText: customStyleText,
        orderChecklist:
          Array.isArray(parsed.orderChecklist) &&
          parsed.orderChecklist.length > 0
            ? [...parsed.orderChecklist, DESIGNER_NOTE]
            : fallback.orderChecklist,
        barberScript: parsed.barberScript?.trim() || fallback.barberScript,
        thicknessTip: parsed.thicknessTip?.trim() || fallback.thicknessTip,
        note: DESIGNER_NOTE,
      },
    };
  } catch {
    throw new Error("Gemini API 응답을 JSON으로 해석하지 못했습니다.");
  }
}

export async function POST(req: NextRequest) {
  let body: TestGenerateRequest;
  try {
    body = (await req.json()) as TestGenerateRequest;
  } catch {
    return NextResponse.json(
      { error: "잘못된 JSON 요청 형식입니다." },
      { status: 400 }
    );
  }

  const imageBase64 = body.imageBase64?.trim();
  const styleId = body.styleId?.trim();
  const customStyleText = body.customStyleText?.trim();
  const texture = body.texture?.trim() || "반곱슬";
  const volume = body.volume?.trim() || "보통";
  const thickness = body.thickness?.trim() || "medium";

  if (!imageBase64 || !imageBase64.startsWith("data:image/")) {
    return NextResponse.json(
      { error: "유효한 Base64 이미지 데이터(data URI)가 필요합니다." },
      { status: 400 }
    );
  }

  if (!styleId && !customStyleText) {
    return NextResponse.json(
      { error: "헤어스타일을 선택하거나 자유 스타일 텍스트를 입력해 주세요." },
      { status: 400 }
    );
  }

  if (customStyleText && customStyleText.length > 150) {
    return NextResponse.json(
      { error: "자유 스타일 입력은 150자 이하로 작성해 주세요." },
      { status: 400 }
    );
  }

  const selectedStyle = styleId
    ? hairstyles.find((item) => item.id === styleId)
    : undefined;

  if (styleId && !selectedStyle) {
    return NextResponse.json(
      { error: "선택한 헤어스타일을 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  const styleName = selectedStyle?.name ?? customStyleText ?? "맞춤 스타일";

  // Default to mock mode unless AI_MOCK_MODE is explicitly set to "false"
  const isMockMode =
    process.env.AI_MOCK_MODE?.trim().toLowerCase() !== "false";

  if (isMockMode) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const customOrder = customStyleText
      ? buildDeterministicCustomOrder(
          customStyleText,
          texture,
          volume,
          thickness
        )
      : undefined;

    return NextResponse.json({
      mock: true,
      resultImage: imageBase64,
      styleName,
      customOrder,
    });
  }

  // Real paid AI mode is restricted to development environment
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      {
        error: "실제 AI 합성 테스트 API는 development 환경에서만 사용할 수 있습니다.",
      },
      { status: 403 }
    );
  }

  const falKey = process.env.FAL_KEY?.trim();
  if (!falKey) {
    return NextResponse.json(
      {
        error:
          "FAL_KEY가 설정되어 있지 않습니다. 프로젝트 루트의 .env.local 파일에 FAL_KEY를 추가한 뒤 개발 서버를 재시작해 주세요.",
        code: "MISSING_FAL_KEY",
      },
      { status: 503 }
    );
  }

  let prompt = "";
  let customOrder: CustomOrder | undefined;

  if (customStyleText) {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (geminiKey) {
      try {
        const translated = await generateCustomWithGemini(
          customStyleText,
          texture,
          volume,
          thickness,
          geminiKey
        );
        prompt = translated.fluxPrompt;
        customOrder = translated.customOrder;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "자유 텍스트를 영문 프롬프트로 변환하는 중 오류가 발생했습니다.";
        return NextResponse.json({ error: message }, { status: 502 });
      }
    } else {
      const hasNonAscii = /[^\x00-\x7F]/.test(customStyleText);
      if (hasNonAscii) {
        return NextResponse.json(
          {
            error:
              "GEMINI_API_KEY가 설정되어 있지 않아 한국어 자유 입력을 변환할 수 없습니다. .env.local에 GEMINI_API_KEY를 추가하거나 영어로 스타일을 입력해 주세요.",
            code: "MISSING_GEMINI_KEY",
          },
          { status: 400 }
        );
      }
      prompt = `Change only the person's hairstyle to: ${customStyleText}. Keep the exact same face, facial features, skin tone, expression, lighting, background, and clothing.`;
      customOrder = buildDeterministicCustomOrder(
        customStyleText,
        texture,
        volume,
        thickness
      );
    }
  } else if (selectedStyle) {
    prompt = selectedStyle.englishPromptTemplate;
  }

  try {
    fal.config({ credentials: falKey });

    const result = await fal.subscribe("fal-ai/flux-pro/kontext", {
      input: {
        prompt,
        image_url: imageBase64,
      },
    });

    const data = result.data as {
      images?: Array<{ url?: string }>;
      image?: { url?: string };
    };

    const resultImageUrl = data?.images?.[0]?.url ?? data?.image?.url;
    if (!resultImageUrl) {
      return NextResponse.json(
        { error: "AI 합성 결과 이미지 URL을 받지 못했습니다." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      mock: false,
      resultImage: resultImageUrl,
      styleName,
      customOrder,
      usedPrompt: prompt,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "fal-ai/flux-pro/kontext 호출 중 오류가 발생했습니다.";
    return NextResponse.json(
      { error: `이미지 합성 실패: ${message}` },
      { status: 502 }
    );
  }
}
