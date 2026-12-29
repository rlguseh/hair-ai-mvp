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

function josaEuro(word: string): string {
  if (!word) return word;
  const last = word.charCodeAt(word.length - 1);
  if (last < 0xac00 || last > 0xd7a3) return `${word}로`;
  const jong = (last - 0xac00) % 28;
  // Batchim 0 (none) or 8 (ㄹ) uses "로", otherwise "으로"
  return `${word}${jong === 0 || jong === 8 ? "로" : "으로"}`;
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
  const { faceShape, harmonyMetrics, hairCondition } = ctx;
  const mp = style.matchProfile;

  if (style.bestFaceShapes.includes(faceShape)) score += 30;
  if (style.avoidFaceShapes.includes(faceShape)) score -= 42;

  score += fitScore(style.hairTextureFit[hairCondition.texture]);
  score += fitScore(style.hairThicknessFit[hairCondition.thickness]);

  if (harmonyMetrics) {
    const occ = harmonyMetrics.featureOccupancy.level;
    const jaw = harmonyMetrics.jawlineShape.shape;
    const brow = harmonyMetrics.browEyeHarmony;
    const lower = harmonyMetrics.lowerThirdSplit.balance;

    if (mp.goodForOccupancy.includes(occ)) score += 18;
    if (mp.goodForJawline.includes(jaw)) score += 18;
    if (mp.balancesLowerThird.includes(lower)) score += 16;

    if (brow.gapLevel === "close" || brow.eyeTilt === "slightly_down") {
      if (mp.browOpenBenefit === "open") score += 14;
      else if (mp.browOpenBenefit === "cover") score -= 4;
    } else if (
      brow.eyeTilt === "slightly_up" ||
      brow.gapLevel === "wide"
    ) {
      if (mp.browOpenBenefit === "cover" || mp.browOpenBenefit === "balanced") {
        score += 12;
      }
    } else if (mp.browOpenBenefit === "balanced") {
      score += 8;
    }

    if (occ === "spacious" && mp.sideVolumeRole === "add_width") score += 8;
    if (occ === "concentrated" && mp.sideVolumeRole === "press") score += 8;
  }

  return score;
}

