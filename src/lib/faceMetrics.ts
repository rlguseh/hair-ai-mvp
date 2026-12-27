"use client";

import type {
  DebugLandmarks,
  FaceMetrics,
  FaceShape,
  JawAngleEstimate,
  MidFaceBand,
  NormalizedPoint,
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

// Quality gate thresholds for frontal facial proportion measurement
export const MAX_YAW_DEG = 12;
export const MAX_PITCH_DEG = 10;
export const MAX_FACE_HEIGHT_RATIO = 0.8;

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
  // Roll from inter-ocular line in pixel space
  const leftEye = toPixelPoint(landmarks[33], w, h);
  const rightEye = toPixelPoint(landmarks[263], w, h);
  const rollDeg =
    (Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * 180) /
    Math.PI;

  // If 4x4 facial transformation matrix is available, extract Yaw & Pitch from rotation submatrix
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

  // Fallback geometric Yaw & Pitch when matrix is empty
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
  deltaMid: number;
  deltaLower: number;
  lengthToWidth: number;
  jawRatio: number;
}): string {
  const {
    faceShape,
    midFaceBand,
    deltaLower,
    lengthToWidth,
    jawRatio,
  } = params;

  if (midFaceBand === "짧은 편" && deltaLower >= 3) {
    return "턱선·하안부 비중이 상대적으로 길어, 위쪽 과볼륨보다 시선을 중·상단으로 분산하는 밸런스 권장";
  }
  if (midFaceBand === "긴 편") {
    return "중안부 비중이 평균보다 길어, 앞머리로 이마~눈썹 선을 가볍게 덮어 세로 시선을 끊어주는 방향 권장";
  }
  if (jawRatio >= 84 || faceShape === "각진형") {
    return "하관·턱선 폭이 뚜렷한 편으로, 옆머리를 밀착시키고 윗볼륨·가르마로 시선을 위로 올리는 균형이 적합";
  }
  if (lengthToWidth <= 1.24 || faceShape === "둥근형") {
    return "가로 폭이 느껴지는 비율이므로, 옆선 다운펌으로 폭을 줄이고 정수리·앞머리 세로감을 살리는 설계 권장";
  }
  if (lengthToWidth >= 1.48 || faceShape === "긴형") {
    return "세로 비율이 긴 편이므로, 윗볼륨을 과하게 세우기보다 옆선 볼륨과 자연스러운 앞머리 커버가 효과적";
  }
  return `${faceShape} 기반의 안정적인 비율로, 옆라인 정돈과 모발 조건에 맞는 앞머리 질감 설정이 핵심`;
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

    // Pose quality gate: |yaw| <= 12°, |pitch| <= 10°
    if (Math.abs(yawDeg) > MAX_YAW_DEG) {
      return {
        metrics: null,
        fallbackMessage: null,
        qualityGateFailed: true,
        qualityGateReason: `고개가 좌우로 돌아가 있어(${yawDeg}°) 정면 비율을 정확히 재기 어렵습니다. 렌즈와 눈높이를 맞추고 정면으로 다시 촬영해 주세요.`,
        debugLandmarks: null,
        ratioSum: null,
        failureReason: `Yaw 초과 (${yawDeg}° / 허용 ±${MAX_YAW_DEG}°)` ,
      };
    }

    if (Math.abs(pitchDeg) > MAX_PITCH_DEG) {
      return {
        metrics: null,
        fallbackMessage: null,
        qualityGateFailed: true,
        qualityGateReason: `고개가 들려 있거나 숙여져 있어(${pitchDeg}°) 삼등분 비율이 왜곡될 수 있습니다. 렌즈와 눈높이를 맞추고 다시 촬영해 주세요.`,
        debugLandmarks: null,
        ratioSum: null,
        failureReason: `Pitch 초과 (${pitchDeg}° / 허용 ±${MAX_PITCH_DEG}°)`,
      };
    }

    // Proximity distortion check (face bounding box height > 80% of image height)
    let minY = 1;
    let maxY = 0;
    for (const pt of landmarks) {
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
    const faceHeightRatio = Number((maxY - minY).toFixed(2));
    const distanceWarning = faceHeightRatio > MAX_FACE_HEIGHT_RATIO;

    // 2D Roll correction around inter-ocular midpoint so eye line is horizontal (0°)
    const leftEyePx = toPixelPoint(landmarks[33], w, h);
    const rightEyePx = toPixelPoint(landmarks[263], w, h);
    const eyeCenter: PixelPoint = {
      x: (leftEyePx.x + rightEyePx.x) / 2,
      y: (leftEyePx.y + rightEyePx.y) / 2,
    };
    const rollCorrectionRad = -(rollDeg * Math.PI) / 180;

    const pt = (idx: number) =>
      rotatePoint(
        toPixelPoint(landmarks[idx], w, h),
        eyeCenter,
        rollCorrectionRad
      );

    /**
     * Vertical thirds landmark definition (pixel space, roll-corrected):
     * - Upper face: 10 (upper forehead) ~ 168 (nasion). Since MediaPipe landmark 10
     *   sits slightly below the anatomical hairline, we apply a 1.12x compensation
     *   so upper-face ratio is not underestimated and lower-face is not inflated.
     * - Mid face: 168 (nasion / 비근점) ~ 94 (subnasale / 비중격 하단).
     * - Lower face: 94 (subnasale) ~ 152 (menton / 턱끝).
     */
    const foreheadTop = pt(10);
    const nasion = pt(168);
    const subnasale = pt(94);
    const chinBottom = pt(152);
    const foreheadLeft = pt(54);
    const foreheadRight = pt(284);
    const cheekLeft = pt(234);
    const cheekRight = pt(454);
    const jawLeft = pt(172);
    const jawRight = pt(397);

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

    const deltaUpper = Number((upperRatio - REF_UPPER_PCT).toFixed(1));
    const deltaMid = Number((midRatio - REF_MID_PCT).toFixed(1));
    const deltaLower = Number((lowerRatio - REF_LOWER_PCT).toFixed(1));
    const midFaceBand = getMidFaceBand(midRatio);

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

    let jawAngleEstimate: JawAngleEstimate = "보통";
    if (jawWidthRatio >= 84) {
      jawAngleEstimate = "각진 편";
    } else if (jawWidthRatio <= 74) {
      jawAngleEstimate = "둥근 편";
    }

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

    const headlineVerdict = buildHeadlineVerdict({
      faceShape: detectedFaceShape,
      midFaceBand,
      deltaMid,
      deltaLower,
      lengthToWidth: faceLengthToWidthRatio,
      jawRatio: jawWidthRatio,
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
        distanceWarning,
        headlineVerdict,
      },
      fallbackMessage: distanceWarning
        ? "카메라가 다소 가까워 광각 왜곡이 있을 수 있습니다. 팔을 쭉 펴고 찍으면 더 정확합니다."
        : null,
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
