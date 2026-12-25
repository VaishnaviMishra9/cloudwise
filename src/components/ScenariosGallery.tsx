"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  GitCompare,
  Plus,
  Search,
  AlertTriangle,
} from "lucide-react";
import type { SavedScenarioWithEstimate } from "@/lib/types";
import { formatINR, formatPercent } from "@/lib/format";

interface ScenariosGalleryProps {
  scenarios: SavedScenarioWithEstimate[];
  dbConfigured: boolean;
}

export function ScenariosGallery({
  scenarios,
  dbConfigured,
}: ScenariosGalleryProps) {
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scenarios;
    return scenarios.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.estimate.recommendation.serviceModel.toLowerCase().includes(q) ||
        s.estimate.recommendation.deploymentModel.toLowerCase().includes(q)
    );
  }, [scenarios, query]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  if (!dbConfigured) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center max-w-2xl mx-auto">
        <AlertTriangle className="h-8 w-8 text-amber-600 mx-auto" aria-hidden="true" />
        <h1 className="text-xl font-bold text-amber-950 mt-3">
          Connect Neon Postgres to Save Scenarios
        </h1>
        <p className="text-sm text-amber-800 mt-2">
          No <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">DATABASE_URL</code>{" "}
          is configured in this environment. Add your free Neon Postgres connection string
          to <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">.env.local</code>{" "}
          (or Vercel Environment Variables) and restart/redeploy.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Back to Advisor
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Saved Scenarios
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Each scenario has its own shareable URL persisted in Neon Postgres. Select any
            two to compare side by side.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedIds.length === 2 && (
            <Link
              href={`/compare?a=${encodeURIComponent(selectedIds[0])}&b=${encodeURIComponent(selectedIds[1])}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
              Compare Selected (2)
            </Link>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Scenario
          </Link>
        </div>
      </div>

      {scenarios.length > 0 && (
        <div className="relative max-w-sm">
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name or model..."
            aria-label="Filter saved scenarios"
            className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      )}

      {scenarios.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-900">
            No saved scenarios yet
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Configure a workload on the Advisor page and click{" "}
            <strong>Save & Share</strong> to create your first shareable URL.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Open Advisor
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => {
            const isSelected = selectedIds.includes(s.id);
            return (
              <article
                key={s.id}
                className={`rounded-2xl border bg-white p-5 shadow-2xs flex flex-col transition-colors ${
                  isSelected
                    ? "border-emerald-500 ring-1 ring-emerald-500/30"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/scenario/${s.id}`}
                    className="text-base font-semibold text-slate-900 hover:text-indigo-700 leading-snug"
                  >
                    {s.name}
                  </Link>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(s.id)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Compare
                  </label>
                </div>

                {s.description && (
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {s.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {s.estimate.recommendation.serviceModel}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {s.estimate.recommendation.deploymentModel}
                  </span>
                  {s.estimate.elasticity.breachCount > 0 && (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                      {s.estimate.elasticity.breachCount} breach
                      {s.estimate.elasticity.breachCount > 1 ? "es" : ""}
                    </span>
                  )}
                </div>

                <dl className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <dt className="text-slate-500">Lowest / mo</dt>
                    <dd className="font-bold tabular-nums text-slate-900 mt-0.5">
                      {formatINR(s.estimate.cheapestOverallOption.total)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Peak Waste</dt>
                    <dd className="font-bold tabular-nums text-amber-600 mt-0.5">
                      {formatPercent(s.estimate.elasticity.overProvisioningWastePct)}
                    </dd>
                  </div>
                </dl>

                <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100">
                  <span className="text-[11px] font-mono text-slate-400">
                    /scenario/{s.id}
                  </span>
                  <Link
                    href={`/scenario/${s.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    Open
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
