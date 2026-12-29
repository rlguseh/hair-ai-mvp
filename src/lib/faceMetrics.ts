"use client";

import type {
  BrowEyeGap,
  CaptureQuality,
  DebugLandmarks,
  EyeTilt,
  FaceMetrics,
  FaceShape,
  HarmonyMetrics,
  JawAngleEstimate,
  JawlineShape,
  LowerThirdBalance,
  MidFaceBand,
  NormalizedPoint,
  OccupancyLevel,
} from "@/types/hairstyle";

export interface FaceMeasurementResult {
  metrics: FaceMetrics | null;
  fallbackMessage: string | null;
  qualityGateFailed: boolean;
  qualityGateReason: string | null;
  debugLandmarks: DebugLandmarks | null;
  ratioSum: number | null;
  failureReason: string | null;
}

interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

interface PixelPoint {
  x: number;
  y: number;
}

// 2-stage quality gate thresholds for everyday frontal smartphone selfies
export const HARD_MAX_YAW_DEG = 16;
export const HARD_MAX_PITCH_DEG = 14;
export const HARD_MAX_ROLL_DEG = 18;
export const HARD_MAX_FACE_HEIGHT_RATIO = 0.78;
export const HARD_MIN_FACE_HEIGHT_RATIO = 0.2;
export const HARD_MAX_MOUTH_OPEN_RATIO = 0.06;

export const SOFT_YAW_DEG = 9;
export const SOFT_PITCH_DEG = 8;
export const SOFT_CLOSE_LENS_RATIO = 0.68;

// Korean male average reference proportions (upper 30.6% / mid 33.7% / lower 35.7%)
export const REF_UPPER_PCT = 30.6;
export const REF_MID_PCT = 33.7;
export const REF_LOWER_PCT = 35.7;

function toPixelPoint(
  p: LandmarkPoint,
  imageWidth: number,
  imageHeight: number
): PixelPoint {
  return {
    x: p.x * imageWidth,
    y: p.y * imageHeight,
  };
}

function rotatePoint(
  p: PixelPoint,
  origin: PixelPoint,
  angleRad: number
): PixelPoint {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const dx = p.x - origin.x;
  const dy = p.y - origin.y;
  return {
    x: origin.x + dx * cos - dy * sin,
    y: origin.y + dx * sin + dy * cos,
  };
}

function distRotated(a: PixelPoint, b: PixelPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function midpoint(a: PixelPoint, b: PixelPoint): PixelPoint {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  };
}

function interiorAngleDeg(
  a: PixelPoint,
  vertex: PixelPoint,
  c: PixelPoint
): number {
  const v1x = a.x - vertex.x;
  const v1y = a.y - vertex.y;
  const v2x = c.x - vertex.x;
  const v2y = c.y - vertex.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-3 || mag2 < 1e-3) return 140;
  const cosTheta = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return (Math.acos(cosTheta) * 180) / Math.PI;
}

function toNormalized(p: LandmarkPoint): NormalizedPoint {
  return {
    x: Number(p.x.toFixed(4)),
    y: Number(p.y.toFixed(4)),
  };
}

