import CameraFeedback from "../components/kit/camera-feedback";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent } from "~/components/ui/card";

const steps = [
  "Allow camera access in the browser prompt.",
  "Center your face so the detector can lock onto the bounding box.",
  "Use the landmark mesh to check pose, lighting, and distance.",
];

export default function Home() {
  return (
    <main className="flex justify-center items-center bg-[radial-gradient(circle_at_top,_#1f7a8c_0%,_#0f172a_50%,_#020617_100%)] px-6 py-10 min-h-screen overflow-hidden text-white">
      <div className="gap-8 grid md:grid-cols-[1.05fr_0.95fr] bg-white/8 shadow-2xl shadow-cyan-950/30 backdrop-blur p-6 md:p-10 border border-white/10 rounded-[2rem] w-full max-w-6xl">
        <section className="flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <Badge
              variant="outline"
              className="bg-cyan-300/10 px-3 py-1 border-cyan-200/20 text-cyan-100"
            >
              Facial Recognition POC
            </Badge>
            <div className="space-y-4">
              <h1 className="max-w-xl font-semibold text-4xl sm:text-5xl text-balance tracking-tight">
                Main screen with live face detection and landmarks.
              </h1>
              <p className="max-w-2xl text-slate-200 text-base sm:text-lg leading-7">
                This screen opens the front camera, runs Google MediaPipe face
                detection and face landmarking in real time, and overlays the
                results directly on the preview.
              </p>
            </div>
          </div>

          <ol className="gap-3 grid sm:grid-cols-3 text-slate-100/85 text-sm">
            {steps.map((step, index) => (
              <li key={step}>
                <Card className="bg-slate-950/25 shadow-none py-0 border-white/10 h-full text-slate-100">
                  <CardContent className="p-4">
                    <Badge className="bg-cyan-300/15 mb-3 rounded-full text-cyan-100">
                      {index + 1}
                    </Badge>
                    <p className="leading-6">{step}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <CameraFeedback />
      </div>
    </main>
  );
}
