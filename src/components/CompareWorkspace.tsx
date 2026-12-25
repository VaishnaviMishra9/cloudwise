"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, ArrowRight } from "lucide-react";
import type { SavedScenarioWithEstimate } from "@/lib/types";
import { formatHour, formatINR, formatPercent } from "@/lib/format";

interface CompareWorkspaceProps {
  scenarios: SavedScenarioWithEstimate[];
  initialA?: string;
  initialB?: string;
  dbConfigured: boolean;
}

export function CompareWorkspace({
  scenarios,
  initialA,
  initialB,
  dbConfigured,
}: CompareWorkspaceProps) {
  const [idA, setIdA] = useState(
    initialA && scenarios.some((s) => s.id === initialA)
      ? initialA
      : scenarios[0]?.id ?? ""
  );
  const [idB, setIdB] = useState(
    initialB && scenarios.some((s) => s.id === initialB)
      ? initialB
      : scenarios[1]?.id ?? scenarios[0]?.id ?? ""
  );

  const a = scenarios.find((s) => s.id === idA);
  const b = scenarios.find((s) => s.id === idB);

  const overlayData = useMemo(() => {
    if (!a || !b) return [];
    return Array.from({ length: 24 }, (_, hour) => ({
      label: formatHour(hour),
      rpsA: a.input.trafficCurve[hour],
      rpsB: b.input.trafficCurve[hour],
    }));
  }, [a, b]);

  if (!dbConfigured) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center max-w-2xl mx-auto">
        <AlertTriangle className="h-8 w-8 text-amber-600 mx-auto" aria-hidden="true" />
        <h1 className="text-xl font-bold text-amber-950 mt-3">
          Connect Neon Postgres to Compare Scenarios
        </h1>
        <p className="text-sm text-amber-800 mt-2">
          Configure <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">DATABASE_URL</code>{" "}
          and save at least two scenarios to compare them side by side.
        </p>
      </div>
    );
  }

  if (scenarios.length < 2) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center max-w-2xl mx-auto">
        <h1 className="text-xl font-bold text-slate-900">
          Need at Least Two Saved Scenarios
        </h1>
        <p className="text-sm text-slate-500 mt-2">
          You currently have {scenarios.length} saved scenario
          {scenarios.length === 1 ? "" : "s"}. Save another workload from the Advisor
          to unlock side-by-side comparison.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Go to Advisor
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const rows =
    a && b
      ? [
          {
            metric: "Service Model",
            valA: a.estimate.recommendation.serviceModel,
            valB: b.estimate.recommendation.serviceModel,
            delta:
              a.estimate.recommendation.serviceModel ===
              b.estimate.recommendation.serviceModel
                ? "Same"
                : "Different",
          },
          {
            metric: "Deployment Model",
            valA: a.estimate.recommendation.deploymentModel,
            valB: b.estimate.recommendation.deploymentModel,
            delta:
              a.estimate.recommendation.deploymentModel ===
              b.estimate.recommendation.deploymentModel
                ? "Same"
                : "Different",
          },
          {
            metric: "Users",
            valA: a.input.users.toLocaleString("en-IN"),
            valB: b.input.users.toLocaleString("en-IN"),
            delta: `${b.input.users - a.input.users >= 0 ? "+" : ""}${(b.input.users - a.input.users).toLocaleString("en-IN")}`,
          },
          {
            metric: "Peak Traffic (req/s)",
            valA: `${a.estimate.trafficStats.peakRps}`,
            valB: `${b.estimate.trafficStats.peakRps}`,
            delta: `${b.estimate.trafficStats.peakRps - a.estimate.trafficStats.peakRps >= 0 ? "+" : ""}${b.estimate.trafficStats.peakRps - a.estimate.trafficStats.peakRps} req/s`,
          },
          {
            metric: "Cheapest Monthly Total",
            valA: `${formatINR(a.estimate.cheapestOverallOption.total)} (${a.estimate.cheapestOverallOption.shortLabel})`,
            valB: `${formatINR(b.estimate.cheapestOverallOption.total)} (${b.estimate.cheapestOverallOption.shortLabel})`,
            delta: `${b.estimate.cheapestOverallOption.total - a.estimate.cheapestOverallOption.total >= 0 ? "+" : ""}${formatINR(b.estimate.cheapestOverallOption.total - a.estimate.cheapestOverallOption.total)}`,
          },
          {
            metric: "On-Demand IaaS / mo",
            valA: formatINR(
              a.estimate.costComparison.find((c) => c.id === "iaas_ondemand")?.total ?? 0
            ),
            valB: formatINR(
              b.estimate.costComparison.find((c) => c.id === "iaas_ondemand")?.total ?? 0
            ),
            delta: formatINR(
              (b.estimate.costComparison.find((c) => c.id === "iaas_ondemand")?.total ?? 0) -
                (a.estimate.costComparison.find((c) => c.id === "iaas_ondemand")?.total ?? 0)
            ),
          },
          {
            metric: "Optimal Mixed Plan / mo",
            valA: formatINR(a.estimate.mixedPlan.totalMonthly),
            valB: formatINR(b.estimate.mixedPlan.totalMonthly),
            delta: formatINR(
              b.estimate.mixedPlan.totalMonthly - a.estimate.mixedPlan.totalMonthly
            ),
          },
          {
            metric: "Over-Provisioning Waste",
            valA: formatPercent(a.estimate.elasticity.overProvisioningWastePct),
            valB: formatPercent(b.estimate.elasticity.overProvisioningWastePct),
            delta: `${(b.estimate.elasticity.overProvisioningWastePct - a.estimate.elasticity.overProvisioningWastePct).toFixed(1)} pp`,
          },
          {
            metric: "SLA Breach Hours",
            valA: `${a.estimate.elasticity.breachCount} hr`,
            valB: `${b.estimate.elasticity.breachCount} hr`,
            delta: `${b.estimate.elasticity.breachCount - a.estimate.elasticity.breachCount >= 0 ? "+" : ""}${b.estimate.elasticity.breachCount - a.estimate.elasticity.breachCount} hr`,
          },
          {
            metric: "On-Prem Break-Even",
            valA: a.estimate.breakEven.breakEvenMonth
              ? `Month ${a.estimate.breakEven.breakEvenMonth}`
              : "> 60 mo",
            valB: b.estimate.breakEven.breakEvenMonth
              ? `Month ${b.estimate.breakEven.breakEvenMonth}`
              : "> 60 mo",
            delta: "—",
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Compare Saved Scenarios
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Side-by-side comparison of architecture recommendations, monthly costs, and
          24-hour traffic curves.
        </p>
      </div>

      {/* Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="rounded-2xl border border-indigo-200 bg-white p-4 block">
          <span className="text-xs font-semibold text-indigo-700 uppercase tracking-wide">
            Scenario A
          </span>
          <select
            value={idA}
            onChange={(e) => setIdA(e.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.estimate.recommendation.serviceModel} /{" "}
                {s.estimate.recommendation.deploymentModel})
              </option>
            ))}
          </select>
        </label>

        <label className="rounded-2xl border border-emerald-200 bg-white p-4 block">
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
            Scenario B
          </span>
          <select
            value={idB}
            onChange={(e) => setIdB(e.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.estimate.recommendation.serviceModel} /{" "}
                {s.estimate.recommendation.deploymentModel})
              </option>
            ))}
          </select>
        </label>
      </div>

      {a && b && (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
            <h2
              id="compare-table-heading"
              className="text-base font-semibold text-slate-900 mb-4"
            >
              Key Metrics Delta (B vs A)
            </h2>
            <div
              className="table-scroll border border-slate-200 rounded-xl"
              tabIndex={0}
              role="region"
              aria-labelledby="compare-table-heading"
            >
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wide">
                    <th className="py-3 px-4 sticky left-0 bg-slate-50 z-10">Metric</th>
                    <th className="py-3 px-4 text-indigo-700">{a.name}</th>
                    <th className="py-3 px-4 text-emerald-700">{b.name}</th>
                    <th className="py-3 px-4 text-right">Delta (B − A)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.metric} className="hover:bg-slate-50/70">
                      <th
                        scope="row"
                        className="py-3 px-4 font-medium text-slate-900 sticky left-0 bg-white"
                      >
                        {r.metric}
                      </th>
                      <td className="py-3 px-4 tabular-nums text-slate-700">
                        {r.valA}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-700">
                        {r.valB}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-600">
                        {r.delta}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Overlaid 24-Hour Traffic Curves (req/s)
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={overlayData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#64748b", fontSize: 11 }}
                    interval={1}
                    axisLine={{ stroke: "#cbd5e1" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#64748b", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip
                    formatter={(value: number, name: string) => [`${value} req/s`, name]}
                    contentStyle={{
                      borderRadius: "10px",
                      borderColor: "#e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Line
                    type="monotone"
                    dataKey="rpsA"
                    name={a.name}
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="rpsB"
                    name={b.name}
                    stroke="#059669"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
