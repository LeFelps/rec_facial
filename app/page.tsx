import CameraFeedback from "./components/camera-feedback";

const steps = [
  "Allow camera access in the browser prompt.",
  "Center your face so the detector can lock onto the bounding box.",
  "Use the landmark mesh to check pose, lighting, and distance.",
];

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,_#1f7a8c_0%,_#0f172a_50%,_#020617_100%)] px-6 py-10 text-white">
      <div className="grid w-full max-w-6xl gap-8 rounded-[2rem] border border-white/10 bg-white/8 p-6 shadow-2xl shadow-cyan-950/30 backdrop-blur md:grid-cols-[1.05fr_0.95fr] md:p-10">
        <section className="flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <p className="text-sm font-medium uppercase tracking-[0.35em] text-cyan-200/80">
              Facial Recognition POC
            </p>
            <div className="space-y-4">
              <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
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
              <li
                key={step}
                className="rounded-2xl border border-white/10 bg-slate-950/25 p-4"
              >
                <span className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-cyan-300/15 text-sm font-semibold text-cyan-100">
                  {index + 1}
                </span>
                <p className="leading-6">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <CameraFeedback />
      </div>
    </main>
  );
}
