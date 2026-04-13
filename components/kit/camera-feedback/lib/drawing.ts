import type {
  FaceDetectorResult,
  FaceLandmarkerResult,
} from "@mediapipe/tasks-vision";
import type { FaceConnection } from "../types";

type DrawResultsOptions = {
  video: HTMLVideoElement | null;
  canvas: HTMLCanvasElement | null;
  detectorResult: FaceDetectorResult;
  landmarkerResult: FaceLandmarkerResult;
  connectionGroups: FaceConnection[][];
};

function syncCanvasToVideo(
  video: HTMLVideoElement | null,
  canvas: HTMLCanvasElement | null,
) {
  if (!video || !canvas || !video.videoWidth || !video.videoHeight) {
    return null;
  }

  if (canvas.width !== video.videoWidth) {
    canvas.width = video.videoWidth;
  }

  if (canvas.height !== video.videoHeight) {
    canvas.height = video.videoHeight;
  }

  return canvas.getContext("2d");
}

function drawBoundingBoxes(
  context: CanvasRenderingContext2D,
  result: FaceDetectorResult,
) {
  context.save();
  context.strokeStyle = "#67e8f9";
  context.fillStyle = "rgba(103, 232, 249, 0.14)";
  context.lineWidth = 3;

  for (const detection of result.detections) {
    if (!detection.boundingBox) {
      continue;
    }

    const { originX, originY, width, height } = detection.boundingBox;
    context.fillRect(originX, originY, width, height);
    context.strokeRect(originX, originY, width, height);
  }

  context.restore();
}

function drawLandmarks(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  result: FaceLandmarkerResult,
  connectionGroups: FaceConnection[][],
) {
  for (const landmarks of result.faceLandmarks) {
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";

    connectionGroups.forEach((connections, index) => {
      context.beginPath();
      context.strokeStyle =
        index === 0 ? "rgba(34, 211, 238, 0.25)" : "#f8fafc";
      context.lineWidth = index === 0 ? 1 : 2;

      for (const connection of connections) {
        const start = landmarks[connection.start];
        const end = landmarks[connection.end];

        if (!start || !end) {
          continue;
        }

        context.moveTo(start.x * canvas.width, start.y * canvas.height);
        context.lineTo(end.x * canvas.width, end.y * canvas.height);
      }

      context.stroke();
    });

    context.fillStyle = "#22d3ee";
    for (const landmark of landmarks) {
      context.beginPath();
      context.arc(
        landmark.x * canvas.width,
        landmark.y * canvas.height,
        1.6,
        0,
        Math.PI * 2,
      );
      context.fill();
    }

    context.restore();
  }
}

export function clearOverlay(canvas: HTMLCanvasElement | null) {
  const context = canvas?.getContext("2d");

  if (canvas && context) {
    context.clearRect(0, 0, canvas.width, canvas.height);
  }
}

export function drawResults({
  video,
  canvas,
  detectorResult,
  landmarkerResult,
  connectionGroups,
}: DrawResultsOptions) {
  const context = syncCanvasToVideo(video, canvas);

  if (!context || !canvas) {
    return;
  }

  context.clearRect(0, 0, canvas.width, canvas.height);
  drawBoundingBoxes(context, detectorResult);
  drawLandmarks(context, canvas, landmarkerResult, connectionGroups);
}
