import { Badge } from "@/components/ui/badge";

const GRADE_CONFIG = {
  clear: { label: "Clear", className: "bg-emerald-600 text-white" },
  conditional: { label: "Conditional", className: "bg-amber-500 text-white" },
  manual_review: { label: "Manual Review", className: "bg-red-500 text-white" },
} as const;

export function ReliabilityBadge({
  grade,
  score,
}: {
  grade: "clear" | "conditional" | "manual_review";
  score: number;
}) {
  const config = GRADE_CONFIG[grade];
  return (
    <Badge className={config.className}>
      {config.label} {score.toFixed(2)}
    </Badge>
  );
}
