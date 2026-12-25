"use client";

import { formatHour } from "@/lib/format";

interface TrafficCurveEditorProps {
  curve: number[];
  onChange: (next: number[]) => void;
  error?: string;
}

export function TrafficCurveEditor({
  curve,
  onChange,
  error,
}: TrafficCurveEditorProps) {
  const peak = Math.max(...curve, 1);

  const updateHour = (hour: number, raw: string) => {
    const num = Number(raw);
    const next = [...curve];
    next[hour] = Number.isFinite(num) && num >= 0 ? Math.min(1_000_000, num) : 0;
    onChange(next);
  };

  const scaleCurve = (factor: number) => {
    onChange(curve.map((v) => Math.max(0, Math.round(v * factor))));
  };

  const smoothCurve = () => {
    const next = curve.map((v, i) => {
      const prev = curve[i === 0 ? 0 : i - 1];
      const succ = curve[i === curve.length - 1 ? curve.length - 1 : i + 1];
      return Math.round((prev + v * 2 + succ) / 4);
    });
    onChange(next);
  };

  const flattenCurve = () => {
    const avg = Math.round(curve.reduce((s, v) => s + v, 0) / curve.length);
    onChange(Array(24).fill(avg));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700">
          24-Hour Traffic Curve (req/s)
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => scaleCurve(1.5)}
            className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            ×1.5
          </button>
          <button
            type="button"
            onClick={() => scaleCurve(0.5)}
            className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            ×0.5
          </button>
          <button
            type="button"
            onClick={smoothCurve}
            className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            Smooth
          </button>
          <button
            type="button"
            onClick={flattenCurve}
            className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            Flat
          </button>
        </div>
      </div>

      {/* Live mini bar visualization */}
      <div
        className="flex items-end gap-[2px] h-16 px-2 pt-2 pb-1 rounded-xl bg-slate-50 border border-slate-200/80"
        aria-hidden="true"
      >
        {curve.map((val, hour) => {
          const pct = Math.max(4, Math.round((val / peak) * 100));
          return (
            <div
              key={hour}
              className="flex-1 rounded-t bg-indigo-500/80 hover:bg-indigo-600 transition-all"
              style={{ height: `${pct}%` }}
              title={`${formatHour(hour)}: ${val} req/s`}
            />
          );
        })}
      </div>

      {/* 24 editable numeric inputs */}
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
        {curve.map((val, hour) => (
          <label
            key={hour}
            className="flex flex-col rounded-lg border border-slate-200 bg-white px-2 py-1 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500"
          >
            <span className="text-[10px] font-mono text-slate-400 leading-none mb-1">
              {String(hour).padStart(2, "0")}h
            </span>
            <input
              type="number"
              min={0}
              max={1000000}
              step={1}
              value={val}
              aria-label={`Traffic at ${formatHour(hour)} in requests per second`}
              onChange={(e) => updateHour(hour, e.target.value)}
              className="w-full text-xs font-medium tabular-nums text-slate-900 bg-transparent outline-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </label>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-600 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
