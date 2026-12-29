import type {
  FaceShape,
  HairDensity,
  HairTexture,
  HairThickness,
  Hairstyle,
  HarmonyMetrics,
  MidFaceBand,
} from "@/types/hairstyle";

export type MatchReasonAxis =
  | "occupancy"
  | "jawline"
  | "browEye"
  | "lowerThird";

export interface MatchContext {
  faceShape: FaceShape;
  midFaceBand: MidFaceBand;
  harmonyMetrics: HarmonyMetrics | null;
  hairCondition: {
    texture: HairTexture;
    volume: HairDensity;
    thickness: HairThickness;
  };
}

export interface StyleMatchResult {
  recommendedStyleIds: string[];
  recommendedReasons: Record<string, string>;
  avoidStyleId: string;
  avoidReason: string;
}

function hasBatchim(word: string): boolean {
  if (!word) return false;
  const last = word.charCodeAt(word.length - 1);
  if (last < 0xac00 || last > 0xd7a3) return false;
  return (last - 0xac00) % 28 !== 0;
}

function josaEunNeun(word: string): string {
  return `${word}${hasBatchim(word) ? "은" : "는"}`;
}

function fitScore(level: "상" | "중" | "하"): number {
  if (level === "상") return 15;
  if (level === "중") return 5;
  return -22;
}

function getThicknessKorean(thickness: HairThickness): string {
  if (thickness === "thin") return "얇은 모발";
  if (thickness === "thick") return "두꺼운 모발";
  return "보통 굵기 모발";
}

function scoreStyle(style: Hairstyle, ctx: MatchContext): number {
  let score = 0;
  const { faceShape, midFaceBand, harmonyMetrics, hairCondition } = ctx;
  const mp = style.matchProfile;

  if (style.bestFaceShapes.includes(faceShape)) score += 30;
  if (style.avoidFaceShapes.includes(faceShape)) score -= 42;

  score += fitScore(style.hairTextureFit[hairCondition.texture]);
  score += fitScore(style.hairThicknessFit[hairCondition.thickness]);

  if (hairCondition.thickness === "thick" && mp.goodForThickHair) score += 10;
  if (hairCondition.thickness === "thin" && mp.goodForThinHair) score += 10;

  if (midFaceBand === "긴 편" && mp.helpsMidFace === "shorten") score += 14;
  if (midFaceBand === "짧은 편" && mp.helpsMidFace === "lengthen") score += 12;

  if (harmonyMetrics) {
    const occ = harmonyMetrics.featureOccupancy.level;
    const jaw = harmonyMetrics.jawlineShape.shape;
    const brow = harmonyMetrics.browEyeHarmony;
    const lower = harmonyMetrics.lowerThirdSplit.balance;

    if (mp.goodForOccupancy.includes(occ)) score += 18;
    if (mp.goodForJawline.includes(jaw)) score += 18;
    if (mp.balancesLowerThird.includes(lower)) score += 16;

    if (brow.gapLevel === "close" || brow.eyeTilt === "slightly_down") {
      if (mp.browOpenBenefit) score += 14;
      else if (mp.foreheadExposure === "covered") score -= 4;
    } else if (brow.eyeTilt === "slightly_up" || brow.gapLevel === "wide") {
      if (!mp.browOpenBenefit || mp.foreheadExposure !== "open") score += 12;
    }

    if (occ === "spacious" && mp.sideVolume === "wide") score += 8;
    if (occ === "concentrated" && mp.sideVolume === "tight") score += 8;
  }

  return score;
}

