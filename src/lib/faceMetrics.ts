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

function toNormalized(p: LandmarkPoint): NormalizedPoint {
  return {
    x: Number(p.x.toFixed(4)),
    y: Number(p.y.toFixed(4)),
  };
}

function distPx(
  a: LandmarkPoint,
  b: LandmarkPoint,
  imageWidth: number,
  imageHeight: number
): number {
  const aPx = toPixelPoint(a, imageWidth, imageHeight);
  const bPx = toPixelPoint(b, imageWidth, imageHeight);
  return Math.hypot(aPx.x - bPx.x, aPx.y - bPx.y);
}

function getMidFaceBand(midRatio: number): MidFaceBand {
  // Korean male average reference: upper 30.6% / mid 33.7% / lower 35.7%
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
  w: number
): number {
  const top = landmarks[168];
  const bottom = landmarks[152];
  if (!top || !bottom) return 90;

  const midX = ((top.x + bottom.x) / 2) * w;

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
    const l = landmarks[leftIdx];
    const r = landmarks[rightIdx];
    if (!l || !r) continue;
    const dL = Math.abs(l.x * w - midX);
    const dR = Math.abs(r.x * w - midX);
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
          "정면 얼굴이 정확히 감지되지 않아 기본 모드로 진행합니다",
        debugLandmarks: null,
        ratioSum: null,
        failureReason: "얼굴 미감지 (랜드마크 부족)",
      };
    }

    const foreheadTop = landmarks[10];
    const nasion = landmarks[168]; // 비근점
    const subnasale = landmarks[94]; // 비중격 하단
    const chinBottom = landmarks[152];
    const foreheadLeft = landmarks[54];
    const foreheadRight = landmarks[284];
    const cheekLeft = landmarks[234];
    const cheekRight = landmarks[454];
    const jawLeft = landmarks[172];
    const jawRight = landmarks[397];

    // Pixel-space vertical thirds using 168 (nasion) ~ 94 (subnasale) for mid-face
    const rawUpper = distPx(foreheadTop, nasion, w, h) * 1.12;
    const rawMid = distPx(nasion, subnasale, w, h);
    const rawLower = distPx(subnasale, chinBottom, w, h);
    const totalVertical = rawUpper + rawMid + rawLower;

    if (totalVertical <= 1) {
      return {
        metrics: null,
        fallbackMessage:
          "정면 얼굴이 정확히 감지되지 않아 기본 모드로 진행합니다",
        debugLandmarks: null,
        ratioSum: null,
        failureReason: "유효하지 않은 세로 길이",
      };
    }

    const upperRatio = Math.round((rawUpper / totalVertical) * 100);
    const midRatio = Math.round((rawMid / totalVertical) * 100);
    const lowerRatio = 100 - upperRatio - midRatio;
    const ratioSum = upperRatio + midRatio + lowerRatio;
    const midFaceBand = getMidFaceBand(midRatio);

    const foreheadW = distPx(foreheadLeft, foreheadRight, w, h);
    const cheekW = distPx(cheekLeft, cheekRight, w, h);
    const jawW = distPx(jawLeft, jawRight, w, h);

    if (cheekW <= 1) {
      return {
        metrics: null,
        fallbackMessage:
          "정면 얼굴이 정확히 감지되지 않아 기본 모드로 진행합니다",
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

    const symmetryScore = computeSymmetryScore(landmarks, w);
    const detectedFaceShape = estimateFaceShape(
      faceLengthToWidthRatio,
      foreheadWidthRatio,
      jawWidthRatio,
      jawAngleEstimate
    );

    const debugLandmarks: DebugLandmarks | null =
      process.env.NODE_ENV === "development"
        ? {
            foreheadTop: toNormalized(foreheadTop),
            browCenter: toNormalized(nasion),
            noseBase: toNormalized(subnasale),
            chinBottom: toNormalized(chinBottom),
            foreheadLeft: toNormalized(foreheadLeft),
            foreheadRight: toNormalized(foreheadRight),
            cheekLeft: toNormalized(cheekLeft),
            cheekRight: toNormalized(cheekRight),
            jawLeft: toNormalized(jawLeft),
            jawRight: toNormalized(jawRight),
          }
        : null;

    return {
      metrics: {
        upperRatio,
        midRatio,
        lowerRatio,
        midFaceBand,
        foreheadWidthRatio,
        cheekWidthRatio,
        jawWidthRatio,
        faceLengthToWidthRatio,
        jawAngleEstimate,
        symmetryScore,
        detectedFaceShape,
      },
      fallbackMessage: null,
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
      debugLandmarks: null,
      ratioSum: null,
      failureReason: "모델 로드 또는 추론 실패",
    };
  } finally {
    console.error = originalConsoleError;
  }
}
