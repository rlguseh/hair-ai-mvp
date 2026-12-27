const MAX_WIDTH = 1024;
const JPEG_QUALITY = 0.85;

function drawScaledToJpegDataUri(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number
): string {
  if (!sourceWidth || !sourceHeight) {
    throw new Error("유효하지 않은 이미지 크기입니다.");
  }

  const scale = sourceWidth > MAX_WIDTH ? MAX_WIDTH / sourceWidth : 1;
  const targetWidth = Math.round(sourceWidth * scale);
  const targetHeight = Math.round(sourceHeight * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("이미지 처리를 위한 캔버스를 초기화할 수 없습니다.");
  }

  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

  const dataUri = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  if (!dataUri.startsWith("data:image/jpeg;base64,")) {
    throw new Error("JPEG 변환에 실패했습니다. 다른 사진으로 시도해 주세요.");
  }

  return dataUri;
}

/**
 * Fallback loader for older mobile Safari / browsers where createImageBitmap fails.
 */
function loadImageViaFileReader(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error("파일을 읽는 중 오류가 발생했습니다."));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("유효하지 않은 이미지 데이터입니다."));
        return;
      }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () =>
        reject(
          new Error(
            "이미지를 읽을 수 없는 형식입니다. JPG, PNG, WebP 등의 사진 파일로 다시 시도해 주세요."
          )
        );
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Captures a video frame (un-mirrored true front orientation) to JPEG
 * (max width 1024px, quality 0.85) and returns a Base64 data URI.
 */
export function compressVideoFrameToBase64(video: HTMLVideoElement): string {
  return drawScaledToJpegDataUri(
    video,
    video.videoWidth,
    video.videoHeight
  );
}

/**
 * Compresses an image file to JPEG (max width 1024px, quality 0.85)
 * and returns a Base64 data URI.
 * Uses `imageOrientation: "from-image"` with automatic FileReader + Image fallback
 * for mobile Safari / older browser compatibility.
 */
export async function compressImageToBase64(file: File): Promise<string> {
  if (!file.type.startsWith("image/") && !file.name) {
    throw new Error(
      "읽을 수 없는 파일 형식입니다. JPG, PNG, WebP 등 이미지 파일을 선택해 주세요."
    );
  }

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      try {
        return drawScaledToJpegDataUri(bitmap, bitmap.width, bitmap.height);
      } finally {
        bitmap.close();
      }
    } catch {
      // Fall through to FileReader + Image fallback
    }
  }

  try {
    const img = await loadImageViaFileReader(file);
    return drawScaledToJpegDataUri(
      img,
      img.naturalWidth || img.width,
      img.naturalHeight || img.height
    );
  } catch {
    throw new Error(
      "이미지를 읽을 수 없는 형식입니다. JPG, PNG, WebP 등의 사진 파일로 다시 시도해 주세요."
    );
  }
}
