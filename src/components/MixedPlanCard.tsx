"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Sparkles } from "lucide-react";
import type { MixedPlanResult } from "@/lib/types";
import { formatCompactINR, formatINR } from "@/lib/format";

interface MixedPlanCardProps {
  mixedPlan: MixedPlanResult;
}

export function MixedPlanCard({ mixedPlan }: MixedPlanCardProps) {
  const curveData = mixedPlan.curve.map((pt) => ({
    label: `${pt.reservedCount}R`,
    reservedCount: pt.reservedCount,
    computeCost: Math.round(pt.computeTotal),
    isOptimal: pt.reservedCount === mixedPlan.optimalReservedCount,
  }));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Bonus · Auto-Optimized
          </span>
          <h2 className="text-base font-semibold text-slate-900 mt-1.5">
            Mixed Plan (Reserved + On-Demand)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cheapest blend of 40%-off reserved base instances and on-demand peaks on{" "}
            {mixedPlan.vmLabel}.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3">
          <p className="text-[11px] font-medium text-indigo-700">Optimal Split</p>
          <p className="text-lg font-bold tabular-nums text-indigo-950 mt-0.5">
            {mixedPlan.optimalReservedCount} Res + ≤{mixedPlan.maxOnDemandCount} OD
          </p>
          <p className="text-[11px] text-indigo-700/80 mt-0.5">
            {formatINR(mixedPlan.computeTotal)} compute/mo
          </p>
        </div>
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-3">
          <p className="text-[11px] font-medium text-emerald-700">Saves vs Pure Plans</p>
          <p className="text-sm font-bold tabular-nums text-emerald-900 mt-1">
            {formatINR(mixedPlan.savingsVsOnDemandMonthly)} vs OD
          </p>
          <p className="text-[11px] tabular-nums text-emerald-700 mt-0.5">
            {formatINR(mixedPlan.savingsVsReservedMonthly)} vs Reserved
          </p>
        </div>
      </div>

      <div className="h-44 w-full mt-auto">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={curveData} margin={{ top: 4, right: 6, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#64748b", fontSize: 10 }}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => formatCompactINR(Number(v))}
              tick={{ fill: "#64748b", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <Tooltip
              formatter={(value: number) => [formatINR(value), "Monthly Compute"]}
              labelFormatter={(label) => `${label} Reserved Base`}
              contentStyle={{
                borderRadius: "10px",
                borderColor: "#e2e8f0",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="computeCost" radius={[5, 5, 0, 0]}>
              {curveData.map((entry) => (
                <Cell
                  key={entry.reservedCount}
                  fill={entry.isOptimal ? "#059669" : "#94a3b8"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
