export type FaceShape =
  | "계란형"
  | "둥근형"
  | "각진형"
  | "긴형"
  | "역삼각형"
  | "하트형";

export type HairTexture = "직모" | "반곱슬" | "곱슬";
export type HairDensity = "숱 많음" | "보통" | "숱 적음";
export type HairThickness = "thin" | "medium" | "thick";
export type FitLevel = "상" | "중" | "하";
export type DownPermLevel = "필수" | "권장" | "뜨면 권장" | "선택" | "불필요";

export type OccupancyLevel = "spacious" | "balanced" | "concentrated";
export type BrowEyeGap = "close" | "balanced" | "wide";
export type EyeTilt = "slightly_up" | "neutral" | "slightly_down";
export type LowerThirdBalance =
  | "balanced"
  | "philtrum_emphasized"
  | "chin_emphasized";
export type JawlineShape = "curved" | "balanced" | "angular";
export type CaptureConfidence = "high" | "medium";

export interface StyleMatchProfile {
  foreheadExposure: "open" | "semi" | "covered";
  sideVolume: "tight" | "balanced" | "wide";
  topVolume: "low" | "medium" | "high";
  helpsMidFace: "shorten" | "neutral" | "lengthen";
  goodForThickHair: boolean;
  goodForThinHair: boolean;
  goodForOccupancy: OccupancyLevel[];
  goodForJawline: JawlineShape[];
  browOpenBenefit: boolean;
  balancesLowerThird: LowerThirdBalance[];
}

export interface OrderSummary {
  topLength: string;
  sideLength: string;
  permOrTexture: string;
}

export interface LengthSpec {
  side: string;
  frontTop: string;
  back: string;
  downPerm: DownPermLevel;
}

export interface ThicknessNote {
  pros: string;
  cons: string;
  barberTip: string;
}

export interface CustomOrder {
  originalText: string;
  orderChecklist: string[];
  barberScript: string;
  thicknessTip: string;
  note: string;
}

export interface Hairstyle {
  id: string;
  name: string;
  isTrending: boolean;
  oneLineSummary: string;
  visualChangePoint: string;
  orderSummary: OrderSummary;
  bestFaceShapes: FaceShape[];
  avoidFaceShapes: FaceShape[];
  hairTextureFit: Record<HairTexture, FitLevel>;
  hairThicknessFit: Record<HairThickness, FitLevel>;
  thicknessNotes: Record<HairThickness, ThicknessNote>;
  lengthSpec: LengthSpec;
  orderChecklist: string[];
  matchProfile: StyleMatchProfile;
  barberScript: string;
  pros: string[];
  cons: string[];
  stylingMinutes: string;
  englishPromptTemplate: string;
}

export type JawAngleEstimate = "둥근 편" | "보통" | "각진 편";

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface DebugLandmarks {
  foreheadTop: NormalizedPoint;
  browCenter: NormalizedPoint;
  noseBase: NormalizedPoint;
  chinBottom: NormalizedPoint;
  foreheadLeft: NormalizedPoint;
  foreheadRight: NormalizedPoint;
  cheekLeft: NormalizedPoint;
  cheekRight: NormalizedPoint;
  jawLeft: NormalizedPoint;
  jawRight: NormalizedPoint;
}

export type MidFaceBand = "짧은 편" | "평균 범위" | "긴 편";

export interface CaptureQuality {
  confidence: CaptureConfidence;
  reasons: string[];
  warnings: string[];
  rollDeg: number;
  yawDeg: number;
  pitchDeg: number;
  faceHeightRatio: number;
  upperOccludedRisk: boolean;
}

export interface HarmonyMetrics {
  featureOccupancy: {
    level: OccupancyLevel;
    horizontalRatio: number;
    verticalRatio: number;
    summary: string;
  };
  browEyeHarmony: {
    gapLevel: BrowEyeGap;
    gapToIpdRatio: number;
    eyeTilt: EyeTilt;
    eyeTiltDeg: number;
    summary: string;
  };
  lowerThirdSplit: {
    balance: LowerThirdBalance;
    philtrumRatio: number;
    chinRatio: number;
    philtrumPct: number;
    chinPct: number;
    summary: string;
  };
  jawlineShape: {
    shape: JawlineShape;
    jawAngleDeg: number;
    taperRatio: number;
    summary: string;
  };
}

export interface FaceMetrics {
  upperRatio: number;
  midRatio: number;
  lowerRatio: number;
  deltaUpper: number;
  deltaMid: number;
  deltaLower: number;
  midFaceBand: MidFaceBand;
  foreheadWidthRatio: number;
  cheekWidthRatio: number;
  jawWidthRatio: number;
  faceLengthToWidthRatio: number;
  jawAngleEstimate: JawAngleEstimate;
  symmetryScore: number;
  detectedFaceShape: FaceShape;
  rollDeg: number;
  yawDeg: number;
  pitchDeg: number;
  faceHeightRatio: number;
  distanceWarning: boolean;
  upperOccludedRisk: boolean;
  captureQuality: CaptureQuality;
  harmonyMetrics: HarmonyMetrics;
  headlineVerdict: string;
}

export interface ImprovementItem {
  area: string;
  action: string;
  reason: string;
}

export interface AnalyzeResponse {
  mock: boolean;
  headlineVerdict: string;
  faceShapeLabel: FaceShape;
  faceStrengths: string[];
  currentStyleStrengths: string[];
  improvementPlan: ImprovementItem[];
  avoidDirection: string;
  recommendedStyleIds: string[];
  recommendedReasons: Record<string, string>;
  avoidStyleId: string;
  avoidReason: string;
  deltaUpper?: number | null;
  deltaMid?: number | null;
  deltaLower?: number | null;
  harmonyMetrics?: HarmonyMetrics | null;
  captureQuality?: CaptureQuality | null;
}
