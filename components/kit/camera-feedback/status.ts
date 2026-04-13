import type {
  CameraState,
  Metrics,
  RecognitionMatch,
  RecognitionState,
  VisionState,
} from "./types";

type StatusOptions = {
  cameraState: CameraState;
  visionState: VisionState;
  recognitionState: RecognitionState;
  metrics: Metrics;
  cameraErrorMessage: string | null;
  visionErrorMessage: string | null;
  recognitionErrorMessage: string | null;
  recognitionMatch: RecognitionMatch | null;
};

export function getStatusMessage({
  cameraState,
  visionState,
  recognitionState,
  metrics,
  cameraErrorMessage,
  visionErrorMessage,
  recognitionErrorMessage,
  recognitionMatch,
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

  if (recognitionState === "capturing") {
    return "Face is stable. Capturing a snapshot for recognition...";
  }

  if (recognitionState === "searching") {
    return "Snapshot sent. Searching the Rekognition collection...";
  }

  if (recognitionState === "matched" && recognitionMatch) {
    const identifier =
      recognitionMatch.externalImageId ??
      recognitionMatch.faceId ??
      "a known record";
    const similarity =
      recognitionMatch.similarity === null
        ? null
        : `${Math.round(recognitionMatch.similarity)}%`;

    return similarity
      ? `Known face matched to ${identifier} at ${similarity} similarity.`
      : `Known face matched to ${identifier}.`;
  }

  if (recognitionState === "unknown") {
    return "No known face matched the captured snapshot.";
  }

  if (recognitionState === "config") {
    return `Rekognition is not configured correctly. ${recognitionErrorMessage ?? ""}`.trim();
  }

  if (recognitionState === "error") {
    return `Rekognition search failed. ${recognitionErrorMessage ?? ""}`.trim();
  }

  if (recognitionState === "waiting" && metrics.facesDetected > 0) {
    return "Face detected. Hold still while the app waits for a high-confidence snapshot.";
  }

  if (metrics.facesDetected > 0) {
    return `Detected ${metrics.facesDetected} face${metrics.facesDetected > 1 ? "s" : ""} with ${metrics.primaryLandmarkCount} landmarks on the primary face.`;
  }

  return "Camera is live. No face detected yet.";
}

export function getBadgeLabel(
  cameraState: CameraState,
  visionState: VisionState,
  recognitionState: RecognitionState,
  metrics: Metrics,
) {
  if (recognitionState === "matched") {
    return "Matched";
  }

  if (recognitionState === "unknown") {
    return "Unknown";
  }

  if (
    recognitionState === "capturing" ||
    recognitionState === "searching" ||
    recognitionState === "waiting"
  ) {
    return "Searching";
  }

  if (recognitionState === "config" || recognitionState === "error") {
    return "Issue";
  }

  if (cameraState === "live" && visionState === "ready") {
    return metrics.facesDetected > 0 ? "Tracking" : "Scanning";
  }

  return "Loading";
}

export function isPipelineReady(
  cameraState: CameraState,
  visionState: VisionState,
  recognitionState: RecognitionState,
) {
  return (
    cameraState === "live" &&
    visionState === "ready" &&
    recognitionState !== "config" &&
    recognitionState !== "error"
  );
}
