import type {
  BoundingBox,
  FaceDetectorResult,
  FaceLandmarkerResult,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";
import type {
  RecognitionGuidance,
  RecognitionGuidanceCode,
} from "../types";

const DETECTION_CONFIDENCE_THRESHOLD = 0.9;
const STABLE_FRAME_THRESHOLD = 10;
const RECOGNITION_COOLDOWN_MS = 8000;
const MIN_FACE_AREA_RATIO = 0.08;
const SNAPSHOT_PADDING_RATIO = 0.2;
const SNAPSHOT_TARGET_WIDTH = 640;
const FACE_FORWARD_CENTER_THRESHOLD = 0.12;
const FACE_FORWARD_BALANCE_THRESHOLD = 0.18;
const FACE_FORWARD_LEVEL_THRESHOLD = 0.1;

const NOSE_TIP_INDEX = 1;
const LEFT_EYE_OUTER_INDEX = 33;
const RIGHT_EYE_OUTER_INDEX = 263;
const LEFT_MOUTH_INDEX = 61;
const RIGHT_MOUTH_INDEX = 291;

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

export type RecognitionReadiness = {
  candidate: StableFaceCandidate | null;
  guidance: RecognitionGuidance;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function distance2d(a: NormalizedLandmark, b: NormalizedLandmark) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function getGuidance(
  code: RecognitionGuidanceCode,
  message: string,
): RecognitionGuidance {
  return { code, message };
}

function isFacingForward(landmarks: NormalizedLandmark[]) {
  const nose = landmarks[NOSE_TIP_INDEX];
  const leftEye = landmarks[LEFT_EYE_OUTER_INDEX];
  const rightEye = landmarks[RIGHT_EYE_OUTER_INDEX];
  const leftMouth = landmarks[LEFT_MOUTH_INDEX];
  const rightMouth = landmarks[RIGHT_MOUTH_INDEX];

  if (!nose || !leftEye || !rightEye || !leftMouth || !rightMouth) {
    return false;
  }

  const eyeDistance = distance2d(leftEye, rightEye);
  const mouthWidth = distance2d(leftMouth, rightMouth);

  if (!eyeDistance || !mouthWidth) {
    return false;
  }

  const eyeCenterX = (leftEye.x + rightEye.x) / 2;
  const mouthCenterX = (leftMouth.x + rightMouth.x) / 2;
  const noseOffsetRatio = Math.abs(nose.x - eyeCenterX) / eyeDistance;
  const mouthOffsetRatio = Math.abs(mouthCenterX - eyeCenterX) / eyeDistance;
  const eyeLevelRatio = Math.abs(leftEye.y - rightEye.y) / eyeDistance;
  const eyeBalanceRatio =
    Math.abs(distance2d(nose, leftEye) - distance2d(nose, rightEye)) /
    eyeDistance;
  const mouthBalanceRatio =
    Math.abs(distance2d(nose, leftMouth) - distance2d(nose, rightMouth)) /
    mouthWidth;

  return (
    noseOffsetRatio <= FACE_FORWARD_CENTER_THRESHOLD &&
    mouthOffsetRatio <= FACE_FORWARD_CENTER_THRESHOLD &&
    eyeLevelRatio <= FACE_FORWARD_LEVEL_THRESHOLD &&
    eyeBalanceRatio <= FACE_FORWARD_BALANCE_THRESHOLD &&
    mouthBalanceRatio <= FACE_FORWARD_BALANCE_THRESHOLD
  );
}

export function getRecognitionCooldownMs() {
  return RECOGNITION_COOLDOWN_MS;
}

export function getStableFrameThreshold() {
  return STABLE_FRAME_THRESHOLD;
}

export function getRecognitionReadiness(
  detectorResult: FaceDetectorResult,
  landmarkerResult: FaceLandmarkerResult,
  video: HTMLVideoElement,
): RecognitionReadiness {
  if (detectorResult.detections.length === 0) {
    return {
      candidate: null,
      guidance: getGuidance(
        "no-face",
        "No face detected yet. Center your face in the frame.",
      ),
    };
  }

  if (
    detectorResult.detections.length > 1 ||
    landmarkerResult.faceLandmarks.length > 1
  ) {
    return {
      candidate: null,
      guidance: getGuidance(
        "multiple-faces",
        "Only one face can be checked at a time.",
      ),
    };
  }

  const detection = detectorResult.detections[0];
  const boundingBox = detection?.boundingBox;
  const landmarks = landmarkerResult.faceLandmarks[0] ?? [];
  const landmarkCount = landmarks.length;
  const detectionConfidence = detection?.categories[0]?.score ?? 0;

  if (landmarkerResult.faceLandmarks.length !== 1 || !boundingBox) {
    return {
      candidate: null,
      guidance: getGuidance(
        "low-confidence",
        "Keep your full face visible so the landmarks can lock on.",
      ),
    };
  }

  const frameArea = video.videoWidth * video.videoHeight;

  if (!frameArea) {
    return {
      candidate: null,
      guidance: getGuidance(
        "no-face",
        "Waiting for the camera frame to become ready.",
      ),
    };
  }

  const areaRatio = (boundingBox.width * boundingBox.height) / frameArea;

  if (detectionConfidence < DETECTION_CONFIDENCE_THRESHOLD) {
    return {
      candidate: null,
      guidance: getGuidance(
        "low-confidence",
        "Detection confidence is low. Improve lighting and keep still.",
      ),
    };
  }

  if (landmarkCount < 100) {
    return {
      candidate: null,
      guidance: getGuidance(
        "low-confidence",
        "Landmarks are incomplete. Keep your face fully visible.",
      ),
    };
  }

  if (areaRatio < MIN_FACE_AREA_RATIO) {
    return {
      candidate: null,
      guidance: getGuidance(
        "too-far",
        "Move closer. Your face is still too far from the camera.",
      ),
    };
  }

  // Forward-facing is estimated from landmark symmetry around the nose and
  // from the left/right eye line staying nearly level.
  if (!isFacingForward(landmarks)) {
    return {
      candidate: null,
      guidance: getGuidance(
        "face-forward",
        "Face forwards so both eyes and cheeks are evenly visible.",
      ),
    };
  }

  return {
    candidate: {
      boundingBox,
      detectionConfidence,
      landmarkCount,
      areaRatio,
    },
    guidance: getGuidance(
      "ready",
      "Face is centered and forward. Hold still for the snapshot.",
    ),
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
