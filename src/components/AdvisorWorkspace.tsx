"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Code2,
  FileDown,
  Save,
  TrendingDown,
  AlertTriangle,
  Wallet,
  Cpu,
} from "lucide-react";
import { runEstimate } from "@/lib/engine";
import { DEFAULT_WORKLOAD, WORKLOAD_TEMPLATES } from "@/lib/templates";
import { formatINR, formatPercent } from "@/lib/format";
import { exportScenarioPdf } from "@/lib/pdfExport";
import { workloadInputSchema, formatZodErrors } from "@/lib/validation";
import type { WorkloadInput } from "@/lib/types";
import { WorkloadForm } from "./WorkloadForm";
import { RecommendationCard } from "./RecommendationCard";
import { CostComparisonChart } from "./CostComparisonChart";
import { ElasticityChart } from "./ElasticityChart";
import { MixedPlanCard } from "./MixedPlanCard";
import { BreakEvenChart } from "./BreakEvenChart";
import { SaveScenarioDialog } from "./SaveScenarioDialog";

interface AdvisorWorkspaceProps {
  initialWorkload?: WorkloadInput;
  initialName?: string;
}

export function AdvisorWorkspace({
  initialWorkload,
  initialName,
}: AdvisorWorkspaceProps) {
  const [workload, setWorkload] = useState<WorkloadInput>(
    initialWorkload ?? DEFAULT_WORKLOAD
  );
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(
    initialWorkload ? null : WORKLOAD_TEMPLATES[1].id
  );
  const [saveOpen, setSaveOpen] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const validation = useMemo(
    () => workloadInputSchema.safeParse(workload),
    [workload]
  );

  const errors = useMemo(
    () => (validation.success ? {} : formatZodErrors(validation.error)),
    [validation]
  );

  const estimate = useMemo(() => {
    const safeInput = validation.success ? validation.data : DEFAULT_WORKLOAD;
    return runEstimate(safeInput);
  }, [validation]);

  const handleTemplateSelect = (templateId: string) => {
    const found = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (found) {
      setWorkload(structuredClone(found.workload));
      setActiveTemplateId(found.id);
    }
  };

  const handleWorkloadChange = (next: WorkloadInput) => {
    setWorkload(next);
    setActiveTemplateId(null);
  };

  const handleExportPdf = () => {
    const tplName = activeTemplateId
      ? WORKLOAD_TEMPLATES.find((t) => t.id === activeTemplateId)?.name
      : initialName || "Custom Workload Scenario";
    exportScenarioPdf({
      title: tplName || "CloudWise Scenario",
      workload: validation.success ? validation.data : workload,
      estimate,
    });
  };

  const handleCopyCurl = async () => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    const cmd = `curl -X POST ${origin}/api/estimate -H "Content-Type: application/json" -d '${JSON.stringify(workload)}'`;
    await navigator.clipboard.writeText(cmd);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Service-Model & Cost Advisor
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Model your startup workload on the <strong>ABES Cloud</strong> rate card to
            compare IaaS, PaaS, SaaS, and On-Premise costs with 24-hour elastic scaling.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyCurl}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs"
          >
            {copiedCurl ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Copied cURL
              </>
            ) : (
              <>
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                Copy API cURL
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs"
          >
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => setSaveOpen(true)}
            disabled={!validation.success}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 shadow-xs"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save & Share
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-20">
          <WorkloadForm
            workload={workload}
            onChange={handleWorkloadChange}
            activeTemplateId={activeTemplateId}
            onSelectTemplate={handleTemplateSelect}
            errors={errors}
          />
        </div>

        <div className="lg:col-span-8 space-y-6">
          <RecommendationCard recommendation={estimate.recommendation} />

          {/* KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Wallet className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Lowest Monthly
              </div>
              <p className="text-lg font-bold tabular-nums text-slate-900 mt-1">
                {formatINR(estimate.cheapestOverallOption.total)}
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {estimate.cheapestOverallOption.shortLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <TrendingDown className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                Peak Waste
              </div>
              <p className="text-lg font-bold tabular-nums text-amber-600 mt-1">
                {formatPercent(estimate.elasticity.overProvisioningWastePct)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                if fixed at peak
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Cpu className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                Saved by Scaling
              </div>
              <p className="text-lg font-bold tabular-nums text-emerald-600 mt-1">
                {formatINR(estimate.elasticity.moneySavedByScalingMonthly)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">per month</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <AlertTriangle
                  className={`h-3.5 w-3.5 ${
                    estimate.elasticity.breachCount > 0
                      ? "text-red-600"
                      : "text-emerald-600"
                  }`}
                  aria-hidden="true"
                />
                SLA Breaches
              </div>
              <p
                className={`text-lg font-bold tabular-nums mt-1 ${
                  estimate.elasticity.breachCount > 0
                    ? "text-red-600"
                    : "text-emerald-600"
                }`}
              >
                {estimate.elasticity.breachCount} hr
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {estimate.parametersUsed.scaleUpDelayHours}h scale-up delay
              </p>
            </div>
          </div>

          <CostComparisonChart
            costs={estimate.costComparison}
            cheapestOverallId={estimate.cheapestOverallOption.id}
          />

          <ElasticityChart
            simulation={estimate.elasticity}
            scaleUpDelayHours={estimate.parametersUsed.scaleUpDelayHours}
            targetUtilisation={estimate.parametersUsed.targetUtilisation}
          />

          {/* Bonus Cards */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <MixedPlanCard mixedPlan={estimate.mixedPlan} />
            <BreakEvenChart breakEven={estimate.breakEven} />
          </div>

          {/* IaaS VM Tier Comparison */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">
              IaaS VM Size Sensitivity ({workload.vmSize === "auto" ? "Auto-selected" : "Manual override"}:{" "}
              <span className="text-indigo-700">{estimate.selectedIaasLabel}</span>)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-3">
              Small, Medium, and Large share the same ₹0.04 per req/s-hour rate; only ceiling rounding changes cost.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {estimate.iaasTierComparisons.map((tier) => {
                const isSelected = tier.size === estimate.selectedIaasSize;
                return (
                  <button
                    key={tier.size}
                    type="button"
                    onClick={() => handleWorkloadChange({ ...workload, vmSize: tier.size })}
                    className={`text-left rounded-xl border p-3.5 transition-colors ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500/30"
                        : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {tier.label}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        ₹{tier.hourlyRate}/hr
                      </span>
                    </div>
                    <p className="text-base font-bold tabular-nums text-slate-900 mt-1.5">
                      {formatINR(tier.onDemandCompute)}
                      <span className="text-[11px] font-normal text-slate-500"> /mo OD</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      Mixed: {formatINR(tier.mixedCompute)} ({tier.mixedReservedCount}R) · Peak {tier.peakInstances}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <SaveScenarioDialog
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        workload={workload}
        defaultName={
          activeTemplateId
            ? WORKLOAD_TEMPLATES.find((t) => t.id === activeTemplateId)?.name ?? ""
            : initialName ?? ""
        }
      />
    </div>
  );
}
