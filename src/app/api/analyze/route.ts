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
  ImprovementItem,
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

function formatDelta(val: number): string {
  return val >= 0 ? `+${val.toFixed(1)}%p` : `${val.toFixed(1)}%p`;
}

function buildMockDiagnosis(
  metrics: FaceMetrics | null | undefined,
  hairCondition?: AnalyzeRequest["hairCondition"]
): AnalyzeResponse {
  const faceShape: FaceShape = metrics?.detectedFaceShape ?? "계란형";
  const texture = hairCondition?.texture ?? "반곱슬";
  const volume = hairCondition?.volume ?? "보통";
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
    recommendedReasons[style.id] = `${faceShape} 비율 균형을 해치지 않으면서 ${texture} · ${thicknessLabel} 조건에서 ${style.name} 특유의 실루엣을 안정적으로 유지할 수 있습니다.`;
  }

  const headlineVerdict =
    metrics?.headlineVerdict ??
    `${faceShape} 추정 비율과 ${texture}·${thicknessLabel} 조건에 맞춘 옆선 정리 및 앞머리 밸런스 권장`;

  // 1. Face strengths (2 items grounded in actual measured numbers)
  const faceStrengths: string[] = metrics
    ? [
        metrics.symmetryScore >= 90
          ? `좌우 대칭 ${metrics.symmetryScore}점으로 이목구비 정렬 균형이 우수해 가르마·비대칭 스타일 모두 안정적입니다.`
          : `이마(${metrics.foreheadWidthRatio})와 광대(100) 폭 차이가 완만해 상·중안부 연결이 자연스럽습니다.`,
        metrics.jawWidthRatio <= 82
          ? `광대(100) 대비 턱 너비(${metrics.jawWidthRatio})가 매끄럽게 좁아져 하관 라인이 깔끔합니다.`
          : `턱선 너비(${metrics.jawWidthRatio})가 또렷해 짧은 기장이나 포마드 계열에서도 윤곽이 선명하게 살아납니다.`,
      ]
    : [
        `정면 계측 수치가 없는 상태이므로, 입력하신 모발 조건과 두상 균형을 기준으로 무리 없는 비율 배분에 초점을 맞췄습니다.`,
        `과도한 볼륨 대비를 줄이고 옆선·앞머리 연결을 정돈하면 대부분의 데일리 스타일을 안정적으로 소화할 수 있습니다.`,
      ];

  // 2. Current hair condition strengths (HONEST: no fabricated visual claims about the photo in mock mode!)
  const currentStyleStrengths: string[] = [];
  if (thickness === "thick") {
    currentStyleStrengths.push(
      `모발이 두꺼운 편(${texture} · ${volume})이라 모발 자체의 볼륨과 형태 유지력이 좋아 다운·질감 정리만 맞춰도 완성도가 크게 올라갑니다.`
    );
  } else if (thickness === "thin") {
    currentStyleStrengths.push(
      `모발이 얇은 편(${texture} · ${volume})이라 과한 다운펌 없이도 옆선이 비교적 차분히 붙고 가벼운 질감 표현이 수월합니다.`
    );
  } else {
    currentStyleStrengths.push(
      `표준 굵기(${texture} · ${volume})로 커트와 펌 모두 과하게 부풀거나 무너지지 않아 스타일 선택 폭이 넓습니다.`
    );
  }
  if (texture === "반곱슬") {
    currentStyleStrengths.push(
      `반곱슬 특유의 자연스러운 C컬 성질 덕분에 드라이만으로도 딱딱하지 않은 텍스처를 만들기 유리합니다.`
    );
  } else if (texture === "직모") {
    currentStyleStrengths.push(
      `직모 특유의 깔끔한 결 덕분에 시스루·가일컷 같은 단정한 라인이 선명하게 살아납니다.`
    );
  } else {
    currentStyleStrengths.push(
      `곱슬기 자체가 볼륨감을 만들어 주므로 짧은 크롭·드롭컷이나 컬을 살리는 스타일에서 손질 효율이 높습니다.`
    );
  }

  // 3. Improvement Plan (3 prioritized items based on metrics + hairCondition)
  const improvementPlan: ImprovementItem[] = [];

  if (metrics) {
    if (metrics.midFaceBand === "짧은 편" && metrics.deltaLower >= 2) {
      improvementPlan.push({
        area: "앞머리 기장·노출",
        action: "앞머리를 눈썹선~눈 위 기장으로 설정하고 6:4·시스루로 이마를 일부 열어주세요.",
        reason: `중안부 ${metrics.midRatio}%(${formatDelta(
          metrics.deltaMid
        )}) 대비 하안부 ${metrics.lowerRatio}%(${formatDelta(
          metrics.deltaLower
        )}) 비중이 있어 시선을 중·상단으로 분산해야 합니다.`,
      });
    } else if (metrics.midFaceBand === "긴 편") {
      improvementPlan.push({
        area: "앞머리 기장·노출",
        action: "눈썹을 가볍게 덮는 기장으로 앞머리를 내려 세로 시선을 끊어주세요.",
        reason: `중안부 ${metrics.midRatio}%(${formatDelta(
          metrics.deltaMid
        )}) 비중이 긴 편이라 이마를 전부 드러내면 얼굴이 더 길어 보일 수 있습니다.`,
      });
    } else {
      improvementPlan.push({
        area: "앞머리 기장·노출",
        action: "눈썹 라인을 기준으로 이마가 살짝 비치거나 반만 드러내는 기장을 유지하세요.",
        reason: `중안부 ${metrics.midRatio}%(${formatDelta(
          metrics.deltaMid
        )})가 평균 범위여서 과한 커버 없이도 균형이 잘 맞습니다.`,
      });
    }

    if (metrics.faceLengthToWidthRatio <= 1.24 || metrics.jawWidthRatio >= 84) {
      improvementPlan.push({
        area: "옆라인 볼륨",
        action: "옆머리는 6~9mm로 슬림하게 정리하고 귀 윗부분을 다운펌으로 밀착시키세요.",
        reason: `세로/가로 비율 ${metrics.faceLengthToWidthRatio} 및 턱 너비(${metrics.jawWidthRatio}) 기준으로 옆 폭이 커지면 얼굴이 넓어 보입니다.`,
      });
    } else {
      improvementPlan.push({
        area: "옆라인 볼륨",
        action: "옆머리는 하얗게 파이지 않는 9~12mm 선에서 윗머리와 자연스럽게 연결하세요.",
        reason: `광대(100) 대비 이마(${metrics.foreheadWidthRatio})·턱(${metrics.jawWidthRatio}) 균형이 안정적이라 과한 투블럭보다 자연 연결이 유리합니다.`,
      });
    }
  } else {
    improvementPlan.push({
      area: "앞머리 기장·노출",
      action: "눈썹선 부근에서 이마가 살짝 비치거나 한쪽만 넘기는 기장으로 조절하세요.",
      reason: "정면 계측 수치가 없을 때도 호불호 없이 상·하안부 균형을 맞추기 가장 안전한 기준선입니다.",
    });
    improvementPlan.push({
      area: "옆라인 볼륨",
      action: "귀 위 옆머리가 뜨지 않게 9mm 내외로 연결하고 필요 시 부분 다운펌을 더하세요.",
      reason: "옆선이 슬림해야 전체 두상이 작아 보이고 정돈된 인상을 줍니다.",
    });
  }

  improvementPlan.push({
    area: "펌·질감 방향",
    action:
      thickness === "thick"
        ? "안쪽 숱을 가볍게 감량해 뭉침을 풀고, 강한 웨이브보다 차분한 C컬·텍스처 위주로 잡으세요."
        : thickness === "thin"
        ? "끝 숱치기는 최소화하고 뿌리 볼륨 펌이나 가벼운 C컬로 정수리 지지력을 확보하세요."
        : "끝부분만 가볍게 질감 처리를 넣어 제품 소량으로도 가닥이 살아나게 세팅하세요.",
    reason: `선택하신 ${texture} · ${volume} · ${thicknessLabel} 조건에서 아침 손질 시간을 줄이고 유지력을 높이는 방향입니다.`,
  });

  const avoidDirection =
    metrics && metrics.midFaceBand === "긴 편"
      ? "이마를 완전히 드러내면서 정수리만 높게 세우는 올백·하이 포마드 스타일은 세로 비율이 강조되므로 피하는 편이 좋습니다."
      : thickness === "thick"
      ? "옆머리 다운펌 없이 기장을 어중간하게 기르거나 강한 히피 웨이브를 넣으면 두상이 과하게 부풀어 보일 수 있습니다."
      : thickness === "thin"
      ? "모발 끝을 지나치게 숱 치는 샤기·과도한 레이어드는 앞머리가 갈라지고 빈약해 보일 수 있어 피해야 합니다."
      : "얼굴 비율과 맞지 않게 옆볼륨을 과하게 살리거나 앞머리 길이를 애매하게 방치하는 세팅은 피하는 편이 좋습니다.";

  return {
    mock: true,
    headlineVerdict,
    faceShapeLabel: faceShape,
    faceStrengths,
    currentStyleStrengths,
    improvementPlan,
    avoidDirection,
    recommendedStyleIds,
    recommendedReasons,
    avoidStyleId: avoidCandidate.id,
    avoidReason: `${avoidCandidate.name}은(는) 현재 ${faceShape} 비율에서 단점이 도드라지거나 ${thicknessLabel} 기준 손질 난이도가 높아 비추천합니다.`,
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

  const systemPrompt = `너는 한국 남성 전문 15년 차 헤어 컨설턴트이자 두상·얼굴 비율 분석가다.
사용자가 제공한 ① 정면 사진 ② 브라우저(MediaPipe) 실측 비율 수치 ③ 모발 3조건(모질/숱/굵기) ④ 선택 가능한 스타일 목록(availableStyles)을 종합해 객관적 3단 컨설팅 JSON만 출력해라.

## 핵심 규칙
1. 근거 없는 아첨("완벽한 계란형" 등) 금지. 반드시 실제 측정 수치와 사진 속 현재 헤어 상태를 근거로 서술해라.
2. headlineVerdict는 측정 수치(상·중·하안부 편차, 세로/가로 비, 이마:광대:턱 비)와 절대 모순되지 않게 1줄로 요약해라.
3. recommendedStyleIds(3~4개)와 avoidStyleId(1개)는 반드시 availableStyles의 id 중에서만 고르고 중복되지 않게 해라.
4. 마크다운 코드블록 없이 순수 JSON 객체만 반환해라.

JSON 스키마:
{
  "headlineVerdict": "계측치를 요약한 1줄 핵심 결론",
  "faceShapeLabel": "계란형|둥근형|각진형|긴형|역삼각형|하트형 중 하나",
  "faceStrengths": ["측정 수치 기반 얼굴형 강점 1", "강점 2"],
  "currentStyleStrengths": ["사진에서 관찰되는 현재 헤어·모발 조건의 강점 1~2개"],
  "improvementPlan": [
    { "area": "앞머리 기장·노출", "action": "구체적 행동", "reason": "수치·비율 근거" },
    { "area": "옆라인 볼륨", "action": "구체적 행동", "reason": "수치·비율 근거" },
    { "area": "펌·질감 방향", "action": "구체적 행동", "reason": "모발 조건 근거" }
  ],
  "avoidDirection": "피하면 좋은 방향 1줄",
  "recommendedStyleIds": ["id1", "id2", "id3"],
  "recommendedReasons": { "id1": "추천 이유 1~2문장", "id2": "...", "id3": "..." },
  "avoidStyleId": "피해야 할 스타일 id 1개",
  "avoidReason": "피해야 할 현실적 이유 (1~2문장)"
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
          maxOutputTokens: 1100,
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
      headlineVerdict: parsed.headlineVerdict || fallback.headlineVerdict,
      faceShapeLabel: parsed.faceShapeLabel || fallback.faceShapeLabel,
      faceStrengths:
        Array.isArray(parsed.faceStrengths) && parsed.faceStrengths.length > 0
          ? parsed.faceStrengths
          : fallback.faceStrengths,
      currentStyleStrengths:
        Array.isArray(parsed.currentStyleStrengths) &&
        parsed.currentStyleStrengths.length > 0
          ? parsed.currentStyleStrengths
          : fallback.currentStyleStrengths,
      improvementPlan:
        Array.isArray(parsed.improvementPlan) &&
        parsed.improvementPlan.length > 0
          ? parsed.improvementPlan
          : fallback.improvementPlan,
      avoidDirection: parsed.avoidDirection || fallback.avoidDirection,
      recommendedStyleIds: finalRecommended,
      recommendedReasons:
        parsed.recommendedReasons &&
        Object.keys(parsed.recommendedReasons).length > 0
          ? parsed.recommendedReasons
          : fallback.recommendedReasons,
      avoidStyleId: finalAvoid,
      avoidReason: parsed.avoidReason || fallback.avoidReason,
    } satisfies AnalyzeResponse);
  } catch {
    return NextResponse.json(
      buildMockDiagnosis(body.metrics, body.hairCondition)
    );
  }
}
