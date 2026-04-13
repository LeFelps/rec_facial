import type { Metrics } from "../types";

export const DETECTOR_MODEL_PATH = "/mediapipe/models/blaze_face_short_range.tflite";
export const LANDMARKER_MODEL_PATH = "/mediapipe/models/face_landmarker.task";
export const WASM_PATH = "/mediapipe/wasm";

export const INITIAL_METRICS: Metrics = {
  facesDetected: 0,
  landmarkFaces: 0,
  primaryScore: null,
  primaryLandmarkCount: 0,
};