export function buildDynamicMatchReason(
  style: Hairstyle,
  ctx: MatchContext,
  axis: MatchReasonAxis
): string {
  const { harmonyMetrics, hairCondition } = ctx;
  const mp = style.matchProfile;
  const thicknessLabel = getThicknessKorean(hairCondition.thickness);

  if (!harmonyMetrics) {
    return `${ctx.faceShape} 균형과 ${hairCondition.texture}·${thicknessLabel} 조건에서 ${style.name}의 실루엣을 안정적으로 유지할 수 있습니다.`;
  }

  const occ = harmonyMetrics.featureOccupancy.level;
  const jaw = harmonyMetrics.jawlineShape.shape;
  const brow = harmonyMetrics.browEyeHarmony;
  const lower = harmonyMetrics.lowerThirdSplit.balance;

  if (axis === "occupancy") {
    if (occ === "spacious") {
      return mp.sideVolumeRole === "add_width"
        ? `바깥 여백 비중이 여유로운 편이라 ${style.name}의 옆 볼륨·질감으로 중심부 밀도를 자연스럽게 모읍니다.`
        : `외곽 여백이 여유 있는 비율이므로 ${style.name}의 앞·윗머리 질감 레이어로 시선 중심을 안쪽으로 모읍니다.`;
    }
    if (occ === "concentrated") {
      return `이목구비가 중심에 모인 배치라 ${style.name}의 깔끔한 옆선 정리와 정돈된 가르마로 개방감을 살립니다.`;
    }
    return `중심·외곽 여백이 균형 잡힌 편이라 ${style.name}의 기본 기장 비율을 그대로 살려도 조화가 안정적입니다.`;
  }

  if (axis === "jawline") {
    if (jaw === "angular") {
      return mp.sideVolumeRole === "add_width"
        ? `직선감 있는 턱선 윤곽에 ${style.name}의 부드러운 옆결 흐름을 더해 윤곽 대비를 자연스럽게 낮춥니다.`
        : `직선감 있는 턱선 라인에 맞춰 ${josaEuro(style.name)} 옆머리를 슬림하게 붙이고 시선을 윗라인으로 분산합니다.`;
    }
    if (jaw === "curved") {
      return `곡선형 턱선 윤곽에 ${style.name}의 정돈된 옆라인과 입체감 있는 윗머리를 더해 인상을 또렷하게 잡습니다.`;
    }
    return `자연형 턱선 윤곽과 ${style.name}의 실루엣이 충돌 없이 이어져 ${thicknessLabel}에서도 옆·뒷선 연결이 깔끔합니다.`;
  }

  if (axis === "browEye") {
    if (brow.gapLevel === "close") {
      return mp.browOpenBenefit === "open"
        ? `눈썹~눈 거리가 가까운 편이라 ${josaEuro(style.name)} 이마를 한쪽 또는 부분 오픈해 시선을 위로 분산합니다.`
        : `눈썹~눈 간격이 좁은 편이므로 ${style.name}의 가벼운 앞머리 결로 눈썹 위 답답함을 줄여줍니다.`;
    }
    if (brow.eyeTilt === "slightly_up") {
      return `눈꼬리가 살짝 올라간 눈매에 ${style.name}의 부드러운 앞결·C컬을 더해 인상을 한층 유연하게 조율합니다.`;
    }
    if (brow.eyeTilt === "slightly_down") {
      return `부드럽게 내려간 눈매 균형에 맞춰 ${josaEuro(style.name)} 이마 라인을 정돈해 또렷한 중심감을 세웁니다.`;
    }
    if (brow.gapLevel === "wide") {
      return `눈썹 위 간격에 여유가 있는 편이라 ${style.name}의 앞머리 기장 배치로 상·중안부 시선을 안정적으로 연결합니다.`;
    }
    return `수평 눈매와 눈썹 간격이 안정적이어서 ${style.name}의 앞머리 높낮이를 기분과 복장에 맞게 조절하기 좋습니다.`;
  }

  // axis === "lowerThird"
  if (lower === "chin_emphasized") {
    return `하안부 턱끝 비중이 상대적으로 높은 편이라 ${style.name}의 중·상단 볼륨 배치로 전체 시선 균형을 맞춥니다.`;
  }
  if (lower === "philtrum_emphasized") {
    return `하안부 상단(인중) 구간 비중이 있는 편이므로 ${style.name}의 눈썹선 근처 앞머리 라인으로 시선을 분산합니다.`;
  }
  return `인중·턱끝 균형이 고른 편이고 ${hairCondition.texture}·${thicknessLabel} 조건과 맞물려 ${style.name}의 유지력이 높습니다.`;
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

  // Assign distinct primary axes across the 4 recommended styles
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

  // Avoid style: lowest-scoring style outside recommended list
  const avoidCandidate =
    [...scored]
      .reverse()
      .find((item) => !recommendedStyleIds.includes(item.style.id))?.style ??
    hairstyles[hairstyles.length - 1];

  const thicknessLabel = getThicknessKorean(ctx.hairCondition.thickness);
  let avoidReason = `${josaEunNeun(avoidCandidate.name)} 현재 ${ctx.faceShape} 비율과 ${thicknessLabel} 조건에서 손질 난이도가 높아 비추천합니다.`;

  if (ctx.harmonyMetrics) {
    const jaw = ctx.harmonyMetrics.jawlineShape.shape;
    const occ = ctx.harmonyMetrics.featureOccupancy.level;
    if (
      avoidCandidate.avoidFaceShapes.includes(ctx.faceShape) &&
      avoidCandidate.hairThicknessFit[ctx.hairCondition.thickness] === "하"
    ) {
      avoidReason = `${josaEunNeun(avoidCandidate.name)} ${ctx.faceShape} 비율과 맞지 않고 ${thicknessLabel} 기준 관리 부담이 커서 피하는 편이 좋습니다.`;
    } else if (
      jaw === "curved" &&
      avoidCandidate.matchProfile.sideVolumeRole === "press" &&
      avoidCandidate.avoidFaceShapes.includes(ctx.faceShape)
    ) {
      avoidReason = `${josaEunNeun(avoidCandidate.name)} 곡선형 윤곽에서 얼굴 폭이나 볼륨 대비가 부각될 수 있어 우선순위에서 제외했습니다.`;
    } else if (
      occ === "spacious" &&
      avoidCandidate.matchProfile.sideVolumeRole === "press"
    ) {
      avoidReason = `${josaEunNeun(avoidCandidate.name)} 옆 볼륨을 강하게 눌러 바깥 여백이 도드라져 보일 수 있으므로 권장하지 않습니다.`;
    }
  }

  return {
    recommendedStyleIds,
    recommendedReasons,
    avoidStyleId: avoidCandidate.id,
    avoidReason,
  };
}
