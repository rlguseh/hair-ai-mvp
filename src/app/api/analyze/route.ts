import { NextRequest, NextResponse } from "next/server";
import hairstylesData from "@/data/hairstyles.json";
import type {
  AnalyzeResponse,
  FaceMetrics,
  FaceShape,
  HairDensity,
  HairTexture,
  HairThickness,
  Hairstyle,
} from "@/types/hairstyle";

const hairstyles = hairstylesData as Hairstyle[];
const validStyleIds = new Set(hairstyles.map((h) => h.id));

interface AnalyzeRequest {
  imageBase64?: string;
  metrics?: FaceMetrics | null;
  hairCondition?: {
    texture?: HairTexture;
    volume?: HairDensity;
    thickness?: HairThickness;
  };
}

function getThicknessKorean(thickness?: HairThickness): string {
  if (thickness === "thin") return "얇은 모발";
  if (thickness === "thick") return "두꺼운 모발";
  return "보통 굵기 모발";
}

function buildMockDiagnosis(
  metrics: FaceMetrics | null | undefined,
  hairCondition?: AnalyzeRequest["hairCondition"]
): AnalyzeResponse {
  const faceShape: FaceShape = metrics?.detectedFaceShape ?? "계란형";
  const texture = hairCondition?.texture ?? "반곱슬";
  const thickness = hairCondition?.thickness ?? "medium";
  const thicknessLabel = getThicknessKorean(thickness);

  const matching = hairstyles.filter(
    (s) =>
      s.bestFaceShapes.includes(faceShape) &&
      s.hairThicknessFit[thickness] !== "하"
  );
  const fallbackPool =
    matching.length >= 3
      ? matching
      : hairstyles.filter((s) => s.bestFaceShapes.includes(faceShape));

  const recommended = (fallbackPool.length >= 3 ? fallbackPool : hairstyles).slice(
    0,
    4
  );
  const recommendedStyleIds = recommended.map((s) => s.id);

  const avoidCandidate =
    hairstyles.find(
      (s) =>
        s.avoidFaceShapes.includes(faceShape) &&
        !recommendedStyleIds.includes(s.id)
    ) ??
    hairstyles.find((s) => !recommendedStyleIds.includes(s.id)) ??
    hairstyles[hairstyles.length - 1];

  const recommendedReasons: Record<string, string> = {};
  for (const style of recommended) {
    recommendedReasons[style.id] = `${faceShape} 얼굴형의 비율 균형을 잡아주면서, ${texture} · ${thicknessLabel} 조건에서도 ${style.name} 특유의 실루엣을 안정적으로 유지하기 좋습니다.`;
  }

  let summaryTitle = `${faceShape} 비율 · 옆선 정리와 앞머리 볼륨 밸런스가 핵심`;
  if (metrics) {
    if (metrics.midRatio >= 37) {
      summaryTitle = "중안부가 살짝 긴 편 · 앞머리로 시선 분산이 우선";
    } else if (metrics.jawWidthRatio >= 84) {
      summaryTitle = "하관 폭이 있는 편 · 상단 볼륨과 옆선 슬림화가 핵심";
    } else if (metrics.faceLengthToWidthRatio <= 1.24) {
      summaryTitle = "가로 폭이 느껴지는 편 · 세로 라인과 탑 볼륨 보강 필요";
    }
  }

  const ratioAnalysis = metrics
    ? `상·중·하안부 비율은 ${metrics.upperRatio}:${metrics.midRatio}:${metrics.lowerRatio}이며, 광대(100) 대비 이마(${metrics.foreheadWidthRatio})와 턱(${metrics.jawWidthRatio}) 너비, 세로/가로 비율 ${metrics.faceLengthToWidthRatio}를 기준으로 ${faceShape} 비율로 분석되었습니다.`
    : `정면 수치가 감지되지 않아 촬영 각도에 따른 추정치로 ${faceShape} 기준과 입력하신 모발 조건(${texture}, ${thicknessLabel})을 중심으로 진단을 구성했습니다.`;

  const currentHairIssue =
    thickness === "thick"
      ? "옆머리와 구레나룻 라인이 바깥으로 뜨기 쉬운 조건이므로 옆선 다운펌과 안쪽 모량 감량 없이 기장만 기르면 두상이 커 보일 수 있습니다."
      : thickness === "thin"
      ? "정수리와 앞머리 뿌리 볼륨이 쉽게 가라앉아 이마 라인이 휑해 보이기 쉬우므로 과한 숱치기를 피하고 뿌리 지지력을 확보해야 합니다."
      : "전체 밀도는 무난하지만 옆·뒷머리 연결감이 무너지면 얼굴형이 넓어 보일 수 있어 3~4주 간격의 라인 정리가 중요합니다.";

  const generalTips =
    thickness === "thick"
      ? "옆머리는 6~9mm 라인 정리 후 다운펌을 우선 권장하며, 앞머리는 눈썹선 기준으로 무겁지 않게 질감을 덜어내는 방향이 유리합니다."
      : thickness === "thin"
      ? "숱치기는 끝부분만 최소한으로 제한하고, C·S컬 펌이나 드라이로 뿌리 볼륨을 먼저 세운 뒤 가벼운 매트 제품으로 고정하세요."
      : "모발 굵기가 표준이므로 옆선은 하얗게 파이지 않는 9~12mm 선에서 자연스럽게 연결하고, 원하는 무드에 맞춰 가르마·텍스처 강도를 조절하세요.";

  return {
    mock: true,
    summaryTitle,
    faceShapeLabel: faceShape,
    ratioAnalysis,
    currentHairIssue,
    recommendedStyleIds,
    recommendedReasons,
    avoidStyleId: avoidCandidate.id,
    avoidReason: `${avoidCandidate.name}은(는) 현재 ${faceShape} 비율에서 단점이 도드라지거나 ${thicknessLabel} 기준 손질 난이도가 높아 비추천합니다.`,
    generalTips,
  };
}

