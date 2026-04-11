'use client';

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import CameraFeedbackStats from "./stats";
import {
  getBadgeLabel,
  getStatusMessage,
  isPipelineReady,
} from "./status";
import useCameraFeedback from "./use-camera-feedback";

export default function CameraFeedback() {
  const {
    videoRef,
    canvasRef,
    cameraState,
    visionState,
    cameraErrorMessage,
    visionErrorMessage,
    metrics,
    retry,
  } = useCameraFeedback();

  const statusMessage = getStatusMessage({
    cameraState,
    visionState,
    metrics,
    cameraErrorMessage,
    visionErrorMessage,
  });
  const badgeLabel = getBadgeLabel(cameraState, visionState, metrics);
  const pipelineReady = isPipelineReady(cameraState, visionState);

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
          className={`gap-2 rounded-full px-3 py-1 text-xs ${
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

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p aria-live="polite" className="text-sm leading-6 text-slate-200">
            {statusMessage}
          </p>

          <Button
            onClick={retry}
            className="rounded-full bg-cyan-300 px-4 text-slate-950 hover:bg-cyan-200"
          >
            Retry pipeline
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
