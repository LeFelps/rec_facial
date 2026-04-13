import type {
  FaceDetectorResult,
  FaceLandmarkerResult,
} from "@mediapipe/tasks-vision";
import type { Metrics, RecognitionMatch } from "../types";
import type { RecognitionApiResponse } from "./recognition";

export function getMetrics(
  detectorResult: FaceDetectorResult,
  landmarkerResult: FaceLandmarkerResult,
): Metrics {
  return {
    facesDetected: detectorResult.detections.length,
    landmarkFaces: landmarkerResult.faceLandmarks.length,
    primaryScore: detectorResult.detections[0]?.categories[0]?.score ?? null,
    primaryLandmarkCount: landmarkerResult.faceLandmarks[0]?.length ?? 0,
  };
}

export function getRecognitionMatch(
  payload: RecognitionApiResponse,
): RecognitionMatch | null {
  if (!payload.match) {
    return null;
  }

  return {
    similarity: payload.match.similarity,
    faceId: payload.match.faceId,
    externalImageId: payload.match.externalImageId,
    confidence: payload.match.confidence,
    collectionId: payload.collectionId,
    searchedFaceConfidence: payload.searchedFaceConfidence,
  };
}

export function isRecognitionConfigError(errorCode: string) {
  return (
    errorCode === "missing_configuration" ||
    errorCode === "ResourceNotFoundException" ||
    errorCode === "AccessDeniedException"
  );
}
