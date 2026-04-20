'use client';

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import useCameraFeedback from "./hooks/use-camera-feedback";
import {
  getBadgeLabel,
  getStatusMessage,
  isPipelineReady,
} from "./status";
import type { CameraFeedbackProps } from "./types";
import CameraFeedbackStats from "./ui/stats";

export default function CameraFeedback({
  onFaceReadyForRecognition,
}: CameraFeedbackProps) {
  const {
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
    retry,
  } = useCameraFeedback({ onFaceReadyForRecognition });

  const statusMessage = getStatusMessage({
    cameraState,
    visionState,
    recognitionState,
    recognitionGuidance,
    metrics,
    cameraErrorMessage,
    visionErrorMessage,
    recognitionErrorMessage,
    recognitionMatch,
  });
  const badgeLabel = getBadgeLabel(
    cameraState,
    visionState,
    recognitionState,
    recognitionGuidance,
    metrics,
  );
  const pipelineReady = isPipelineReady(
    cameraState,
    visionState,
    recognitionState,
  );

  return (
    <Card className="rounded-[1.75rem] border-white/10 bg-slate-950/45 py-0 text-white shadow-lg shadow-black/20">
      <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-white/10 px-4 py-4">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-cyan-200/75">
            Camera feedback
          </p>
          <CardTitle className="text-2xl font-semibold text-white">
            Face detection and landmarks
          </CardTitle>
        </div>
        <Badge
          variant={pipelineReady ? "default" : "outline"}
          className={`min-w-[9.5rem] justify-center gap-2 rounded-full px-3 py-1 text-xs ${
            pipelineReady
              ? "bg-emerald-400/15 text-emerald-100"
              : "border-white/10 bg-white/10 text-slate-200"
          }`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              pipelineReady ? "bg-emerald-300" : "bg-amber-300"
            }`}
          />
          {badgeLabel}
        </Badge>
      </CardHeader>

      <CardContent className="px-4 py-4">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] border border-white/10 bg-slate-950">
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            autoPlay
            muted
            playsInline
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full object-cover"
          />

          {cameraState !== "live" ? (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-6 text-center">
              <p className="max-w-xs text-sm leading-6 text-slate-200">
                {statusMessage}
              </p>
            </div>
          ) : null}
        </div>

        <CameraFeedbackStats metrics={metrics} />

        <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-300">
            Recognition guidance
          </p>
          <p className="mt-2 min-h-[3lh] leading-6 text-white">
            {recognitionGuidance.message}
          </p>
        </div>

        {recognitionMatch ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
            <p className="text-[11px] uppercase tracking-[0.16em] text-slate-300">
              Rekognition match
            </p>
            <p className="mt-2 text-base font-medium text-white">
              {recognitionMatch.externalImageId ??
                recognitionMatch.faceId ??
                "Known face"}
            </p>
            <p className="mt-1 text-sm text-slate-300">
              Similarity:{" "}
              {recognitionMatch.similarity === null
                ? "--"
                : `${Math.round(recognitionMatch.similarity)}%`}
            </p>
          </div>
        ) : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <p
            aria-live="polite"
            className="min-h-[3lh] text-sm leading-6 text-slate-200"
          >
            {statusMessage}
          </p>

          <Button
            onClick={retry}
            className="rounded-full bg-cyan-300 px-4 text-slate-950 hover:bg-cyan-200 sm:justify-self-end"
          >
            Retry pipeline
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
