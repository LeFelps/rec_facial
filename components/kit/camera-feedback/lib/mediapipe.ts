import type {
  FaceDetector,
  FaceLandmarker,
} from "@mediapipe/tasks-vision";
import type { FaceConnection } from "../types";
import {
  DETECTOR_MODEL_PATH,
  LANDMARKER_MODEL_PATH,
  WASM_PATH,
} from "./constants";

export type VisionPipeline = {
  detector: FaceDetector;
  landmarker: FaceLandmarker;
  connectionGroups: FaceConnection[][];
};

export async function createVisionPipeline(): Promise<VisionPipeline> {
  const vision = await import("@mediapipe/tasks-vision");
  const fileset = await vision.FilesetResolver.forVisionTasks(WASM_PATH);

  const [detector, landmarker] = await Promise.all([
    vision.FaceDetector.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: DETECTOR_MODEL_PATH },
      runningMode: "VIDEO",
      minDetectionConfidence: 0.7,
      minSuppressionThreshold: 0.3,
    }),
    vision.FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: LANDMARKER_MODEL_PATH },
      runningMode: "VIDEO",
      numFaces: 1,
      minFaceDetectionConfidence: 0.7,
      minFacePresenceConfidence: 0.7,
      minTrackingConfidence: 0.7,
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: false,
    }),
  ]);

  return {
    detector,
    landmarker,
    connectionGroups: [
      vision.FaceLandmarker.FACE_LANDMARKS_TESSELATION,
      vision.FaceLandmarker.FACE_LANDMARKS_FACE_OVAL,
      vision.FaceLandmarker.FACE_LANDMARKS_LEFT_EYE,
      vision.FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE,
      vision.FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW,
      vision.FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW,
      vision.FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS,
      vision.FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS,
      vision.FaceLandmarker.FACE_LANDMARKS_LIPS,
    ],
  };
}

export function stopVisionPipeline(
  detector: FaceDetector | null,
  landmarker: FaceLandmarker | null,
) {
  detector?.close();
  landmarker?.close();
}
