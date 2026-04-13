"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { RefObject } from "react";
import type {
  FaceDetector as MediaPipeFaceDetector,
  FaceDetectorResult,
  FaceLandmarker as MediaPipeFaceLandmarker,
  FaceLandmarkerResult,
} from "@mediapipe/tasks-vision";
import type {
  CameraState,
  CameraFeedbackResult,
  FaceConnection,
  Metrics,
  CameraFeedbackProps,
  RecognitionGuidance,
  RecognitionMatch,
  RecognitionState,
  VisionState,
} from "../types";
import { clearOverlay, drawResults } from "../lib/drawing";
import {
  startCameraStream,
  stopAnimationLoop,
  stopCameraStream,
} from "../lib/camera";
import { INITIAL_METRICS } from "../lib/constants";
import { createVisionPipeline, stopVisionPipeline } from "../lib/mediapipe";
import {
  captureFaceSnapshot,
  getRecognitionCooldownMs,
  getRecognitionReadiness,
  getStableFrameThreshold,
  searchKnownFace,
} from "../lib/recognition";
import {
  getMetrics,
  getRecognitionMatch,
  isRecognitionConfigError,
} from "../lib/state";

type RuntimeRefs = {
  streamRef: RefObject<MediaStream | null>;
  detectorRef: RefObject<MediaPipeFaceDetector | null>;
  landmarkerRef: RefObject<MediaPipeFaceLandmarker | null>;
  frameRef: RefObject<number | null>;
  lastVideoTimeRef: RefObject<number>;
  lastMetricsUpdateRef: RefObject<number>;
  lastRecognitionAtRef: RefObject<number>;
  stableFramesRef: RefObject<number>;
  recognitionStateRef: RefObject<RecognitionState>;
  connectionGroupsRef: RefObject<FaceConnection[][]>;
};

function stopRuntime(
  video: HTMLVideoElement | null,
  canvas: HTMLCanvasElement | null,
  refs: RuntimeRefs,
) {
  // Tear down every long-lived browser resource owned by the hook so retries
  // and unmounts always restart from a clean state.
  stopAnimationLoop(refs.frameRef.current);
  refs.frameRef.current = null;
  stopVisionPipeline(refs.detectorRef.current, refs.landmarkerRef.current);
  refs.detectorRef.current = null;
  refs.landmarkerRef.current = null;
  refs.connectionGroupsRef.current = [];
  stopCameraStream(video, refs.streamRef.current);
  refs.streamRef.current = null;
  clearOverlay(canvas);
}

