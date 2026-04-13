import { Card, CardContent } from "~/components/ui/card";
import type { Metrics } from "../types";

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
    <div className="mt-4 grid grid-cols-2 gap-3 text-slate-100 sm:grid-cols-4">
      {cards.map((card) => (
        <Card
          key={card.key}
          size="sm"
          className="bg-white/5 border border-white/10 text-slate-100"
        >
          <CardContent className="px-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-slate-300 sm:text-[11px]">
              {card.label}
            </p>
            <p className="mt-1.5 text-xl font-semibold leading-none sm:text-2xl">
              {formatValue(metrics, card.key)}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