export async function POST(req: NextRequest) {
  let body: AnalyzeRequest;
  try {
    body = (await req.json()) as AnalyzeRequest;
  } catch {
    return NextResponse.json(
      { error: "잘못된 JSON 요청 형식입니다." },
      { status: 400 }
    );
  }

  const imageBase64 = body.imageBase64?.trim();
  if (!imageBase64 || !imageBase64.startsWith("data:image/")) {
    return NextResponse.json(
      { error: "유효한 Base64 이미지 데이터가 필요합니다." },
      { status: 400 }
    );
  }

  const isMockMode =
    process.env.AI_MOCK_MODE?.trim().toLowerCase() !== "false";
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (isMockMode) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return NextResponse.json(
      buildMockDiagnosis(body.metrics, body.hairCondition)
    );
  }

  // Real paid AI mode is restricted to development environment
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      {
        error: "실제 AI 분석 API는 development 환경에서만 사용할 수 있습니다.",
      },
      { status: 403 }
    );
  }

  if (!geminiKey) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return NextResponse.json(
      buildMockDiagnosis(body.metrics, body.hairCondition)
    );
  }

  const match = imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    return NextResponse.json(
      { error: "이미지 data URI 형식이 올바르지 않습니다." },
      { status: 400 }
    );
  }

  const [, mimeType, base64Data] = match;
  const availableStyles = hairstyles.map((h) => ({
    id: h.id,
    name: h.name,
    bestFaceShapes: h.bestFaceShapes,
    avoidFaceShapes: h.avoidFaceShapes,
    hairTextureFit: h.hairTextureFit,
    hairThicknessFit: h.hairThicknessFit,
  }));

  const systemPrompt = `너는 한국 남성 전문 15년 차 헤어 디자이너이자 두상·얼굴 비율 분석가다.
사용자가 제공한 ① 정면 사진 ② 브라우저(MediaPipe)에서 실측한 얼굴 비율 수치 ③ 모발 3조건(모질/숱/굵기) ④ 선택 가능한 스타일 ID 목록(availableStyles)을 종합해, 현실적이고 정확한 맞춤형 헤어 진단을 JSON으로만 출력해라.

## 핵심 진단 원칙
1. 아부·칭찬 편향 금지:
   - "완벽한 계란형", "어떤 머리도 다 어울립니다" 같은 빈말을 절대 쓰지 마라.
   - 반드시 보완해야 할 비율·골격·현재 머리의 단점과 피해야 할 스타일을 근거와 함께 명확히 짚어라.
2. 수치 + 시각 교차 검증:
   - 상·중·하안부 비율, 이마:광대:턱 너비 비, 턱선 각도, 세로/가로 비 수치를 1차 근거로 삼아라.
   - 사진에서 숫자로 못 잡는 요소(이마 라인/M자 기미, 광대 부각 정도, 현재 옆머리 뜨는 상태, 현재 기장)를 직접 읽어 진단해라.
   - 만약 metrics가 null이면(정면 미감지), 사진과 모발 조건만으로 분석하되 비율 언급 시 "촬영 각도에 따른 추정치"임을 밝혀라.
3. 모발 3조건 현실 반영:
   - texture(직모/반곱슬/곱슬), volume(많음/보통/적음), thickness(thin/medium/thick)와 모순되는 추천을 하지 마라.
   - 예: thin(얇음) + 적음이면 과한 숱치기나 무거운 장발 펌은 피하고 볼륨 보완 중심으로, thick(두꺼움) + 직모면 옆머리 다운펌 필요성과 뻣뻣함을 고려해라.
4. 스타일 ID 엄격 제한:
   - recommendedStyleIds(3~4개)와 avoidStyleId(1개)는 반드시 아래 availableStyles의 id 값 중에서만 선택해라.
   - 추천과 비추천에 같은 id가 중복되면 안 된다.
5. 문체 및 출력 제한:
   - 한국어 존댓말, 군더더기 없는 실무 헤어 디자이너 톤.
   - 마크다운 코드블록(\`\`\`json)이나 부연 설명 없이 순수 JSON 객체만 반환해라.
   - 사진에 보이는 피부·외모를 비하하지 말고, 오직 헤어스타일로 보완 가능한 비율·라인·볼륨 관점으로만 객관적으로 서술해라.

JSON 스키마:
{
  "summaryTitle": "한 줄 진단 타이틀",
  "faceShapeLabel": "계란형|둥근형|각진형|긴형|역삼각형|하트형 중 하나",
  "ratioAnalysis": "수치 기반 비율·골격 해석 (2~3문장)",
  "currentHairIssue": "사진에서 보이는 현재 머리 보완 포인트 (1~2문장)",
  "recommendedStyleIds": ["id1", "id2", "id3"],
  "recommendedReasons": { "id1": "추천 이유 1~2문장", "id2": "...", "id3": "..." },
  "avoidStyleId": "피해야 할 스타일 id 1개",
  "avoidReason": "피해야 할 현실적 이유 (1~2문장)",
  "generalTips": "기장·옆머리·다운펌 핵심 방향 요약 (2~3줄)"
}

availableStyles:
${JSON.stringify(availableStyles)}`;

  const userContext = `MediaPipe 수치: ${
    body.metrics ? JSON.stringify(body.metrics) : "감지 안 됨(사진 직접 판별 필요)"
  }
모발 조건: ${JSON.stringify(body.hairCondition ?? {})}`;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      geminiKey
    )}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: `${systemPrompt}\n\n${userContext}` },
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 900,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        buildMockDiagnosis(body.metrics, body.hairCondition)
      );
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!rawText) {
      return NextResponse.json(
        buildMockDiagnosis(body.metrics, body.hairCondition)
      );
    }

    const parsed = JSON.parse(rawText) as Omit<AnalyzeResponse, "mock">;
    const filteredRecommended = (parsed.recommendedStyleIds ?? []).filter((id) =>
      validStyleIds.has(id)
    );
    const fallback = buildMockDiagnosis(body.metrics, body.hairCondition);

    const finalRecommended =
      filteredRecommended.length >= 3
        ? filteredRecommended.slice(0, 4)
        : fallback.recommendedStyleIds;

    const finalAvoid =
      validStyleIds.has(parsed.avoidStyleId) &&
      !finalRecommended.includes(parsed.avoidStyleId)
        ? parsed.avoidStyleId
        : fallback.avoidStyleId;

    return NextResponse.json({
      mock: false,
      summaryTitle: parsed.summaryTitle || fallback.summaryTitle,
      faceShapeLabel: parsed.faceShapeLabel || fallback.faceShapeLabel,
      ratioAnalysis: parsed.ratioAnalysis || fallback.ratioAnalysis,
      currentHairIssue: parsed.currentHairIssue || fallback.currentHairIssue,
      recommendedStyleIds: finalRecommended,
      recommendedReasons:
        parsed.recommendedReasons &&
        Object.keys(parsed.recommendedReasons).length > 0
          ? parsed.recommendedReasons
          : fallback.recommendedReasons,
      avoidStyleId: finalAvoid,
      avoidReason: parsed.avoidReason || fallback.avoidReason,
      generalTips: parsed.generalTips || fallback.generalTips,
    } satisfies AnalyzeResponse);
  } catch {
    return NextResponse.json(
      buildMockDiagnosis(body.metrics, body.hairCondition)
    );
  }
}
