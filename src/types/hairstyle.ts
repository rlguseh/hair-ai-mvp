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
  femaleAppealPoint: string;
  bestFaceShapes: FaceShape[];
  avoidFaceShapes: FaceShape[];
  hairTextureFit: Record<HairTexture, FitLevel>;
  hairThicknessFit: Record<HairThickness, FitLevel>;
  thicknessNotes: Record<HairThickness, ThicknessNote>;
  lengthSpec: LengthSpec;
  orderChecklist: string[];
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
}
