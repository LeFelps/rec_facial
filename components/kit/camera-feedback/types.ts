import type { RefObject } from "react";

export type CameraState = "requesting" | "live" | "unsupported" | "error";
export type VisionState = "loading" | "ready" | "error";
export type RecognitionState =
  | "idle"
  | "waiting"
  | "capturing"
  | "searching"
  | "matched"
  | "unknown"
  | "config"
  | "error";

export type RecognitionGuidanceCode =
  | "no-face"
  | "multiple-faces"
  | "low-confidence"
  | "too-far"
  | "face-forward"
  | "hold-still"
  | "cooldown"
  | "ready";

export type RecognitionGuidance = {
  code: RecognitionGuidanceCode;
  message: string;
};

export type Metrics = {
  facesDetected: number;
  landmarkFaces: number;
  primaryScore: number | null;
  primaryLandmarkCount: number;
};

export type RecognitionMatch = {
  similarity: number | null;
  faceId: string | null;
  externalImageId: string | null;
  confidence: number | null;
  collectionId: string | null;
  searchedFaceConfidence: number | null;
};

export type CameraFeedbackResult = {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  cameraState: CameraState;
  visionState: VisionState;
  recognitionState: RecognitionState;
  recognitionGuidance: RecognitionGuidance;
  cameraErrorMessage: string | null;
  visionErrorMessage: string | null;
  recognitionErrorMessage: string | null;
  recognitionMatch: RecognitionMatch | null;
  metrics: Metrics;
  retry: () => void;
};

export type CameraFeedbackProps = {
  onFaceReadyForRecognition?: (imageDataUrl: string) => void;
};

export type FaceConnection = {
  start: number;
  end: number;
};
