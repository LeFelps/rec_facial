import type {
  BoundingBox,
  FaceDetectorResult,
  FaceLandmarkerResult,
} from "@mediapipe/tasks-vision";

const DETECTION_CONFIDENCE_THRESHOLD = 0.9;
const STABLE_FRAME_THRESHOLD = 10;
const RECOGNITION_COOLDOWN_MS = 8000;
const MIN_FACE_AREA_RATIO = 0.08;
const SNAPSHOT_PADDING_RATIO = 0.2;
const SNAPSHOT_TARGET_WIDTH = 640;

export type RecognitionApiMatch = {
  similarity: number | null;
  faceId: string | null;
  externalImageId: string | null;
  confidence: number | null;
};

export type RecognitionApiResponse = {
  known: boolean;
  collectionId: string;
  faceMatchThreshold: number;
  searchedFaceConfidence: number | null;
  match: RecognitionApiMatch | null;
};

export type StableFaceCandidate = {
  boundingBox: BoundingBox;
  detectionConfidence: number;
  landmarkCount: number;
  areaRatio: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function getRecognitionCooldownMs() {
  return RECOGNITION_COOLDOWN_MS;
}

export function getStableFrameThreshold() {
  return STABLE_FRAME_THRESHOLD;
}

export function getStableFaceCandidate(
  detectorResult: FaceDetectorResult,
  landmarkerResult: FaceLandmarkerResult,
  video: HTMLVideoElement,
): StableFaceCandidate | null {
  const detection = detectorResult.detections[0];
  const boundingBox = detection?.boundingBox;
  const landmarkCount = landmarkerResult.faceLandmarks[0]?.length ?? 0;
  const detectionConfidence = detection?.categories[0]?.score ?? 0;

  if (
    detectorResult.detections.length !== 1 ||
    landmarkerResult.faceLandmarks.length !== 1 ||
    !boundingBox
  ) {
    return null;
  }

  const frameArea = video.videoWidth * video.videoHeight;

  if (!frameArea) {
    return null;
  }

  const areaRatio = (boundingBox.width * boundingBox.height) / frameArea;

  if (
    detectionConfidence < DETECTION_CONFIDENCE_THRESHOLD ||
    landmarkCount < 100 ||
    areaRatio < MIN_FACE_AREA_RATIO
  ) {
    return null;
  }

  return {
    boundingBox,
    detectionConfidence,
    landmarkCount,
    areaRatio,
  };
}

export function captureFaceSnapshot(
  video: HTMLVideoElement,
  boundingBox: BoundingBox,
) {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;

  if (!sourceWidth || !sourceHeight) {
    throw new Error("Video dimensions are not ready.");
  }

  const paddedWidth = boundingBox.width * (1 + SNAPSHOT_PADDING_RATIO * 2);
  const paddedHeight = boundingBox.height * (1 + SNAPSHOT_PADDING_RATIO * 2);
  const sourceX = clamp(
    boundingBox.originX - boundingBox.width * SNAPSHOT_PADDING_RATIO,
    0,
    sourceWidth,
  );
  const sourceY = clamp(
    boundingBox.originY - boundingBox.height * SNAPSHOT_PADDING_RATIO,
    0,
    sourceHeight,
  );
  const cropWidth = clamp(paddedWidth, 1, sourceWidth - sourceX);
  const cropHeight = clamp(paddedHeight, 1, sourceHeight - sourceY);
  const targetWidth = Math.min(SNAPSHOT_TARGET_WIDTH, Math.round(cropWidth));
  const targetHeight = Math.max(
    1,
    Math.round((cropHeight / cropWidth) * targetWidth),
  );

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not create a snapshot canvas.");
  }

  context.drawImage(
    video,
    sourceX,
    sourceY,
    cropWidth,
    cropHeight,
    0,
    0,
    targetWidth,
    targetHeight,
  );

  return canvas.toDataURL("image/jpeg", 0.92);
}

export async function searchKnownFace(imageDataUrl: string) {
  const response = await fetch("/api/rekognition/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
    body: JSON.stringify({ imageDataUrl }),
  });

  const payload = (await response.json().catch(() => null)) as
    | RecognitionApiResponse
    | { error?: string; code?: string }
    | null;

  if (!response.ok) {
    const error = new Error(
      payload && "error" in payload && payload.error
        ? payload.error
        : "Rekognition request failed.",
    );

    (error as Error & { code?: string }).code =
      payload && "code" in payload ? payload.code : undefined;

    throw error;
  }

  return payload as RecognitionApiResponse;
}
