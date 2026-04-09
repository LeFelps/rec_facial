import type {
  CameraState,
  Metrics,
  VisionState,
} from "./types";

type StatusOptions = {
  cameraState: CameraState;
  visionState: VisionState;
  metrics: Metrics;
  cameraErrorMessage: string | null;
  visionErrorMessage: string | null;
};

export function getStatusMessage({
  cameraState,
  visionState,
  metrics,
  cameraErrorMessage,
  visionErrorMessage,
}: StatusOptions) {
  if (cameraState === "unsupported") {
    return "This browser does not support live camera access.";
  }

  if (cameraState === "error") {
    return `Camera access failed. ${cameraErrorMessage ?? ""}`.trim();
  }

  if (cameraState === "requesting") {
    return "Requesting camera access...";
  }

  if (visionState === "loading") {
    return "Camera is live. Loading MediaPipe face models...";
  }

  if (visionState === "error") {
    return `MediaPipe failed to load. ${visionErrorMessage ?? ""}`.trim();
  }

  if (metrics.facesDetected > 0) {
    return `Detected ${metrics.facesDetected} face${metrics.facesDetected > 1 ? "s" : ""} with ${metrics.primaryLandmarkCount} landmarks on the primary face.`;
  }

  return "Camera is live. No face detected yet.";
}

export function getBadgeLabel(
  cameraState: CameraState,
  visionState: VisionState,
  metrics: Metrics,
) {
  if (cameraState === "live" && visionState === "ready") {
    return metrics.facesDetected > 0 ? "Tracking" : "Scanning";
  }

  return "Loading";
}

export function isPipelineReady(
  cameraState: CameraState,
  visionState: VisionState,
) {
  return cameraState === "live" && visionState === "ready";
}