export function buildDynamicMatchReason(
  style: Hairstyle,
  ctx: MatchContext,
  axis: MatchReasonAxis
): string {
  const { harmonyMetrics, hairCondition, midFaceBand } = ctx;
  const mp = style.matchProfile;
  const thicknessLabel = getThicknessKorean(hairCondition.thickness);

  if (!harmonyMetrics) {
    return `${ctx.faceShape} 비율과 ${hairCondition.texture}·${thicknessLabel}에 맞춰 옆선과 앞기장을 조율합니다.`;
  }

  const occ = harmonyMetrics.featureOccupancy.level;
  const jaw = harmonyMetrics.jawlineShape.shape;
  const brow = harmonyMetrics.browEyeHarmony;
  const lower = harmonyMetrics.lowerThirdSplit.balance;

  if (axis === "occupancy") {
    if (occ === "spacious") {
      return mp.sideVolume === "wide"
        ? "바깥 여백이 여유로운 편이라 옆 볼륨으로 중심 밀도를 모읍니다."
        : "여백이 여유 있는 비율이라 앞·윗 질감으로 시선을 안쪽에 모읍니다.";
    }
    if (occ === "concentrated") {
      return "중심 집중 배치라 깔끔한 옆선과 정돈된 이마로 개방감을 살립니다.";
    }
    return "중심·외곽 여백이 고른 편이라 기본 기장 밸런스가 안정적입니다.";
  }

  if (axis === "jawline") {
    if (jaw === "angular") {
      return mp.sideVolume === "wide"
        ? "직선감 있는 턱선 각도에 부드러운 옆결을 더해 대비를 낮춥니다."
        : "직선 턱선 윤곽에 맞춰 옆머리를 붙이고 시선을 위쪽으로 올립니다.";
    }
    if (jaw === "curved") {
      return "곡선형 턱선 윤곽에 정돈된 옆선과 입체감으로 선을 또렷이 잡습니다.";
    }
    return "자연형 턱선이라 옆·뒷머리 연결선을 따라 매끄럽게 이어집니다.";
  }

  if (axis === "browEye") {
    if (brow.gapLevel === "close") {
      if (mp.browOpenBenefit) {
        return mp.foreheadExposure === "open"
          ? "눈썹~눈 거리가 가까운 편이라 이마를 열어 시선을 위로 올립니다."
          : "눈썹~눈 거리가 가까운 편이라 한쪽 이마를 열어 시선을 올립니다.";
      }
      return "눈썹~눈 간격이 좁은 편이라 가벼운 앞결로 답답함을 덜어냅니다.";
    }
    if (brow.eyeTilt === "slightly_up") {
      return "눈꼬리가 살짝 올라간 편이라 부드러운 앞결로 인상을 완화합니다.";
    }
    if (brow.eyeTilt === "slightly_down") {
      return "눈꼬리가 내려간 편이라 이마 라인을 정리해 중심감을 세웁니다.";
    }
    if (brow.gapLevel === "wide") {
      return midFaceBand === "긴 편"
        ? "눈썹 위 간격이 여유로워 앞머리 기장으로 세로 시선을 끊어줍니다."
        : "눈썹 위 간격이 여유로워 앞머리 배치로 상·중안부를 연결합니다.";
    }
    return "눈썹·눈 라인이 수평이라 앞머리 높낮이를 자유롭게 조절합니다.";
  }

  // axis === "lowerThird" (with strict non-contradiction rules)
  if (lower === "chin_emphasized") {
    return "하안부 턱끝 비중이 높은 편이라 중·상단 볼륨으로 시선을 나눕니다.";
  }
  if (lower === "philtrum_emphasized") {
    return "인중 구간 비중이 있는 편이라 눈썹선 앞머리로 시선을 분산합니다.";
  }
  if (hairCondition.volume === "숱 많음" && mp.sideVolume === "tight") {
    return "머리숱이 많은 편이라 옆선을 눌러 전체 부피감을 깔끔히 줄입니다.";
  }
  if (hairCondition.thickness === "thick" && mp.goodForThickHair) {
    return "두꺼운 모발의 탄력을 살려 윗·앞 라인 형태를 단단히 고정합니다.";
  }
  if (hairCondition.thickness === "thin" && mp.goodForThinHair) {
    return "얇은 모발에도 컬·질감이 뭉치지 않고 자연스럽게 볼륨이 삽니다.";
  }
  return `인중·턱끝 균형이 고르고 ${thicknessLabel} 조건에서도 유지력이 좋습니다.`;
}

export function matchAndRankStyles(
  hairstyles: Hairstyle[],
  ctx: MatchContext
): StyleMatchResult {
  const scored = hairstyles
    .map((style) => ({
      style,
      score: scoreStyle(style, ctx),
    }))
    .sort((a, b) => b.score - a.score);

  const recommended = scored.slice(0, 4).map((item) => item.style);
  const recommendedStyleIds = recommended.map((s) => s.id);

  // Distribute 4 distinct reasoning axes across recommended cards
  const axesPool: MatchReasonAxis[] = [
    "occupancy",
    "jawline",
    "browEye",
    "lowerThird",
  ];
  const recommendedReasons: Record<string, string> = {};
  recommended.forEach((style, idx) => {
    const axis = axesPool[idx % axesPool.length];
    recommendedReasons[style.id] = buildDynamicMatchReason(style, ctx, axis);
  });

  const avoidCandidate =
    [...scored]
      .reverse()
      .find((item) => !recommendedStyleIds.includes(item.style.id))?.style ??
    hairstyles[hairstyles.length - 1];

  const thicknessLabel = getThicknessKorean(ctx.hairCondition.thickness);
  let avoidReason = `${josaEunNeun(avoidCandidate.name)} 현재 ${ctx.faceShape} 비율과 ${thicknessLabel} 조건에서 앞·옆선 균형을 맞추기 어렵습니다.`;

  if (ctx.harmonyMetrics) {
    const jaw = ctx.harmonyMetrics.jawlineShape.shape;
    const occ = ctx.harmonyMetrics.featureOccupancy.level;
    if (
      ctx.midFaceBand === "긴 편" &&
      avoidCandidate.matchProfile.foreheadExposure === "open"
    ) {
      avoidReason = `${josaEunNeun(avoidCandidate.name)} 이마 전체를 드러내 세로 길이가 더 길어 보일 수 있어 피하는 편이 좋습니다.`;
    } else if (
      occ === "spacious" &&
      avoidCandidate.matchProfile.sideVolume === "tight"
    ) {
      avoidReason = `${josaEunNeun(avoidCandidate.name)} 옆머리를 바짝 눌러 바깥 여백이 넓어 보일 수 있으므로 권장하지 않습니다.`;
    } else if (
      jaw === "curved" &&
      avoidCandidate.avoidFaceShapes.includes(ctx.faceShape)
    ) {
      avoidReason = `${josaEunNeun(avoidCandidate.name)} 곡선형 턱선과 대비가 커져 윤곽 균형이 흐트러질 수 있습니다.`;
    } else if (
      avoidCandidate.hairThicknessFit[ctx.hairCondition.thickness] === "하"
    ) {
      avoidReason = `${josaEunNeun(avoidCandidate.name)} ${thicknessLabel} 기준 앞·옆머리 손질과 형태 유지 부담이 큽니다.`;
    }
  }

  return {
    recommendedStyleIds,
    recommendedReasons,
    avoidStyleId: avoidCandidate.id,
    avoidReason,
  };
}
