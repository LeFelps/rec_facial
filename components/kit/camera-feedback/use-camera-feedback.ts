"use client";

import { useEffect, useRef, useState } from "react";
import type {
  FaceDetector as MediaPipeFaceDetector,
  FaceDetectorResult,
  FaceLandmarker as MediaPipeFaceLandmarker,
  FaceLandmarkerResult,
} from "@mediapipe/tasks-vision";
import { clearOverlay, drawResults } from "./drawing";
import type {
  CameraState,
  FaceConnection,
  Metrics,
  VisionState,
} from "./types";

const DETECTOR_MODEL_PATH = "/mediapipe/models/blaze_face_short_range.tflite";
const LANDMARKER_MODEL_PATH = "/mediapipe/models/face_landmarker.task";
const WASM_PATH = "/mediapipe/wasm";

const INITIAL_METRICS: Metrics = {
  facesDetected: 0,
  landmarkFaces: 0,
  primaryScore: null,
  primaryLandmarkCount: 0,
};

function getMetrics(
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

export default function useCameraFeedback() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<MediaPipeFaceDetector | null>(null);
  const landmarkerRef = useRef<MediaPipeFaceLandmarker | null>(null);
  const frameRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const lastMetricsUpdateRef = useRef(0);
  const connectionGroupsRef = useRef<FaceConnection[][]>([]);

  const [attempt, setAttempt] = useState(0);
  const [cameraState, setCameraState] = useState<CameraState>("requesting");
  const [visionState, setVisionState] = useState<VisionState>("loading");
  const [cameraErrorMessage, setCameraErrorMessage] = useState<string | null>(
    null,
  );
  const [visionErrorMessage, setVisionErrorMessage] = useState<string | null>(
    null,
  );
  const [metrics, setMetrics] = useState<Metrics>(INITIAL_METRICS);

  useEffect(() => {
    // TODO -> review this
    let isActive = true;

    const stopLoop = () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };

    const stopCamera = () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };

    const stopVision = () => {
      detectorRef.current?.close();
      landmarkerRef.current?.close();
      detectorRef.current = null;
      landmarkerRef.current = null;
      connectionGroupsRef.current = [];
    };

    const stopEverything = () => {
      stopLoop();
      stopVision();
      stopCamera();
      clearOverlay(canvasRef.current);
    };

    const updateMetrics = (
      detectorResult: FaceDetectorResult,
      landmarkerResult: FaceLandmarkerResult,
      timestamp: number,
    ) => {
      if (timestamp - lastMetricsUpdateRef.current < 180) {
        return;
      }

      lastMetricsUpdateRef.current = timestamp;
      setMetrics(getMetrics(detectorResult, landmarkerResult));
    };

    const processFrame = () => {
      if (!isActive) {
        return;
      }

      const video = videoRef.current;
      const detector = detectorRef.current;
      const landmarker = landmarkerRef.current;

      if (!video || !detector || !landmarker || video.readyState < 2) {
        frameRef.current = requestAnimationFrame(processFrame);
        return;
      }

      if (video.currentTime === lastVideoTimeRef.current) {
        frameRef.current = requestAnimationFrame(processFrame);
        return;
      }

      lastVideoTimeRef.current = video.currentTime;

      try {
        const timestamp = performance.now();
        const detectorResult = detector.detectForVideo(video, timestamp);
        const landmarkerResult = landmarker.detectForVideo(video, timestamp);

        drawResults({
          video,
          canvas: canvasRef.current,
          detectorResult,
          landmarkerResult,
          connectionGroups: connectionGroupsRef.current,
        });
        updateMetrics(detectorResult, landmarkerResult, timestamp);
      } catch (error) {
        stopLoop();
        clearOverlay(canvasRef.current);
        setVisionState("error");
        setVisionErrorMessage(
          error instanceof Error ? error.message : "Unknown MediaPipe error",
        );
        return;
      }

      frameRef.current = requestAnimationFrame(processFrame);
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState("unsupported");
        setCameraErrorMessage(null);
        return false;
      }

      setCameraState("requesting");
      setCameraErrorMessage(null);
      stopCamera();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });

        if (!isActive) {
          stream.getTracks().forEach((track) => track.stop());
          return false;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }

        setCameraState("live");
        return true;
      } catch (error) {
        stopCamera();
        setCameraState("error");
        setCameraErrorMessage(
          error instanceof Error ? error.message : "Unknown camera error",
        );
        return false;
      }
    };

    const loadVision = async () => {
      setVisionState("loading");
      setVisionErrorMessage(null);
      stopVision();

      try {
        const vision = await import("@mediapipe/tasks-vision");
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_PATH);

        const [detector, landmarker] = await Promise.all([
          vision.FaceDetector.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: DETECTOR_MODEL_PATH },
            runningMode: "VIDEO",
            // minDetectionConfidence: 0.5,
            // minSuppressionThreshold: 0.3,
          }),
          vision.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: LANDMARKER_MODEL_PATH },
            runningMode: "VIDEO",
            // numFaces: 1,
            // minFaceDetectionConfidence: 0.5,
            // minFacePresenceConfidence: 0.5,
            // minTrackingConfidence: 0.5,
            outputFaceBlendshapes: false,
            outputFacialTransformationMatrixes: false,
          }),
        ]);

        if (!isActive) {
          detector.close();
          landmarker.close();
          return false;
        }

        detectorRef.current = detector;
        landmarkerRef.current = landmarker;
        connectionGroupsRef.current = [
          vision.FaceLandmarker.FACE_LANDMARKS_TESSELATION,
          vision.FaceLandmarker.FACE_LANDMARKS_FACE_OVAL,
          vision.FaceLandmarker.FACE_LANDMARKS_LEFT_EYE,
          vision.FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE,
          vision.FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW,
          vision.FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW,
          vision.FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS,
          vision.FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS,
          vision.FaceLandmarker.FACE_LANDMARKS_LIPS,
        ];

        setVisionState("ready");
        return true;
      } catch (error) {
        stopVision();
        clearOverlay(canvasRef.current);
        setVisionState("error");
        setVisionErrorMessage(
          error instanceof Error ? error.message : "Unknown MediaPipe error",
        );
        return false;
      }
    };

    const boot = async () => {
      stopLoop();
      clearOverlay(canvasRef.current);
      setMetrics(INITIAL_METRICS);
      lastVideoTimeRef.current = -1;
      lastMetricsUpdateRef.current = 0;

      const [cameraReady, visionReady] = await Promise.all([
        startCamera(),
        loadVision(),
      ]);

      if (isActive && cameraReady && visionReady) {
        frameRef.current = requestAnimationFrame(processFrame);
      }
    };

    boot();

    return () => {
      isActive = false;
      stopEverything();
    };
  }, [attempt]);

  return {
    videoRef,
    canvasRef,
    cameraState,
    visionState,
    cameraErrorMessage,
    visionErrorMessage,
    metrics,
    retry: () => setAttempt((value) => value + 1),
  };
}
