"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import type { BreakEvenResult } from "@/lib/types";
import { formatCompactINR, formatINR } from "@/lib/format";

interface BreakEvenChartProps {
  breakEven: BreakEvenResult;
}

export function BreakEvenChart({ breakEven }: BreakEvenChartProps) {
  const data = breakEven.points.map((pt) => ({
    month: pt.month,
    onPrem: Math.round(pt.onPremCumulative),
    cloud: Math.round(pt.bestCloudCumulative),
  }));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col">
      <div className="mb-4">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
          <TrendingUp className="h-3 w-3" aria-hidden="true" />
          Bonus · Break-Even
        </span>
        <h2 className="text-base font-semibold text-slate-900 mt-1.5">
          On-Premise vs Cloud Break-Even
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Cumulative cash outflow over {breakEven.horizonMonths} months (
          {breakEven.onPremServers} server{breakEven.onPremServers > 1 ? "s" : ""} upfront{" "}
          {formatINR(breakEven.onPremUpfrontCapex)} +{" "}
          {formatINR(breakEven.onPremMonthlyRecurring)}/mo vs {breakEven.bestCloudLabel}).
        </p>
      </div>

      <div
        className={`rounded-xl border p-3 mb-4 ${
          breakEven.breakEvenMonth
            ? "bg-amber-50/70 border-amber-200 text-amber-950"
            : "bg-emerald-50/70 border-emerald-200 text-emerald-950"
        }`}
      >
        {breakEven.breakEvenMonth ? (
          <p className="text-xs sm:text-sm font-medium">
            On-premise becomes cheaper in{" "}
            <strong className="font-bold">Month {breakEven.breakEvenMonth}</strong>{" "}
            <span className="text-xs opacity-80">
              (exact crossover: {breakEven.exactBreakEvenMonths?.toFixed(1)} months).
            </span>
          </p>
        ) : (
          <p className="text-xs sm:text-sm font-medium">
            {breakEven.bestCloudLabel} stays cheaper across the entire{" "}
            <strong>{breakEven.horizonMonths}-month</strong> horizon.
          </p>
        )}
      </div>

      <div className="h-44 w-full mt-auto">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fill: "#64748b", fontSize: 10 }}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
              interval={11}
              tickFormatter={(m) => `M${m}`}
            />
            <YAxis
              tickFormatter={(v) => formatCompactINR(Number(v))}
              tick={{ fill: "#64748b", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <Tooltip
              labelFormatter={(m) => `Month ${m}`}
              formatter={(value: number, name: string) => [formatINR(value), name]}
              contentStyle={{
                borderRadius: "10px",
                borderColor: "#e2e8f0",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <Line
              type="monotone"
              dataKey="onPrem"
              name="On-Premise Cumulative"
              stroke="#d97706"
              strokeWidth={2.25}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="cloud"
              name={`Best Cloud (${breakEven.bestCloudLabel})`}
              stroke="#4f46e5"
              strokeWidth={2.25}
              dot={false}
            />
            {breakEven.breakEvenMonth && (
              <ReferenceLine
                x={breakEven.breakEvenMonth}
                stroke="#dc2626"
                strokeDasharray="4 3"
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
