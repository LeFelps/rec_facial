import type { Metrics } from "./types";

type CameraFeedbackStatsProps = {
  metrics: Metrics;
};

const cards = [
  { label: "Faces", key: "facesDetected" },
  { label: "Landmarked faces", key: "landmarkFaces" },
  { label: "Detection score", key: "primaryScore" },
  { label: "Landmarks", key: "primaryLandmarkCount" },
] as const;

function formatValue(metrics: Metrics, key: (typeof cards)[number]["key"]) {
  if (key === "primaryScore") {
    return metrics.primaryScore === null
      ? "--"
      : `${Math.round(metrics.primaryScore * 100)}%`;
  }

  return metrics[key];
}

export default function CameraFeedbackStats({
  metrics,
}: CameraFeedbackStatsProps) {
  return (
    <div className="gap-3 grid grid-cols-2 sm:grid-cols-4 mt-4 text-slate-100 text-sm">
      {cards.map((card) => (
        <div
          key={card.key}
          className="bg-white/5 p-3 border border-white/10 rounded-2xl"
        >
          <p className="text-slate-300 text-xs uppercase tracking-[0.2em]">
            {card.label}
          </p>
          <p className="mt-2 font-semibold text-2xl">
            {formatValue(metrics, card.key)}
          </p>
        </div>
      ))}
    </div>
  );
}
