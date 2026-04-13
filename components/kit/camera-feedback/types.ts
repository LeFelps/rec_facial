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

export type FaceConnection = {
  start: number;
  end: number;
};
