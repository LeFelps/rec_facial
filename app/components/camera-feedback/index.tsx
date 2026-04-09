'use client';

import CameraFeedbackStats from "./camera-feedback-stats";
import {
  getBadgeLabel,
  getStatusMessage,
  isPipelineReady,
} from "./camera-feedback-status";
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
    <section className="rounded-[1.75rem] border border-white/10 bg-slate-950/45 p-4 shadow-lg shadow-black/20">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-cyan-200/75">
            Camera feedback
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            Face detection and landmarks
          </h2>
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
            pipelineReady
              ? "bg-emerald-400/15 text-emerald-100"
              : "bg-white/10 text-slate-200"
          }`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              pipelineReady ? "bg-emerald-300" : "bg-amber-300"
            }`}
          />
          {badgeLabel}
        </span>
      </div>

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

        <button
          type="button"
          onClick={retry}
          className="inline-flex items-center justify-center rounded-full bg-cyan-300 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-200"
        >
          Retry pipeline
        </button>
      </div>
    </section>
  );
}
