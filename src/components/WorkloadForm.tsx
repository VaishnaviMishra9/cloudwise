"use client";

import type { VmSizeOption, WorkloadInput } from "@/lib/types";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";
import { TrafficCurveEditor } from "./TrafficCurveEditor";

interface WorkloadFormProps {
  workload: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
  activeTemplateId?: string | null;
  onSelectTemplate: (templateId: string) => void;
  errors?: Record<string, string>;
}

export function WorkloadForm({
  workload,
  onChange,
  activeTemplateId,
  onSelectTemplate,
  errors = {},
}: WorkloadFormProps) {
  const updateField = <K extends keyof WorkloadInput>(
    key: K,
    value: WorkloadInput[K]
  ) => {
    onChange({ ...workload, [key]: value });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          Workload Configuration
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Pick a template or customize your traffic, storage, and compliance needs.
        </p>
      </div>

      {/* Templates */}
      <div className="space-y-2">
        <span className="text-xs font-semibold text-slate-700">Quick Templates</span>
        <div className="flex flex-wrap gap-1.5">
          {WORKLOAD_TEMPLATES.map((tpl) => {
            const active = activeTemplateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl.id)}
                title={tpl.tagline}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {tpl.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Core numeric inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="block">
          <span className="text-xs font-semibold text-slate-700">Users</span>
          <input
            type="number"
            min={1}
            max={1000000}
            step={1}
            value={workload.users}
            onChange={(e) => {
              const v = Math.floor(Number(e.target.value));
              updateField("users", Number.isFinite(v) && v >= 1 ? v : 1);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.users && (
            <span className="text-[11px] text-red-600 mt-1 block">{errors.users}</span>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-slate-700">IaaS VM Size</span>
          <select
            value={workload.vmSize ?? "auto"}
            onChange={(e) => updateField("vmSize", e.target.value as VmSizeOption)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="auto">Auto (cheapest fit)</option>
            <option value="small">Small (100 req/s · ₹4/hr)</option>
            <option value="medium">Medium (200 req/s · ₹8/hr)</option>
            <option value="large">Large (400 req/s · ₹16/hr)</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-slate-700">Storage (GB)</span>
          <input
            type="number"
            min={0}
            max={1000000}
            step={1}
            value={workload.storageGb}
            onChange={(e) => {
              const v = Number(e.target.value);
              updateField("storageGb", Number.isFinite(v) && v >= 0 ? v : 0);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.storageGb && (
            <span className="text-[11px] text-red-600 mt-1 block">{errors.storageGb}</span>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-slate-700">
            Data Transfer Out (GB/mo)
          </span>
          <input
            type="number"
            min={0}
            max={1000000}
            step={1}
            value={workload.dataOutGb}
            onChange={(e) => {
              const v = Number(e.target.value);
              updateField("dataOutGb", Number.isFinite(v) && v >= 0 ? v : 0);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.dataOutGb && (
            <span className="text-[11px] text-red-600 mt-1 block">{errors.dataOutGb}</span>
          )}
        </label>
      </div>

      {/* Requirement toggles */}
      <fieldset className="space-y-2.5 pt-1 border-t border-slate-100">
        <legend className="text-xs font-semibold text-slate-700 pt-2">
          Control & Compliance
        </legend>

        <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="checkbox"
            checked={workload.needsOsControl}
            onChange={(e) => updateField("needsOsControl", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="leading-snug">
            <span className="block text-xs font-semibold text-slate-900">
              OS-level control needed
            </span>
            <span className="block text-[11px] text-slate-500">
              Requires root/SSH access, custom kernel, or legacy runtime (favors IaaS).
            </span>
          </span>
        </label>

        <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="checkbox"
            checked={workload.dataOnCampus}
            onChange={(e) => updateField("dataOnCampus", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="leading-snug">
            <span className="block text-xs font-semibold text-slate-900">
              Data must stay on campus
            </span>
            <span className="block text-[11px] text-slate-500">
              Strict residency policy (routes recommendation to Private or Hybrid).
            </span>
          </span>
        </label>

        <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer hover:bg-slate-50 transition-colors">
          <input
            type="checkbox"
            checked={Boolean(workload.isSharedCommunity)}
            onChange={(e) => updateField("isSharedCommunity", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="leading-snug">
            <span className="block text-xs font-semibold text-slate-900">
              Shared community consortium
            </span>
            <span className="block text-[11px] text-slate-500">
              Optional: shared across partner colleges or incubation startups (Community).
            </span>
          </span>
        </label>
      </fieldset>

      <div className="pt-2 border-t border-slate-100">
        <TrafficCurveEditor
          curve={workload.trafficCurve}
          onChange={(next) => updateField("trafficCurve", next)}
          error={errors.trafficCurve}
        />
      </div>
    </div>
  );
}
