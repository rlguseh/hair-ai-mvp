import { NextRequest, NextResponse } from "next/server";
import hairstylesData from "@/data/hairstyles.json";
import { matchAndRankStyles } from "@/lib/styleMatcher";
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
  const texture: HairTexture = hairCondition?.texture ?? "반곱슬";
  const volume: HairDensity = hairCondition?.volume ?? "보통";
  const thickness: HairThickness = hairCondition?.thickness ?? "medium";
  const thicknessLabel = getThicknessKorean(thickness);

  const matchResult = matchAndRankStyles(hairstyles, {
    faceShape,
    midFaceBand: metrics?.midFaceBand ?? "평균 범위",
    harmonyMetrics: metrics?.harmonyMetrics ?? null,
    hairCondition: { texture, volume, thickness },
  });

  const headlineVerdict =
    metrics?.headlineVerdict ??
    `${faceShape} 추정 비율과 ${texture}·${thicknessLabel} 조건에 맞춘 옆선 정리 및 앞머리 밸런스 권장`;

  const harmony = metrics?.harmonyMetrics ?? null;

  // 1. Face strengths (2 items grounded in actual measured metrics & harmony)
  const faceStrengths: string[] = metrics
    ? [
        metrics.symmetryScore >= 90
          ? `좌우 대칭 ${metrics.symmetryScore}점으로 중심선 정렬이 고른 편이라 한쪽·반대쪽 가르마를 어떻게 타도 균형이 잘 잡힙니다.`
          : `이마(${metrics.foreheadWidthRatio})와 광대(100) 폭 차이가 완만해 상·중안부 연결이 부드럽습니다.`,
        harmony?.jawlineShape.shape === "curved"
          ? `턱선 각도(${harmony.jawlineShape.jawAngleDeg}°)가 부드러운 곡선형이라 깔끔한 옆선 정리 시 유연한 인상이 살아납니다.`
          : harmony?.jawlineShape.shape === "angular"
          ? `턱선 각도(${harmony.jawlineShape.jawAngleDeg}°)가 선명해 짧은 기장이나 포마드 계열에서도 윤곽선이 뚜렷합니다.`
          : `광대(100) 대비 턱 너비(${metrics.jawWidthRatio})가 자연스럽게 이어져 하관 라인이 단정합니다.`,
      ]
    : [
        `정면 계측 수치가 없는 상태이므로, 입력하신 모발 조건과 표준 비율을 기준으로 무리 없는 밸런스 배분에 초점을 맞췄습니다.`,
        `과도한 볼륨 대비를 줄이고 옆선·앞머리 연결을 정돈하면 데일리 스타일을 안정적으로 소화할 수 있습니다.`,
      ];

  // 2. Current hair condition strengths (HONEST: no fabricated visual claims in mock mode)
  const currentStyleStrengths: string[] = [];
  if (thickness === "thick") {
    currentStyleStrengths.push(
      `모발이 두꺼운 편(${texture} · ${volume})이라 모발 자체의 볼륨과 형태 유지력이 좋아 다운·질감 정리만 맞춰도 완성도가 크게 올라갑니다.`
    );
  } else if (thickness === "thin") {
    currentStyleStrengths.push(
      `모발이 얇은 편(${texture} · ${volume})이라 과한 다운펌 없이도 옆선이 차분히 붙고 가벼운 결 표현이 수월합니다.`
    );
  } else {
    currentStyleStrengths.push(
      `표준 굵기(${texture} · ${volume})로 커트와 펌 모두 과하게 부풀거나 처지지 않아 스타일 선택 폭이 넓습니다.`
    );
  }

  if (texture === "반곱슬") {
    currentStyleStrengths.push(
      `반곱슬 특유의 자연스러운 곡률 덕분에 드라이만으로도 딱딱하지 않은 텍스처를 잡기 유리합니다.`
    );
  } else if (texture === "직모") {
    currentStyleStrengths.push(
      `직모 특유의 정돈된 결 덕분에 시스루·가일컷 같은 깔끔한 라인이 선명하게 살아납니다.`
    );
  } else {
    currentStyleStrengths.push(
      `곱슬기 자체가 입체감을 만들어 주므로 짧은 크롭·드롭컷이나 컬을 살리는 스타일에서 손질 효율이 높습니다.`
    );
  }

  // 3. Improvement Plan (3 prioritized items synced with 4 harmony metrics)
  const improvementPlan: ImprovementItem[] = [];

  if (metrics && harmony) {
    // Axis 1: Front/Bangs based on browEyeHarmony + lowerThirdSplit + midFaceBand
    if (harmony.browEyeHarmony.gapLevel === "close") {
      improvementPlan.push({
        area: "앞머리 기장·노출",
        action:
          "눈썹을 완전히 덮기보다 이마를 한쪽만 드러내거나 가벼운 시스루로 시선을 위로 분산하세요.",
        reason: `눈썹~눈 간격(IPD 대비 ${harmony.browEyeHarmony.gapToIpdRatio})이 가까운 편이라 앞머리가 무거우면 눈매가 답답해 보일 수 있습니다.`,
      });
    } else if (
      harmony.lowerThirdSplit.balance === "philtrum_emphasized" ||
      metrics.midFaceBand === "긴 편"
    ) {
      improvementPlan.push({
        area: "앞머리 기장·노출",
        action:
          "눈썹선 근처까지 내려오는 기장으로 이마~중안부 시선을 자연스럽게 끊어주세요.",
        reason: `중안부 ${metrics.midRatio}%(${formatDelta(
          metrics.deltaMid
        )}) 및 인중 비중(${harmony.lowerThirdSplit.philtrumPct}%)을 고려해 세로 시선을 분산하는 배치입니다.`,
      });
    } else if (harmony.lowerThirdSplit.balance === "chin_emphasized") {
      improvementPlan.push({
        area: "앞머리 기장·노출",
        action:
          "앞머리 높이를 눈썹선~눈 위에 두고 6:4 가르마나 가벼운 텍스처로 중·상단에 포인트를 두세요.",
        reason: `하안부 중 턱끝 비중(${harmony.lowerThirdSplit.chinPct}%)이 상대적으로 높아 위쪽 과볼륨보다 중·상단 시선 분산이 유리합니다.`,
      });
    } else {
      improvementPlan.push({
        area: "앞머리 기장·노출",
        action:
          "눈썹 라인을 기준으로 이마가 살짝 비치거나 한쪽을 여는 기장으로 균형을 유지하세요.",
        reason: `중안부 ${metrics.midRatio}%(${formatDelta(
          metrics.deltaMid
        )}) 및 눈썹~눈 간격이 안정적이라 상황에 맞게 연출 폭을 넓히기 좋습니다.`,
      });
    }

    // Axis 2: Side volume based on featureOccupancy + jawlineShape
    if (harmony.featureOccupancy.level === "spacious") {
      improvementPlan.push({
        area: "옆라인 볼륨",
        action:
          "귀 위를 너무 하얗게 파지 말고 9~12mm 기장감이나 자연스러운 옆 컬로 밀도를 채우세요.",
        reason: `바깥 여백이 여유 있는 배치(가로 점유 ${harmony.featureOccupancy.horizontalRatio})라 옆머리를 과하게 누르면 여백이 도드라질 수 있습니다.`,
      });
    } else if (harmony.jawlineShape.shape === "angular") {
      improvementPlan.push({
        area: "옆라인 볼륨",
        action:
          "옆머리는 슬림하게 누르되 관자놀이~앞옆선 연결에 부드러운 질감을 남겨 턱선 대비를 완화하세요.",
        reason: `정면 턱선 각도(${harmony.jawlineShape.jawAngleDeg}°)가 직선·각진 편이라 부드러운 옆결이 윤곽 균형에 유리합니다.`,
      });
    } else {
      improvementPlan.push({
        area: "옆라인 볼륨",
        action:
          "귀 위 옆머리가 뜨지 않게 6~9mm 선으로 깔끔하게 눌러 중심부 개방감을 살리세요.",
        reason: `${harmony.featureOccupancy.summary} · ${harmony.jawlineShape.summary}에 맞춰 전체 실루엣을 단정하게 정돈하는 방향입니다.`,
      });
    }
  } else {
    improvementPlan.push({
      area: "앞머리 기장·노출",
      action:
        "눈썹선 부근에서 이마가 살짝 비치거나 한쪽만 넘기는 기장으로 조절하세요.",
      reason:
        "정면 계측 수치가 없을 때도 호불호 없이 상·하안부 균형을 맞추기 가장 안전한 기준선입니다.",
    });
    improvementPlan.push({
      area: "옆라인 볼륨",
      action:
        "귀 위 옆머리가 뜨지 않게 9mm 내외로 연결하고 필요 시 부분 다운펌을 더하세요.",
      reason: "옆선이 슬림해야 전체 두상이 작아 보이고 정돈된 인상을 줍니다.",
    });
  }

  // Axis 3: Perm & Texture based on hairCondition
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
    harmony?.browEyeHarmony.gapLevel === "close"
      ? "눈썹을 무겁고 일자로 꽉 덮는 무거운 바가지형 앞머리는 눈매 간격이 더 좁아 보일 수 있어 피하는 편이 좋습니다."
      : harmony?.jawlineShape.shape === "angular"
      ? "턱선과 직각으로 끊기는 극단적인 투블럭과 뻣뻣한 일자 앞머리 조합은 직선감 대비가 강조되므로 피하는 편이 좋습니다."
      : thickness === "thick"
      ? "옆머리 다운펌 없이 기장을 어중간하게 기르거나 강한 히피 웨이브를 넣으면 두상이 과하게 부풀어 보일 수 있습니다."
      : "모발 조건과 무관하게 탑 볼륨만 과하게 세우거나 옆선을 지나치게 파내는 스타일은 비율 균형이 깨질 수 있습니다.";

  return {
    mock: true,
    headlineVerdict,
    faceShapeLabel: faceShape,
    faceStrengths,
    currentStyleStrengths,
    improvementPlan,
    avoidDirection,
    recommendedStyleIds: matchResult.recommendedStyleIds,
    recommendedReasons: matchResult.recommendedReasons,
    avoidStyleId: matchResult.avoidStyleId,
    avoidReason: matchResult.avoidReason,
    deltaUpper: metrics?.deltaUpper ?? null,
    deltaMid: metrics?.deltaMid ?? null,
    deltaLower: metrics?.deltaLower ?? null,
    harmonyMetrics: harmony,
    captureQuality: metrics?.captureQuality ?? null,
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
    matchProfile: h.matchProfile,
  }));

  const systemPrompt = `너는 한국 남성 전문 15년 차 헤어 컨설턴트이자 두상·이목구비 조화 분석가다.
사용자가 제공한 ① 정면 사진 ② 브라우저(MediaPipe) 실측 수치(삼등분 + 4대 조화 지표: featureOccupancy, browEyeHarmony, lowerThirdSplit, jawlineShape) ③ 모발 3조건(모질/숱/굵기) ④ 선택 가능한 스타일 목록(availableStyles)을 종합해 객관적 3단 컨설팅 JSON만 출력해라.

## 핵심 규칙
1. 근거 없는 아첨 금지. 코 너비·입술 두께·눈 크기 품평은 제외하고, 여백 배치·눈썹~눈 간격/기울기·인중 vs 턱끝·턱선 각도와 사진 속 실제 머리 상태(눈썹 진하기, 현재 기장, 옆머리 뜨는 정도)만 근거로 서술해라.
2. 전면 카메라는 좌우 반전이 흔하므로 "왼쪽 이마", "오른쪽 가르마"처럼 해부학적 좌우를 고정하지 말고 "한쪽 / 반대쪽"으로만 표기해라.
3. recommendedStyleIds(3~4개)와 avoidStyleId(1개)는 반드시 availableStyles의 id 중에서만 고르고 중복되지 않게 해라.
4. 마크다운 코드블록 없이 순수 JSON 객체만 반환해라.

JSON 스키마:
{
  "headlineVerdict": "계측치를 요약한 1줄 핵심 결론",
  "faceShapeLabel": "계란형|둥근형|각진형|긴형|역삼각형|하트형 중 하나",
  "faceStrengths": ["측정 수치 기반 얼굴형 강점 1", "강점 2"],
  "currentStyleStrengths": ["사진에서 관찰되는 현재 헤어·눈썹·모발 조건의 강점 1~2개"],
  "improvementPlan": [
    { "area": "앞머리 기장·노출", "action": "구체적 행동", "reason": "수치·조화 지표 근거" },
    { "area": "옆라인 볼륨", "action": "구체적 행동", "reason": "여백·턱선 근거" },
    { "area": "펌·질감 방향", "action": "구체적 행동", "reason": "모발 조건 근거" }
  ],
  "avoidDirection": "피하면 좋은 방향 1줄",
  "recommendedStyleIds": ["id1", "id2", "id3", "id4"],
  "recommendedReasons": { "id1": "여백 배치 근거", "id2": "턱선 각도 근거", "id3": "눈썹~눈 근거", "id4": "하안부/모발 근거" },
  "avoidStyleId": "피해야 할 스타일 id 1개",
  "avoidReason": "피해야 할 현실적 이유 (1~2문장)"
}

availableStyles:
${JSON.stringify(availableStyles)}`;

  const userContext = `MediaPipe 수치 및 4대 조화 지표: ${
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
          maxOutputTokens: 1200,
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
      deltaUpper: body.metrics?.deltaUpper ?? null,
      deltaMid: body.metrics?.deltaMid ?? null,
      deltaLower: body.metrics?.deltaLower ?? null,
      harmonyMetrics: body.metrics?.harmonyMetrics ?? null,
      captureQuality: body.metrics?.captureQuality ?? null,
    } satisfies AnalyzeResponse);
  } catch {
    return NextResponse.json(
      buildMockDiagnosis(body.metrics, body.hairCondition)
    );
  }
}
