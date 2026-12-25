"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  FileDown,
  GitCompare,
  PencilLine,
} from "lucide-react";
import type { SavedScenarioWithEstimate } from "@/lib/types";
import { exportScenarioPdf } from "@/lib/pdfExport";
import { RecommendationCard } from "./RecommendationCard";
import { CostComparisonChart } from "./CostComparisonChart";
import { ElasticityChart } from "./ElasticityChart";
import { MixedPlanCard } from "./MixedPlanCard";
import { BreakEvenChart } from "./BreakEvenChart";

interface ScenarioReportViewProps {
  scenario: SavedScenarioWithEstimate;
}

export function ScenarioReportView({ scenario }: ScenarioReportViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = () => {
    exportScenarioPdf({
      title: scenario.name,
      description: scenario.description,
      workload: scenario.input,
      estimate: scenario.estimate,
      shareUrl:
        typeof window !== "undefined"
          ? window.location.href
          : `/scenario/${scenario.id}`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All saved scenarios
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {scenario.name}
          </h1>
          {scenario.description && (
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              {scenario.description}
            </p>
          )}
          <p className="text-xs text-slate-400 mt-1.5 font-mono">
            ID: {scenario.id} · Saved{" "}
            {new Date(scenario.createdAt).toLocaleString("en-IN")} · Re-computed live
            from cloudConfig.ts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Link Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Share URL
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            Export PDF
          </button>
          <Link
            href={`/compare?a=${encodeURIComponent(scenario.id)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
            Compare
          </Link>
          <Link
            href={`/?load=${encodeURIComponent(scenario.id)}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
            Load in Advisor
          </Link>
        </div>
      </div>

      {/* Workload input snapshot */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Users", value: scenario.input.users.toLocaleString("en-IN") },
          { label: "Storage", value: `${scenario.input.storageGb} GB` },
          { label: "Data Out", value: `${scenario.input.dataOutGb} GB/mo` },
          {
            label: "Peak Traffic",
            value: `${scenario.estimate.trafficStats.peakRps} req/s`,
          },
          {
            label: "OS Control",
            value: scenario.input.needsOsControl ? "Required" : "Not needed",
          },
          {
            label: "On Campus",
            value: scenario.input.dataOnCampus ? "Yes" : "No",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
          >
            <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
            <p className="text-sm font-semibold tabular-nums text-slate-900 mt-0.5">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <RecommendationCard recommendation={scenario.estimate.recommendation} />

      <CostComparisonChart
        costs={scenario.estimate.costComparison}
        cheapestOverallId={scenario.estimate.cheapestOverallOption.id}
      />

      <ElasticityChart
        simulation={scenario.estimate.elasticity}
        scaleUpDelayHours={scenario.estimate.parametersUsed.scaleUpDelayHours}
        targetUtilisation={scenario.estimate.parametersUsed.targetUtilisation}
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <MixedPlanCard mixedPlan={scenario.estimate.mixedPlan} />
        <BreakEvenChart breakEven={scenario.estimate.breakEven} />
      </div>
    </div>
  );
}
