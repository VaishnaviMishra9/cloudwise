"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CostOptionBreakdown } from "@/lib/types";
import { formatCompactINR, formatINR } from "@/lib/format";

interface CostComparisonChartProps {
  costs: CostOptionBreakdown[];
  cheapestOverallId: string;
}

export function CostComparisonChart({
  costs,
  cheapestOverallId,
}: CostComparisonChartProps) {
  const chartData = costs.map((c) => ({
    name: c.shortLabel,
    Compute: Math.round(c.compute),
    Storage: Math.round(c.storage),
    "Transfer Out": Math.round(c.transfer),
    total: Math.round(c.total),
  }));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
        <div>
          <h2 id="cost-table-heading" className="text-base font-semibold text-slate-900">
            30-Day Monthly Cost Comparison
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compute, storage (₹2/GB-mo), and data transfer out (₹5/GB) shown separately.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full self-start sm:self-auto">
          All amounts in INR (₹)
        </span>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 8, right: 12, left: 4, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: "#475569", fontSize: 11 }}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
              interval={0}
              angle={-12}
              textAnchor="end"
              height={46}
            />
            <YAxis
              tickFormatter={(v) => formatCompactINR(Number(v))}
              tick={{ fill: "#64748b", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={66}
            />
            <Tooltip
              formatter={(value: number, name: string) => [formatINR(value), name]}
              contentStyle={{
                borderRadius: "12px",
                borderColor: "#e2e8f0",
                boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.1)",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
            <Bar dataKey="Compute" stackId="a" fill="#4f46e5" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Storage" stackId="a" fill="#0ea5e9" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Transfer Out" stackId="a" fill="#f59e0b" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div
        className="table-scroll mt-5 border border-slate-200 rounded-xl"
        tabIndex={0}
        role="region"
        aria-labelledby="cost-table-heading"
      >
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wide">
              <th className="py-3 px-4 sticky left-0 bg-slate-50 z-10">Option</th>
              <th className="py-3 px-3 text-right">Compute</th>
              <th className="py-3 px-3 text-right">Storage</th>
              <th className="py-3 px-3 text-right">Transfer</th>
              <th className="py-3 px-4 text-right">Total / mo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {costs.map((item) => {
              const isCheapest = item.id === cheapestOverallId;
              return (
                <tr
                  key={item.id}
                  className={isCheapest ? "bg-emerald-50/60" : "hover:bg-slate-50/70"}
                >
                  <th
                    scope="row"
                    className={`py-3 px-4 font-medium text-slate-900 sticky left-0 ${
                      isCheapest ? "bg-emerald-50/90" : "bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>{item.label}</span>
                      {isCheapest && (
                        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          Lowest
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-normal text-slate-500 mt-0.5">
                      {item.details}
                    </p>
                  </th>
                  <td className="py-3 px-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                    {formatINR(item.compute)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                    {formatINR(item.storage)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                    {formatINR(item.transfer)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatINR(item.total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
