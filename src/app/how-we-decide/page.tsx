import { IAAS_TIERS, RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudConfig";
import {
  HYBRID_DATA_OUT_GB_THRESHOLD,
  HYBRID_PEAK_TO_AVG_THRESHOLD,
  RECOMMENDATION_RULES,
} from "@/lib/engine/recommendationRules";
import { formatINR } from "@/lib/format";

export const metadata = {
  title: "How We Decide — CloudWise",
};

export default function HowWeDecidePage() {
  const serviceRules = RECOMMENDATION_RULES.filter((r) => r.category === "service");
  const deploymentRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "deployment"
  );

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          How We Decide
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
          Every recommendation rule, formula, and price below is read directly from{" "}
          <code className="font-mono text-xs bg-slate-200/70 px-1.5 py-0.5 rounded">
            src/config/cloudConfig.ts
          </code>{" "}
          and{" "}
          <code className="font-mono text-xs bg-slate-200/70 px-1.5 py-0.5 rounded">
            src/lib/engine/recommendationRules.ts
          </code>
          . Changing a parameter updates the entire app immediately.
        </p>
      </div>

      {/* System Parameters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <h2
          id="params-heading"
          className="text-base font-semibold text-slate-900 mb-3"
        >
          Live System Parameters
        </h2>
        <div
          className="table-scroll border border-slate-200 rounded-xl"
          tabIndex={0}
          role="region"
          aria-labelledby="params-heading"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Parameter</th>
                <th className="py-3 px-4">Active Value</th>
                <th className="py-3 px-4">Effect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                  Target Utilisation
                </th>
                <td className="py-3 px-4 font-mono text-indigo-700 font-semibold">
                  {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}%
                </td>
                <td className="py-3 px-4 text-slate-600 text-xs">
                  Effective instance capacity = rated capacity ×{" "}
                  {SYSTEM_PARAMETERS.targetUtilisation}
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                  Minimum Instances
                </th>
                <td className="py-3 px-4 font-mono text-indigo-700 font-semibold">
                  {SYSTEM_PARAMETERS.minInstances}
                </td>
                <td className="py-3 px-4 text-slate-600 text-xs">
                  At least {SYSTEM_PARAMETERS.minInstances} instance runs at every hour
                  of the day
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                  Scale-Up Delay
                </th>
                <td className="py-3 px-4 font-mono text-indigo-700 font-semibold">
                  {SYSTEM_PARAMETERS.scaleUpDelayHours} hour
                  {SYSTEM_PARAMETERS.scaleUpDelayHours === 1 ? "" : "s"}
                </td>
                <td className="py-3 px-4 text-slate-600 text-xs">
                  Newly launched instances serve traffic starting from hour +{" "}
                  {SYSTEM_PARAMETERS.scaleUpDelayHours}
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                  Billing Month
                </th>
                <td className="py-3 px-4 font-mono text-indigo-700 font-semibold">
                  {SYSTEM_PARAMETERS.daysPerMonth} days ({SYSTEM_PARAMETERS.hoursPerMonth}{" "}
                  hrs)
                </td>
                <td className="py-3 px-4 text-slate-600 text-xs">
                  Daily 24-hour elastic instance-hours × {SYSTEM_PARAMETERS.daysPerMonth}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="mt-4 rounded-xl bg-slate-900 text-slate-100 p-4 font-mono text-xs overflow-x-auto">
          instances_needed(h) = max({SYSTEM_PARAMETERS.minInstances}, ceil(rps(h) ÷
          (capacity × {SYSTEM_PARAMETERS.targetUtilisation})))
        </div>
      </section>

      {/* Service Model Rules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <h2
          id="service-rules-heading"
          className="text-base font-semibold text-slate-900 mb-1"
        >
          Service Model Rules (evaluated top-down)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          First matching rule wins and determines whether CloudWise recommends IaaS,
          PaaS, or SaaS.
        </p>
        <div
          className="table-scroll border border-slate-200 rounded-xl"
          tabIndex={0}
          role="region"
          aria-labelledby="service-rules-heading"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Rule</th>
                <th className="py-3 px-4">Condition</th>
                <th className="py-3 px-4">Outcome</th>
                <th className="py-3 px-4">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {serviceRules.map((rule) => (
                <tr key={rule.id}>
                  <th
                    scope="row"
                    className="py-3 px-4 font-mono font-semibold text-indigo-700"
                  >
                    {rule.id}
                  </th>
                  <td className="py-3 px-4 text-slate-800 text-xs">
                    {rule.conditionSummary}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {rule.outcome}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600 text-xs leading-relaxed">
                    {rule.rationaleTemplate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <h2
          id="deploy-rules-heading"
          className="text-base font-semibold text-slate-900 mb-1"
        >
          Deployment Model Rules (evaluated top-down)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Covers all four deployment models tested in Units 1–3: Public, Private,
          Hybrid, and Community. Thresholds: Hybrid peak-to-average ≥{" "}
          {HYBRID_PEAK_TO_AVG_THRESHOLD.toFixed(1)}× or egress ≥{" "}
          {HYBRID_DATA_OUT_GB_THRESHOLD} GB/mo.
        </p>
        <div
          className="table-scroll border border-slate-200 rounded-xl"
          tabIndex={0}
          role="region"
          aria-labelledby="deploy-rules-heading"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Rule</th>
                <th className="py-3 px-4">Condition</th>
                <th className="py-3 px-4">Outcome</th>
                <th className="py-3 px-4">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deploymentRules.map((rule) => (
                <tr key={rule.id}>
                  <th
                    scope="row"
                    className="py-3 px-4 font-mono font-semibold text-teal-700"
                  >
                    {rule.id}
                  </th>
                  <td className="py-3 px-4 text-slate-800 text-xs">
                    {rule.conditionSummary}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                      {rule.outcome}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600 text-xs leading-relaxed">
                    {rule.rationaleTemplate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <h2
          id="rate-card-heading"
          className="text-base font-semibold text-slate-900 mb-3"
        >
          ABES Cloud Rate Card (Fictional)
        </h2>
        <div
          className="table-scroll border border-slate-200 rounded-xl"
          tabIndex={0}
          role="region"
          aria-labelledby="rate-card-heading"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-4">Option</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {IAAS_TIERS.map((tier) => (
                <tr key={tier.id}>
                  <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                    {tier.label} ({tier.specs})
                  </th>
                  <td className="py-3 px-4 tabular-nums">
                    {formatINR(tier.hourlyRate)} per hour
                  </td>
                  <td className="py-3 px-4 tabular-nums">{tier.capacityRps} req/s</td>
                </tr>
              ))}
              <tr>
                <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                  Reserved IaaS (any size)
                </th>
                <td className="py-3 px-4">
                  {Math.round(RATE_CARD.reservedDiscount * 100)}% off, charged for all{" "}
                  {SYSTEM_PARAMETERS.hoursPerMonth} hours/mo
                </td>
                <td className="py-3 px-4">Same as on-demand</td>
              </tr>
              <tr>
                <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                  {RATE_CARD.paas.label}
                </th>
                <td className="py-3 px-4 tabular-nums">
                  {formatINR(RATE_CARD.paas.hourlyRate)} per hour
                </td>
                <td className="py-3 px-4 tabular-nums">
                  {RATE_CARD.paas.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                  {RATE_CARD.saas.label}
                </th>
                <td className="py-3 px-4 tabular-nums">
                  {formatINR(RATE_CARD.saas.monthlyPerUser)} per user / month
                </td>
                <td className="py-3 px-4">Unlimited</td>
              </tr>
              <tr>
                <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                  {RATE_CARD.onPremise.label}
                </th>
                <td className="py-3 px-4 tabular-nums">
                  {formatINR(RATE_CARD.onPremise.oneTimeCapex)} over{" "}
                  {RATE_CARD.onPremise.amortizationMonths} mo +{" "}
                  {formatINR(RATE_CARD.onPremise.monthlyPowerAndUpkeep)}/mo upkeep
                </td>
                <td className="py-3 px-4 tabular-nums">
                  {RATE_CARD.onPremise.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                  Storage
                </th>
                <td className="py-3 px-4 tabular-nums">
                  {formatINR(RATE_CARD.storagePerGbMonth)} per GB-month
                </td>
                <td className="py-3 px-4">—</td>
              </tr>
              <tr>
                <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                  Data transfer out
                </th>
                <td className="py-3 px-4 tabular-nums">
                  {formatINR(RATE_CARD.dataTransferOutPerGb)} per GB
                </td>
                <td className="py-3 px-4">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