function getMidFaceBand(midRatio: number): MidFaceBand {
  if (midRatio < 30) return "짧은 편";
  if (midRatio > 37) return "긴 편";
  return "평균 범위";
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export interface PoseGateEvaluation {
  hardReject: boolean;
  rejectReason: string | null;
  failureCode: string | null;
  confidence: "high" | "medium";
  softReasons: string[];
  warnings: string[];
}

export function evaluatePoseQualityGate(params: {
  rollDeg: number;
  yawDeg: number;
  pitchDeg: number;
  faceHeightRatio: number;
  mouthOpenRatio: number;
}): PoseGateEvaluation {
  const { rollDeg, yawDeg, pitchDeg, faceHeightRatio, mouthOpenRatio } = params;

  if (Math.abs(yawDeg) > HARD_MAX_YAW_DEG) {
    return {
      hardReject: true,
      rejectReason:
        "고개가 좌우로 크게 돌아가 있어 비율이 왜곡됩니다. 팔을 편 눈높이 정면으로 다시 찍어 주세요.",
      failureCode: `Yaw 초과 (${yawDeg}° / 허용 ±${HARD_MAX_YAW_DEG}°)`,
      confidence: "medium",
      softReasons: [],
      warnings: [],
    };
  }

  if (Math.abs(pitchDeg) > HARD_MAX_PITCH_DEG) {
    return {
      hardReject: true,
      rejectReason:
        "고개가 위아래로 크게 기울어 비율이 왜곡됩니다. 팔을 편 눈높이 정면으로 다시 찍어 주세요.",
      failureCode: `Pitch 초과 (${pitchDeg}° / 허용 ±${HARD_MAX_PITCH_DEG}°)`,
      confidence: "medium",
      softReasons: [],
      warnings: [],
    };
  }

  if (Math.abs(rollDeg) > HARD_MAX_ROLL_DEG) {
    return {
      hardReject: true,
      rejectReason:
        "고개가 옆으로 많이 기울어져 있습니다. 수평을 맞춰 정면으로 다시 촬영해 주세요.",
      failureCode: `Roll 초과 (${rollDeg}° / 허용 ±${HARD_MAX_ROLL_DEG}°)`,
      confidence: "medium",
      softReasons: [],
      warnings: [],
    };
  }

  if (faceHeightRatio > HARD_MAX_FACE_HEIGHT_RATIO) {
    return {
      hardReject: true,
      rejectReason:
        "얼굴이 렌즈와 너무 가깝습니다. 팔을 조금 더 뻗어 촬영해 주세요.",
      failureCode: `초근접 왜곡 (얼굴 비율 ${Math.round(faceHeightRatio * 100)}%)`,
      confidence: "medium",
      softReasons: [],
      warnings: [],
    };
  }

  if (faceHeightRatio < HARD_MIN_FACE_HEIGHT_RATIO) {
    return {
      hardReject: true,
      rejectReason:
        "얼굴이 너무 멀리 찍혀 세부 비율 측정이 어렵습니다. 상반신이 나오게 조금 더 가까이서 촬영해 주세요.",
      failureCode: `거리 과다 (얼굴 비율 ${Math.round(faceHeightRatio * 100)}%)`,
      confidence: "medium",
      softReasons: [],
      warnings: [],
    };
  }

  if (mouthOpenRatio > HARD_MAX_MOUTH_OPEN_RATIO) {
    return {
      hardReject: true,
      rejectReason:
        "입을 다문 무표정 상태에서 하안부와 턱선 비율을 정확히 잴 수 있습니다. 입을 다물고 다시 찍어 주세요.",
      failureCode: `입 벌림 감지 (비율 ${mouthOpenRatio.toFixed(3)})`,
      confidence: "medium",
      softReasons: [],
      warnings: [],
    };
  }

  const softReasons: string[] = [];
  const warnings: string[] = [];

  if (Math.abs(yawDeg) > SOFT_YAW_DEG || Math.abs(pitchDeg) > SOFT_PITCH_DEG) {
    softReasons.push("mild_angle");
    warnings.push("셀카 각도 자동 보정 적용");
  }

  if (faceHeightRatio >= SOFT_CLOSE_LENS_RATIO) {
    softReasons.push("close_lens");
    warnings.push("근접 셀카 보수 보정 적용");
  }

  return {
    hardReject: false,
    rejectReason: null,
    failureCode: null,
    confidence: softReasons.length > 0 ? "medium" : "high",
    softReasons,
    warnings,
  };
}

function estimateFaceShape(
  lengthToWidth: number,
  foreheadRatio: number,
  jawRatio: number,
  jawAngle: JawAngleEstimate
): FaceShape {
  if (lengthToWidth >= 1.48) {
    return "긴형";
  }
  if (lengthToWidth <= 1.24 && jawAngle === "둥근 편") {
    return "둥근형";
  }
  if (jawAngle === "각진 편" && jawRatio >= 84) {
    return "각진형";
  }
  if (foreheadRatio - jawRatio >= 16) {
    return jawAngle === "둥근 편" ? "하트형" : "역삼각형";
  }
  return "계란형";
}

function computeSymmetryScore(
  landmarks: LandmarkPoint[],
  w: number,
  h: number,
  eyeCenter: PixelPoint,
  rollCorrectionRad: number
): number {
  const top = rotatePoint(
    toPixelPoint(landmarks[168], w, h),
    eyeCenter,
    rollCorrectionRad
  );
  const bottom = rotatePoint(
    toPixelPoint(landmarks[152], w, h),
    eyeCenter,
    rollCorrectionRad
  );
  const midX = (top.x + bottom.x) / 2;

  const pairs: Array<[number, number]> = [
    [234, 454],
    [172, 397],
    [33, 263],
    [54, 284],
    [61, 291],
  ];

  let totalDiffRatio = 0;
  let count = 0;

  for (const [leftIdx, rightIdx] of pairs) {
    const lRaw = landmarks[leftIdx];
    const rRaw = landmarks[rightIdx];
    if (!lRaw || !rRaw) continue;
    const l = rotatePoint(toPixelPoint(lRaw, w, h), eyeCenter, rollCorrectionRad);
    const r = rotatePoint(toPixelPoint(rRaw, w, h), eyeCenter, rollCorrectionRad);
    const dL = Math.abs(l.x - midX);
    const dR = Math.abs(r.x - midX);
    const avg = (dL + dR) / 2;
    if (avg > 1) {
      totalDiffRatio += Math.abs(dL - dR) / avg;
      count += 1;
    }
  }

  if (count === 0) return 90;
  const meanAsymmetry = totalDiffRatio / count;
  return Math.round(clamp(100 - meanAsymmetry * 100, 60, 99));
}

function estimatePoseDegrees(
  landmarks: LandmarkPoint[],
  w: number,
  h: number,
  matrixData?: Float32Array | number[] | null
): { rollDeg: number; yawDeg: number; pitchDeg: number } {
  const leftEye = toPixelPoint(landmarks[33], w, h);
  const rightEye = toPixelPoint(landmarks[263], w, h);
  const rollDeg =
    (Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * 180) /
    Math.PI;

  if (matrixData && matrixData.length >= 16) {
    const r02 = matrixData[2];
    const r12 = matrixData[6];
    const r22 = matrixData[10];
    const yawRad = Math.atan2(r02, Math.hypot(r12, r22));
    const pitchRad = Math.atan2(-r12, r22);
    return {
      rollDeg: Number(rollDeg.toFixed(1)),
      yawDeg: Number(((yawRad * 180) / Math.PI).toFixed(1)),
      pitchDeg: Number(((pitchRad * 180) / Math.PI).toFixed(1)),
    };
  }

  const noseTip = toPixelPoint(landmarks[1], w, h);
  const leftCheek = toPixelPoint(landmarks[234], w, h);
  const rightCheek = toPixelPoint(landmarks[454], w, h);
  const dLeft = Math.abs(noseTip.x - leftCheek.x);
  const dRight = Math.abs(rightCheek.x - noseTip.x);
  const cheekSpan = Math.max(1, dLeft + dRight);
  const yawDeg = clamp(((dLeft - dRight) / cheekSpan) * 45, -45, 45);

  const nasion = toPixelPoint(landmarks[168], w, h);
  const chin = toPixelPoint(landmarks[152], w, h);
  const eyeMidY = (leftEye.y + rightEye.y) / 2;
  const faceSpan = Math.max(1, chin.y - nasion.y);
  const pitchNorm = (eyeMidY - nasion.y) / faceSpan;
  const pitchDeg = clamp((pitchNorm - 0.08) * 60, -35, 35);

  return {
    rollDeg: Number(rollDeg.toFixed(1)),
    yawDeg: Number(yawDeg.toFixed(1)),
    pitchDeg: Number(pitchDeg.toFixed(1)),
  };
}

function buildHeadlineVerdict(params: {
  faceShape: FaceShape;
  midFaceBand: MidFaceBand;
  deltaLower: number;
  lengthToWidth: number;
  jawRatio: number;
  upperOccludedRisk: boolean;
  harmony: HarmonyMetrics;
}): string {
  const {
    faceShape,
    midFaceBand,
    deltaLower,
    lengthToWidth,
    jawRatio,
    upperOccludedRisk,
    harmony,
  } = params;

  if (upperOccludedRisk) {
    return `${faceShape} 추정 비율 · 앞머리 가림 가능성을 감안해 눈썹·중안부와 ${
      harmony.jawlineShape.shape === "angular"
        ? "직선 턱선 완화"
        : "깔끔한 옆라인 연결"
    } 중심으로 설계 권장`;
  }

  if (
    harmony.lowerThirdSplit.balance === "chin_emphasized" &&
    deltaLower >= 2.5
  ) {
    return "하안부 턱끝 비중이 길고 중안부가 짧은 편이라, 위쪽 과볼륨보다 시선을 중·상단으로 분산하는 밸런스 권장";
  }
  if (
    harmony.lowerThirdSplit.balance === "philtrum_emphasized" ||
    midFaceBand === "긴 편"
  ) {
    return "중안부·인중 구간의 세로 비중이 느껴져, 눈썹선 근처 앞머리로 시선을 가로로 분산하는 설계 권장";
  }
  if (harmony.jawlineShape.shape === "angular" || jawRatio >= 84) {
    return "직선감 있는 턱선 윤곽에 맞춰 옆머리를 슬림하게 붙이고 부드러운 앞결·질감으로 대비를 완화하는 방향 권장";
  }
  if (harmony.featureOccupancy.level === "spacious") {
    return "바깥 여백 비중이 여유로운 편이라, 옆 볼륨·텍스처와 자연스러운 앞머리로 중심 밀도를 채우는 균형 권장";
  }
  if (lengthToWidth <= 1.24 || faceShape === "둥근형") {
    return "가로 폭이 느껴지는 비율이므로, 옆선 다운펌으로 폭을 줄이고 정수리·앞머리 세로감을 살리는 설계 권장";
  }
  return `${faceShape} 기반의 안정적인 비율로, ${
    harmony.browEyeHarmony.gapLevel === "close"
      ? "눈썹 위 이마 노출을 조절한"
      : "옆라인 정돈과"
  } 깔끔한 질감 설계가 핵심`;
}

async function runMediaPipeMeasurement(
  imageBase64: string
): Promise<FaceMeasurementResult> {
  const vision = await import("@mediapipe/tasks-vision");
  const { FaceLandmarker, FilesetResolver } = vision;

  const filesetResolver = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
  );

  const landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      delegate: "CPU",
    },
    runningMode: "IMAGE",
    numFaces: 1,
    outputFacialTransformationMatrixes: true,
  });

  try {
    const img = new Image();
    img.src = imageBase64;
    await img.decode();

    // Force true decoded pixel dimensions (never CSS display size)
    const w = img.naturalWidth || img.width || 1;
    const h = img.naturalHeight || img.height || 1;

    const result = landmarker.detect(img);
    const landmarks = result.faceLandmarks?.[0];

    if (!landmarks || landmarks.length < 460) {
      return {
        metrics: null,
        fallbackMessage:
          "정면 얼굴이 정확히 감지되지 않았습니다. 정면으로 다시 촬영해 주세요.",
        qualityGateFailed: true,
        qualityGateReason: "정면 얼굴이 감지되지 않았습니다.",
        debugLandmarks: null,
        ratioSum: null,
        failureReason: "얼굴 미감지 (랜드마크 부족)",
      };
    }

    const matrixData = result.facialTransformationMatrixes?.[0]?.data ?? null;
    const { rollDeg, yawDeg, pitchDeg } = estimatePoseDegrees(
      landmarks,
      w,
      h,
      matrixData
    );

    // Bounding box & mouth open checks in pixel space
    let minY = 1;
    let maxY = 0;
    for (const pt of landmarks) {
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
    const faceHeightRatio = Number((maxY - minY).toFixed(2));

    const leftEyePx = toPixelPoint(landmarks[33], w, h);
    const rightEyePx = toPixelPoint(landmarks[263], w, h);
    const eyeCenter = midpoint(leftEyePx, rightEyePx);
    const rollCorrectionRad = -(rollDeg * Math.PI) / 180;

    const pt = (idx: number) =>
      rotatePoint(
        toPixelPoint(landmarks[idx], w, h),
        eyeCenter,
        rollCorrectionRad
      );

    const foreheadTop = pt(10);
    const nasion = pt(168);
    const subnasale = pt(94);
    const chinBottom = pt(152);
    const upperInnerLip = pt(13);
    const lowerInnerLip = pt(14);
    const lowerLipBottom = pt(17);

    const rawFaceSpan = distRotated(foreheadTop, chinBottom);
    const mouthOpenRatio =
      rawFaceSpan > 1
        ? distRotated(upperInnerLip, lowerInnerLip) / rawFaceSpan
        : 0;

    const gate = evaluatePoseQualityGate({
      rollDeg,
      yawDeg,
      pitchDeg,
      faceHeightRatio,
      mouthOpenRatio,
    });

    if (gate.hardReject) {
      return {
        metrics: null,
        fallbackMessage: null,
        qualityGateFailed: true,
        qualityGateReason: gate.rejectReason,
        debugLandmarks: null,
        ratioSum: null,
        failureReason: gate.failureCode,
      };
    }

    /**
     * Vertical thirds landmark definition (pixel space, roll-corrected):
     * - Upper face: 10 (upper forehead) ~ 168 (nasion). MediaPipe landmark 10
     *   sits slightly below the anatomical hairline, so 1.12x compensates.
     * - Mid face: 168 (nasion) ~ 94 (subnasale).
     * - Lower face: 94 (subnasale) ~ 152 (menton).
     */
    const rawUpper = distRotated(foreheadTop, nasion) * 1.12;
    const rawMid = distRotated(nasion, subnasale);
    const rawLower = distRotated(subnasale, chinBottom);
    const totalVertical = rawUpper + rawMid + rawLower;

    if (totalVertical <= 1) {
      return {
        metrics: null,
        fallbackMessage:
          "정면 얼굴이 정확히 감지되지 않아 기본 모드로 진행합니다",
        qualityGateFailed: false,
        qualityGateReason: null,
        debugLandmarks: null,
        ratioSum: null,
        failureReason: "유효하지 않은 세로 길이",
      };
    }

    const upperRatio = Math.round((rawUpper / totalVertical) * 100);
    const midRatio = Math.round((rawMid / totalVertical) * 100);
    const lowerRatio = 100 - upperRatio - midRatio;
    const ratioSum = upperRatio + midRatio + lowerRatio;
    const upperOccludedRisk = upperRatio < 24;

    const deltaUpper = Number((upperRatio - REF_UPPER_PCT).toFixed(1));
    const deltaMid = Number((midRatio - REF_MID_PCT).toFixed(1));
    const deltaLower = Number((lowerRatio - REF_LOWER_PCT).toFixed(1));
    const midFaceBand = getMidFaceBand(midRatio);

    const foreheadLeft = pt(54);
    const foreheadRight = pt(284);
    const cheekLeft = pt(234);
    const cheekRight = pt(454);
    const jawLeft = pt(172);
    const jawRight = pt(397);

    const foreheadW = distRotated(foreheadLeft, foreheadRight);
    const cheekW = distRotated(cheekLeft, cheekRight);
    const jawW = distRotated(jawLeft, jawRight);

    if (cheekW <= 1) {
      return {
        metrics: null,
        fallbackMessage:
          "정면 얼굴이 정확히 감지되지 않아 기본 모드로 진행합니다",
        qualityGateFailed: false,
        qualityGateReason: null,
        debugLandmarks: null,
        ratioSum: null,
        failureReason: "유효하지 않은 광대 너비",
      };
    }

    const cheekWidthRatio = 100;
    const foreheadWidthRatio = Math.round((foreheadW / cheekW) * 100);
    const jawWidthRatio = Math.round((jawW / cheekW) * 100);
    const faceLengthToWidthRatio = Number((totalVertical / cheekW).toFixed(2));

    // --- 4 Harmony Metrics (excluding nose width & lip thickness) ---
    const isCloseLens = gate.softReasons.includes("close_lens");

    // 1) Feature Occupancy (heuristic bands with conservative close-lens buffer)
    const leftOuterEye = pt(33);
    const rightOuterEye = pt(263);
    const leftInnerEye = pt(133);
    const rightInnerEye = pt(362);

    const outerEyeW = distRotated(leftOuterEye, rightOuterEye);
    const hOccupancy = Number((outerEyeW / cheekW).toFixed(2));
    const vOccupancy = Number(
      (distRotated(nasion, lowerLipBottom) / totalVertical).toFixed(2)
    );
    const concentratedHThreshold = isCloseLens ? 0.75 : 0.72;

    let occupancyLevel: OccupancyLevel = "balanced";
    if (hOccupancy < 0.62 || vOccupancy < 0.49) {
      occupancyLevel = "spacious";
    } else if (hOccupancy > concentratedHThreshold && vOccupancy > 0.56) {
      occupancyLevel = "concentrated";
    }

    const occupancySummary =
      occupancyLevel === "spacious"
        ? "바깥 여백 여유 · 옆 볼륨/질감 보강 적합"
        : occupancyLevel === "concentrated"
        ? "중심 집중 배치 · 깔끔한 옆선 개방감 적합"
        : "중심·외곽 여백 균형 배치";

    // 2) Brow-to-Eye Gap (normalized by IPD) & Roll-corrected Eye Tilt
    const leftEyeCtr = midpoint(leftOuterEye, leftInnerEye);
    const rightEyeCtr = midpoint(rightInnerEye, rightOuterEye);
    const ipd = Math.max(1, distRotated(leftEyeCtr, rightEyeCtr));

    const leftBrowLower = pt(105);
    const leftUpperLid = pt(159);
    const rightBrowLower = pt(334);
    const rightUpperLid = pt(386);
    const avgBrowGapPx =
      (Math.abs(leftUpperLid.y - leftBrowLower.y) +
        Math.abs(rightUpperLid.y - rightBrowLower.y)) /
      2;
    const gapToIpdRatio = Number((avgBrowGapPx / ipd).toFixed(2));

    let gapLevel: BrowEyeGap = "balanced";
    if (gapToIpdRatio < 0.25) gapLevel = "close";
    else if (gapToIpdRatio > 0.33) gapLevel = "wide";

    const leftTiltDeg =
      (Math.atan2(
        leftInnerEye.y - leftOuterEye.y,
        Math.max(1, leftInnerEye.x - leftOuterEye.x)
      ) *
        180) /
      Math.PI;
    const rightTiltDeg =
      (Math.atan2(
        rightInnerEye.y - rightOuterEye.y,
        Math.max(1, rightOuterEye.x - rightInnerEye.x)
      ) *
        180) /
      Math.PI;
    const eyeTiltDeg = Number(((leftTiltDeg + rightTiltDeg) / 2).toFixed(1));

    let eyeTilt: EyeTilt = "neutral";
    if (eyeTiltDeg > 2.5) eyeTilt = "slightly_up";
    else if (eyeTiltDeg < -2.5) eyeTilt = "slightly_down";

    const gapLabel =
      gapLevel === "close"
        ? "눈썹~눈 가까움"
        : gapLevel === "wide"
        ? "눈썹~눈 여유"
        : "눈썹~눈 보통";
    const tiltLabel =
      eyeTilt === "slightly_up"
        ? "눈꼬리 살짝 올라감"
        : eyeTilt === "slightly_down"
        ? "눈꼬리 살짝 내려감"
        : "수평 눈매";

    // 3) Lower Third Split: Philtrum (94 ~ stomion) vs Chin (stomion ~ 152)
    const stomion = midpoint(upperInnerLip, lowerInnerLip);
    const philtrumDist = distRotated(subnasale, stomion);
    const chinDist = distRotated(stomion, chinBottom);
    const lowerSum = Math.max(1, philtrumDist + chinDist);
    const philtrumRatio = Number((philtrumDist / lowerSum).toFixed(2));
    const chinRatio = Number((1 - philtrumRatio).toFixed(2));
    const philtrumPct = Math.round(philtrumRatio * 100);
    const chinPct = 100 - philtrumPct;

    let lowerBalance: LowerThirdBalance = "balanced";
    if (philtrumRatio < 0.28) lowerBalance = "chin_emphasized";
    else if (philtrumRatio > 0.38) lowerBalance = "philtrum_emphasized";

    const lowerSummary =
      lowerBalance === "chin_emphasized"
        ? "턱끝 비중이 상대적으로 높음"
        : lowerBalance === "philtrum_emphasized"
        ? "상단 인중 구간 비중이 상대적으로 높음"
        : "인중·턱끝 균형 배분";

    // 4) Frontal Jawline Shape: interior gonion angle + jaw/cheek taper
    const leftJawAngle = interiorAngleDeg(cheekLeft, jawLeft, chinBottom);
    const rightJawAngle = interiorAngleDeg(cheekRight, jawRight, chinBottom);
    const jawAngleDeg = Number(
      ((leftJawAngle + rightJawAngle) / 2).toFixed(1)
    );
    const taperRatio = Number((jawW / cheekW).toFixed(2));

    let jawline: JawlineShape = "balanced";
    if (jawAngleDeg <= 136 || taperRatio >= 0.84) {
      jawline = "angular";
    } else if (jawAngleDeg >= 146 || taperRatio <= 0.74) {
      jawline = "curved";
    }

    const jawAngleEstimate: JawAngleEstimate =
      jawline === "angular"
        ? "각진 편"
        : jawline === "curved"
        ? "둥근 편"
        : "보통";

    const jawSummary =
      jawline === "angular"
        ? "직선·각진형 · 부드러운 옆결 권장"
        : jawline === "curved"
        ? "곡선형 · 깔끔한 옆선 정돈 적합"
        : "자연형 · 무난한 옆선 연결";

    const harmonyMetrics: HarmonyMetrics = {
      featureOccupancy: {
        level: occupancyLevel,
        horizontalRatio: hOccupancy,
        verticalRatio: vOccupancy,
        summary: occupancySummary,
      },
      browEyeHarmony: {
        gapLevel,
        gapToIpdRatio,
        eyeTilt,
        eyeTiltDeg,
        summary: `${gapLabel} · ${tiltLabel}`,
      },
      lowerThirdSplit: {
        balance: lowerBalance,
        philtrumRatio,
        chinRatio,
        philtrumPct,
        chinPct,
        summary: lowerSummary,
      },
      jawlineShape: {
        shape: jawline,
        jawAngleDeg,
        taperRatio,
        summary: jawSummary,
      },
    };

    const symmetryScore = computeSymmetryScore(
      landmarks,
      w,
      h,
      eyeCenter,
      rollCorrectionRad
    );
    const detectedFaceShape = estimateFaceShape(
      faceLengthToWidthRatio,
      foreheadWidthRatio,
      jawWidthRatio,
      jawAngleEstimate
    );

    const captureQuality: CaptureQuality = {
      confidence: gate.confidence,
      reasons: gate.softReasons,
      warnings: gate.warnings,
      rollDeg,
      yawDeg,
      pitchDeg,
      faceHeightRatio,
      upperOccludedRisk,
    };

    const headlineVerdict = buildHeadlineVerdict({
      faceShape: detectedFaceShape,
      midFaceBand,
      deltaLower,
      lengthToWidth: faceLengthToWidthRatio,
      jawRatio: jawWidthRatio,
      upperOccludedRisk,
      harmony: harmonyMetrics,
    });

    const debugLandmarks: DebugLandmarks | null =
      process.env.NODE_ENV === "development"
        ? {
            foreheadTop: toNormalized(landmarks[10]),
            browCenter: toNormalized(landmarks[168]),
            noseBase: toNormalized(landmarks[94]),
            chinBottom: toNormalized(landmarks[152]),
            foreheadLeft: toNormalized(landmarks[54]),
            foreheadRight: toNormalized(landmarks[284]),
            cheekLeft: toNormalized(landmarks[234]),
            cheekRight: toNormalized(landmarks[454]),
            jawLeft: toNormalized(landmarks[172]),
            jawRight: toNormalized(landmarks[397]),
          }
        : null;

    return {
      metrics: {
        upperRatio,
        midRatio,
        lowerRatio,
        deltaUpper,
        deltaMid,
        deltaLower,
        midFaceBand,
        foreheadWidthRatio,
        cheekWidthRatio,
        jawWidthRatio,
        faceLengthToWidthRatio,
        jawAngleEstimate,
        symmetryScore,
        detectedFaceShape,
        rollDeg,
        yawDeg,
        pitchDeg,
        faceHeightRatio,
        distanceWarning: isCloseLens,
        upperOccludedRisk,
        captureQuality,
        harmonyMetrics,
        headlineVerdict,
      },
      fallbackMessage: null,
      qualityGateFailed: false,
      qualityGateReason: null,
      debugLandmarks,
      ratioSum,
      failureReason: null,
    };
  } finally {
    landmarker.close();
  }
}

