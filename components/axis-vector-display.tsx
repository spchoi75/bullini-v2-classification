"use client";

interface VectorEntry {
  label: string;
  value: number;
  isPrimary: boolean;
}

export function AxisVectorDisplay({
  axisName,
  entries,
}: {
  axisName: string;
  entries: VectorEntry[];
}) {
  return (
    <div className="space-y-1">
      <span className="text-xs text-zinc-400 font-mono">{axisName}</span>
      {entries.map((e) => (
        <div key={e.label} className="flex items-center gap-2 text-xs">
          <span
            className={`w-20 truncate ${e.isPrimary ? "text-zinc-100 font-semibold" : "text-zinc-500"}`}
          >
            {e.label}
          </span>
          <div className="flex-1 h-3 bg-zinc-800 rounded overflow-hidden">
            <div
              className={`h-full rounded ${e.isPrimary ? "bg-emerald-500" : "bg-zinc-600"}`}
              style={{ width: `${Math.round(e.value * 100)}%` }}
            />
          </div>
          <span className="w-8 text-right font-mono text-zinc-400">
            {e.value.toFixed(2)}
          </span>
        </div>
      ))}
    </div>
  );
}