export default function useCameraFeedback({
  onFaceReadyForRecognition,
}: CameraFeedbackProps = {}): CameraFeedbackResult {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<MediaPipeFaceDetector | null>(null);
  const landmarkerRef = useRef<MediaPipeFaceLandmarker | null>(null);
  const frameRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const lastMetricsUpdateRef = useRef(0);
  const lastRecognitionAtRef = useRef(0);
  const stableFramesRef = useRef(0);
  const recognitionStateRef = useRef<RecognitionState>("idle");
  const connectionGroupsRef = useRef<FaceConnection[][]>([]);

  const [attempt, setAttempt] = useState(0);
  const [cameraState, setCameraState] = useState<CameraState>("requesting");
  const [visionState, setVisionState] = useState<VisionState>("loading");
  const [recognitionState, setRecognitionState] =
    useState<RecognitionState>("idle");
  const [recognitionGuidance, setRecognitionGuidance] =
    useState<RecognitionGuidance>({
      code: "no-face",
      message: "No face detected yet. Center your face in the frame.",
    });
  const [cameraErrorMessage, setCameraErrorMessage] = useState<string | null>(
    null,
  );
  const [visionErrorMessage, setVisionErrorMessage] = useState<string | null>(
    null,
  );
  const [recognitionErrorMessage, setRecognitionErrorMessage] = useState<
    string | null
  >(null);
  const [recognitionMatch, setRecognitionMatch] =
    useState<RecognitionMatch | null>(null);
  const [metrics, setMetrics] = useState<Metrics>(INITIAL_METRICS);
  const recognitionGuidanceRef = useRef<RecognitionGuidance>({
    code: "no-face",
    message: "No face detected yet. Center your face in the frame.",
  });
  const emitFaceReadyForRecognition = useEffectEvent((imageDataUrl: string) => {
    onFaceReadyForRecognition?.(imageDataUrl);
  });

  useEffect(() => {
    let isActive = true;
    const videoElement = videoRef.current;
    const canvasElement = canvasRef.current;

    // Group mutable runtime refs so boot/cleanup helpers can reset the whole
    // pipeline without threading each ref through every call site.
    const refs: RuntimeRefs = {
      streamRef,
      detectorRef,
      landmarkerRef,
      frameRef,
      lastVideoTimeRef,
      lastMetricsUpdateRef,
      lastRecognitionAtRef,
      stableFramesRef,
      recognitionStateRef,
      connectionGroupsRef,
    };

    const updateRecognitionState = (nextState: RecognitionState) => {
      recognitionStateRef.current = nextState;
      setRecognitionState(nextState);
    };

    const setRecognitionStateIfChanged = (nextState: RecognitionState) => {
      if (recognitionStateRef.current === nextState) {
        return;
      }

      updateRecognitionState(nextState);
    };

    const updateRecognitionGuidance = (nextGuidance: RecognitionGuidance) => {
      const previousGuidance = recognitionGuidanceRef.current;

      if (
        previousGuidance.code === nextGuidance.code &&
        previousGuidance.message === nextGuidance.message
      ) {
        return;
      }

      recognitionGuidanceRef.current = nextGuidance;
      setRecognitionGuidance(nextGuidance);
    };

    const resetRecognition = () => {
      stableFramesRef.current = 0;
      lastRecognitionAtRef.current = 0;
      setRecognitionMatch(null);
      setRecognitionErrorMessage(null);
      updateRecognitionGuidance({
        code: "no-face",
        message: "No face detected yet. Center your face in the frame.",
      });
      updateRecognitionState("idle");
    };

    const updateMetricsThrottled = (
      detectorResult: FaceDetectorResult,
      landmarkerResult: FaceLandmarkerResult,
      timestamp: number,
    ) => {
      // MediaPipe runs every animation frame, but the metrics panel does not
      // need to re-render that often.
      if (timestamp - lastMetricsUpdateRef.current < 180) {
        return;
      }

      lastMetricsUpdateRef.current = timestamp;
      setMetrics(getMetrics(detectorResult, landmarkerResult));
    };

    const runRecognitionSearch = async (
      video: HTMLVideoElement,
      detectorResult: FaceDetectorResult,
      landmarkerResult: FaceLandmarkerResult,
    ) => {
      // Rekognition should only see a single, stable, high-confidence face.
      // We gate on detector confidence, face size, forward-facing landmarks,
      // and a short run of consecutive stable frames before taking a snapshot.
      const readiness = getRecognitionReadiness(
        detectorResult,
        landmarkerResult,
        video,
      );
      const candidate = readiness.candidate;

      if (!candidate) {
        stableFramesRef.current = 0;
        updateRecognitionGuidance(readiness.guidance);

        if (
          !["capturing", "searching", "matched", "unknown"].includes(
            recognitionStateRef.current,
          )
        ) {
          setRecognitionStateIfChanged("idle");
        }

        return;
      }

      if (["capturing", "searching"].includes(recognitionStateRef.current)) {
        return;
      }

      if (Date.now() - lastRecognitionAtRef.current < getRecognitionCooldownMs()) {
        setRecognitionStateIfChanged("waiting");
        updateRecognitionGuidance({
          code: "cooldown",
          message: "Face is ready. Waiting briefly before the next recognition attempt.",
        });
        return;
      }

      stableFramesRef.current += 1;

      if (stableFramesRef.current < getStableFrameThreshold()) {
        const remainingFrames = getStableFrameThreshold() - stableFramesRef.current;

        updateRecognitionGuidance({
          code: "hold-still",
          message: `Face looks good. Hold still for ${remainingFrames} more frame${remainingFrames === 1 ? "" : "s"}.`,
        });
        setRecognitionStateIfChanged("waiting");

        return;
      }

      stableFramesRef.current = 0;
      lastRecognitionAtRef.current = Date.now();
      setRecognitionErrorMessage(null);
      updateRecognitionGuidance({
        code: "ready",
        message: "Face is centered and forward. Capturing snapshot now.",
      });
      updateRecognitionState("capturing");

      try {
        // Crop the face region from the live frame so the backend receives a
        // focused image instead of the full camera scene.
        const imageDataUrl = captureFaceSnapshot(video, candidate.boundingBox);

        if (!isActive) {
          return;
        }

        emitFaceReadyForRecognition(imageDataUrl);
        updateRecognitionState("searching");
        const payload = await searchKnownFace(imageDataUrl);

        if (!isActive) {
          return;
        }

        setRecognitionMatch(getRecognitionMatch(payload));
        updateRecognitionState(payload.known ? "matched" : "unknown");
      } catch (error) {
        if (!isActive) {
          return;
        }

        const errorMessage =
          error instanceof Error ? error.message : "Unknown Rekognition error";
        const errorCode =
          error instanceof Error && "code" in error
            ? String((error as Error & { code?: string }).code ?? "")
            : "";

        setRecognitionMatch(null);
        setRecognitionErrorMessage(errorMessage);
        updateRecognitionState(
          isRecognitionConfigError(errorCode) ? "config" : "error",
        );
      }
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

      // MediaPipe's video APIs are synchronous, so one animation-frame loop is
      // enough to drive drawing, metrics, and recognition decisions.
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
        updateMetricsThrottled(detectorResult, landmarkerResult, timestamp);
        void runRecognitionSearch(video, detectorResult, landmarkerResult);
      } catch (error) {
        stopAnimationLoop(frameRef.current);
        frameRef.current = null;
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
      stopCameraStream(videoRef.current, streamRef.current);
      streamRef.current = null;

      try {
        const stream = await startCameraStream(videoRef.current);

        if (!isActive) {
          stopCameraStream(videoRef.current, stream);
          return false;
        }

        streamRef.current = stream;
        setCameraState("live");
        return true;
      } catch (error) {
        stopCameraStream(videoRef.current, streamRef.current);
        streamRef.current = null;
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
      stopVisionPipeline(detectorRef.current, landmarkerRef.current);
      detectorRef.current = null;
      landmarkerRef.current = null;
      connectionGroupsRef.current = [];

      try {
        const pipeline = await createVisionPipeline();

        if (!isActive) {
          stopVisionPipeline(pipeline.detector, pipeline.landmarker);
          return false;
        }

        detectorRef.current = pipeline.detector;
        landmarkerRef.current = pipeline.landmarker;
        connectionGroupsRef.current = pipeline.connectionGroups;
        setVisionState("ready");
        return true;
      } catch (error) {
        clearOverlay(canvasRef.current);
        setVisionState("error");
        setVisionErrorMessage(
          error instanceof Error ? error.message : "Unknown MediaPipe error",
        );
        return false;
      }
    };

    const boot = async () => {
      // A retry should behave like a fresh mount: clear previous results,
      // rebuild the camera + MediaPipe pipeline, then restart the frame loop.
      stopRuntime(videoElement, canvasElement, refs);
      setMetrics(INITIAL_METRICS);
      lastVideoTimeRef.current = -1;
      lastMetricsUpdateRef.current = 0;
      resetRecognition();

      const [cameraReady, visionReady] = await Promise.all([
        startCamera(),
        loadVision(),
      ]);

      if (isActive && cameraReady && visionReady) {
        frameRef.current = requestAnimationFrame(processFrame);
      }
    };

    void boot();

    return () => {
      isActive = false;
      stopRuntime(videoElement, canvasElement, refs);
    };
  }, [attempt]);

  return {
    videoRef,
    canvasRef,
    cameraState,
    visionState,
    recognitionState,
    recognitionGuidance,
    cameraErrorMessage,
    visionErrorMessage,
    recognitionErrorMessage,
    recognitionMatch,
    metrics,
    retry: () => setAttempt((value) => value + 1),
  };
}
