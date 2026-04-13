"use client";

import { useState } from "react";
import Image from "next/image";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import CameraFeedback from "./camera-feedback";

const steps = [
  "Allow camera access in the browser prompt.",
  "Center your face so the detector can lock onto the bounding box.",
  "Use the landmark mesh to check pose, lighting, and distance.",
];

const MAX_CAPTURED_FACES = 8;

type CapturedFace = {
  id: string;
  imageDataUrl: string;
  capturedAt: number;
};

function formatCaptureTime(timestamp: number) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(timestamp);
}

export default function RecognitionScreen() {
  const [capturedFaces, setCapturedFaces] = useState<CapturedFace[]>([]);

  const handleFaceReadyForRecognition = (imageDataUrl: string) => {
    const capturedFace: CapturedFace = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      imageDataUrl,
      capturedAt: Date.now(),
    };

    setCapturedFaces((currentFaces) =>
      [capturedFace, ...currentFaces].slice(0, MAX_CAPTURED_FACES),
    );
  };

  return (
    <main className="flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,_#1f7a8c_0%,_#0f172a_50%,_#020617_100%)] px-6 py-10 text-white">
      <div className="flex w-full max-w-6xl flex-col gap-6">
        <div className="grid gap-8 rounded-[2rem] border border-white/10 bg-white/8 p-6 shadow-2xl shadow-cyan-950/30 backdrop-blur md:grid-cols-[1.05fr_0.95fr] md:p-10">
          <section className="flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <Badge
                variant="outline"
                className="border-cyan-200/20 bg-cyan-300/10 px-3 py-1 text-cyan-100"
              >
                Facial Recognition POC
              </Badge>
              <div className="space-y-4">
                <h1 className="max-w-xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
                  Main screen with live face detection and landmarks.
                </h1>
                <p className="max-w-2xl text-base leading-7 text-slate-200 sm:text-lg">
                  This screen opens the front camera, runs Google MediaPipe face
                  detection and face landmarking in real time, and overlays the
                  results directly on the preview.
                </p>
              </div>
            </div>

            <ol className="grid gap-3 text-sm text-slate-100/85 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step}>
                  <Card className="h-full border-white/10 bg-slate-950/25 py-0 text-slate-100 shadow-none">
                    <CardContent className="p-4">
                      <Badge className="mb-3 rounded-full bg-cyan-300/15 text-cyan-100">
                        {index + 1}
                      </Badge>
                      <p className="leading-6">{step}</p>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ol>
          </section>

          <CameraFeedback
            onFaceReadyForRecognition={handleFaceReadyForRecognition}
          />
        </div>

        <section>
          <Card className="rounded-[1.75rem] border-white/10 bg-slate-950/45 py-0 text-white shadow-lg shadow-black/20">
            <CardHeader className="border-b border-white/10 px-5 py-4">
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-[0.3em] text-cyan-200/75">
                  Recognition snapshots
                </p>
                <CardTitle className="text-2xl font-semibold text-white">
                  Faces ready for recognition
                </CardTitle>
                <p className="max-w-2xl text-sm leading-6 text-slate-300">
                  Each face appears here as soon as the MediaPipe confidence and
                  stability checks decide the snapshot is good enough for
                  Rekognition.
                </p>
              </div>
            </CardHeader>

            <CardContent className="px-5 py-5">
              {capturedFaces.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 px-4 py-8 text-center text-sm text-slate-300">
                  No faces have reached the recognition threshold yet.
                </div>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {capturedFaces.map((face, index) => (
                    <li key={face.id}>
                      <Card className="overflow-hidden rounded-[1.25rem] border-white/10 bg-white/5 py-0 text-slate-100 shadow-none">
                        <div className="relative aspect-[4/5] bg-slate-950">
                          <Image
                            src={face.imageDataUrl}
                            alt={`Face snapshot ${index + 1}`}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                        <CardContent className="space-y-2 p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-medium text-white">
                              Snapshot {capturedFaces.length - index}
                            </p>
                            <Badge
                              variant="outline"
                              className="border-cyan-200/20 bg-cyan-300/10 text-cyan-100"
                            >
                              Ready
                            </Badge>
                          </div>
                          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                            Captured at {formatCaptureTime(face.capturedAt)}
                          </p>
                        </CardContent>
                      </Card>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
