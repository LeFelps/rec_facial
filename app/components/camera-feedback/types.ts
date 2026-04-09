export type CameraState = "requesting" | "live" | "unsupported" | "error";
export type VisionState = "loading" | "ready" | "error";

export type Metrics = {
  facesDetected: number;
  landmarkFaces: number;
  primaryScore: number | null;
  primaryLandmarkCount: number;
};

export type FaceConnection = {
  start: number;
  end: number;
};
