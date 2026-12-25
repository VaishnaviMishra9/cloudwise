"use client";

import {
  Area,
  ComposedChart,
  CartesianGrid,
  Legend,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { ElasticitySimulationResult } from "@/lib/types";
import { formatINR, formatPercent } from "@/lib/format";

interface ElasticityChartProps {
  simulation: ElasticitySimulationResult;
  scaleUpDelayHours: number;
  targetUtilisation: number;
}

export function ElasticityChart({
  simulation,
  scaleUpDelayHours,
  targetUtilisation,
}: ElasticityChartProps) {
  const data = simulation.hourlyPoints.map((p) => ({
    label: p.label,
    hour: p.hour,
    traffic: p.rps,
    needed: p.neededInstances,
    active: p.activeInstances,
    fixedPeak: p.fixedPeakInstances,
    isBreach: p.isBreach,
    breachSeverity: p.breachSeverity,
  }));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
        <div>
          <h2 id="elasticity-heading" className="text-base font-semibold text-slate-900">
            24-Hour Elasticity Simulator
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {simulation.tierLabel} ({simulation.capacityRps} req/s @{" "}
            {Math.round(targetUtilisation * 100)}% target, {scaleUpDelayHours}h scale-up
            delay) vs fixed peak provisioning.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold self-start shrink-0 ${
            simulation.breachCount > 0
              ? "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200"
              : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
          }`}
        >
          {simulation.breachCount > 0 ? (
            <>
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {simulation.breachCount} SLA breach hour
              {simulation.breachCount > 1 ? "s" : ""}
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              0 SLA breaches
            </>
          )}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            Over-Provisioning Waste
          </p>
          <p className="text-xl font-bold tabular-nums text-amber-600 mt-1">
            {formatPercent(simulation.overProvisioningWastePct)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {simulation.fixedDailyInstanceHours - simulation.elasticDailyInstanceHours}{" "}
            idle instance-hrs/day
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            Money Saved by Scaling
          </p>
          <p className="text-xl font-bold tabular-nums text-emerald-600 mt-1">
            {formatINR(simulation.moneySavedByScalingMonthly)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            per 30-day month vs fixed peak
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            Peak vs Min Instances
          </p>
          <p className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {simulation.peakInstances} / {simulation.minInstances}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {simulation.peakToAvgRatio.toFixed(2)}× peak-to-average ratio
          </p>
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#64748b", fontSize: 10 }}
              interval={1}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
            />
            <YAxis
              yAxisId="instances"
              allowDecimals={false}
              tick={{ fill: "#475569", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <YAxis
              yAxisId="rps"
              orientation="right"
              tick={{ fill: "#94a3b8", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              width={44}
              tickFormatter={(v) => `${v}`}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                borderColor: "#e2e8f0",
                boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.1)",
                fontSize: "12px",
              }}
              formatter={(value: number, name: string) => {
                if (name === "Traffic (req/s)") return [`${value} req/s`, name];
                return [`${value} instance(s)`, name];
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
            <Area
              yAxisId="rps"
              type="monotone"
              dataKey="traffic"
              name="Traffic (req/s)"
              fill="#e0e7ff"
              stroke="#a5b4fc"
              strokeWidth={1.5}
              fillOpacity={0.45}
            />
            <Line
              yAxisId="instances"
              type="stepAfter"
              dataKey="fixedPeak"
              name="Fixed Peak"
              stroke="#94a3b8"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
            />
            <Line
              yAxisId="instances"
              type="stepAfter"
              dataKey="needed"
              name="Needed Instances"
              stroke="#4f46e5"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              yAxisId="instances"
              type="stepAfter"
              dataKey="active"
              name="Active (with delay)"
              stroke="#059669"
              strokeWidth={2}
              dot={false}
            />
            {simulation.breaches.map((breach) => (
              <ReferenceDot
                key={breach.hour}
                yAxisId="instances"
                x={breach.label}
                y={breach.activeInstances}
                r={5}
                fill="#dc2626"
                stroke="#ffffff"
                strokeWidth={2}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {simulation.breaches.length > 0 && (
        <div
          className="table-scroll mt-5 border border-red-200 rounded-xl overflow-hidden"
          tabIndex={0}
          role="region"
          aria-label="SLA breach hours caused by scale-up delay"
        >
          <div className="bg-red-50 px-4 py-2.5 border-b border-red-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" aria-hidden="true" />
            <h3 className="text-xs font-semibold text-red-900">
              SLA Breach Hours Caused by {scaleUpDelayHours}-Hour Scale-Up Delay
            </h3>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-red-50/40 border-b border-red-100 text-red-900/80 font-semibold">
                <th className="py-2 px-4">Hour</th>
                <th className="py-2 px-3 text-right">Traffic</th>
                <th className="py-2 px-3 text-right">Needed</th>
                <th className="py-2 px-3 text-right">Active</th>
                <th className="py-2 px-3 text-right">Shortfall</th>
                <th className="py-2 px-4">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-red-100 bg-white">
              {simulation.breaches.map((b) => (
                <tr key={b.hour}>
                  <td className="py-2 px-4 font-mono font-semibold text-slate-900">
                    {b.label}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums text-slate-700">
                    {b.rps} req/s
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums font-medium text-indigo-700">
                    {b.neededInstances}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums text-slate-700">
                    {b.activeInstances}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums font-semibold text-red-600">
                    −{b.shortfallInstances}
                  </td>
                  <td className="py-2 px-4">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 font-medium ${
                        b.severity === "hard_overload"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {b.severity === "hard_overload"
                        ? "Hard Overload (>100%)"
                        : "Target Breach (>70%)"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