export async function measureFaceMetricsFromBase64(
  imageBase64: string
): Promise<FaceMeasurementResult> {
  if (typeof window === "undefined") {
    return {
      metrics: null,
      fallbackMessage: "정면 얼굴이 정확히 감지되지 않아 기본 모드로 진행합니다",
      qualityGateFailed: false,
      qualityGateReason: null,
      debugLandmarks: null,
      ratioSum: null,
      failureReason: "SSR 환경",
    };
  }

  const originalConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    const first = typeof args[0] === "string" ? args[0] : "";
    if (
      first.startsWith("INFO:") ||
      first.includes("TensorFlow Lite XNNPACK delegate")
    ) {
      return;
    }
    originalConsoleError(...args);
  };

  try {
    const timeoutPromise = new Promise<FaceMeasurementResult>((resolve) => {
      setTimeout(() => {
        resolve({
          metrics: null,
          fallbackMessage:
            "정면 얼굴이 정확히 감지되지 않아 기본 모드로 진행합니다",
          qualityGateFailed: false,
          qualityGateReason: null,
          debugLandmarks: null,
          ratioSum: null,
          failureReason: "모델 로드 시간 초과 (모바일 네트워크)",
        });
      }, 8000);
    });

    return await Promise.race([
      runMediaPipeMeasurement(imageBase64),
      timeoutPromise,
    ]);
  } catch {
    return {
      metrics: null,
      fallbackMessage:
        "정면 얼굴이 정확히 감지되지 않아 기본 모드로 진행합니다",
      qualityGateFailed: false,
      qualityGateReason: null,
      debugLandmarks: null,
      ratioSum: null,
      failureReason: "모델 로드 또는 추론 실패",
    };
  } finally {
    console.error = originalConsoleError;
  }
}
