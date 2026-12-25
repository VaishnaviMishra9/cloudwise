import Link from "next/link";
import { ArrowRight, Layers, ShieldCheck } from "lucide-react";
import type { RecommendationResult } from "@/lib/types";

interface RecommendationCardProps {
  recommendation: RecommendationResult;
}

const SERVICE_BADGE_STYLES: Record<string, string> = {
  IaaS: "bg-indigo-100 text-indigo-800 ring-indigo-200",
  PaaS: "bg-sky-100 text-sky-800 ring-sky-200",
  SaaS: "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

const DEPLOYMENT_BADGE_STYLES: Record<string, string> = {
  Public: "bg-violet-100 text-violet-800 ring-violet-200",
  Private: "bg-slate-200 text-slate-800 ring-slate-300",
  Hybrid: "bg-amber-100 text-amber-900 ring-amber-200",
  Community: "bg-teal-100 text-teal-800 ring-teal-200",
};

export function RecommendationCard({ recommendation }: RecommendationCardProps) {
  return (
    <section className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white p-5 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-indigo-200 uppercase tracking-wider">
            CloudWise Recommendation
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ring-1 ring-inset ${
                SERVICE_BADGE_STYLES[recommendation.serviceModel] ?? "bg-white text-slate-900"
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              {recommendation.serviceModel}
            </span>
            <span className="text-indigo-200 font-medium text-sm">on</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ring-1 ring-inset ${
                DEPLOYMENT_BADGE_STYLES[recommendation.deploymentModel] ??
                "bg-white text-slate-900"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {recommendation.deploymentModel} Cloud
            </span>
          </div>
        </div>

        <Link
          href="/how-we-decide"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 transition-colors px-3 py-2 rounded-lg self-start sm:self-center shrink-0"
        >
          How we decide
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
        <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
          <p className="text-[11px] font-semibold text-indigo-200 uppercase tracking-wide">
            Service Model · Rule {recommendation.serviceRuleId}
          </p>
          <p className="text-xs sm:text-[13px] text-white/95 mt-1 leading-relaxed">
            {recommendation.serviceReason}
          </p>
        </div>
        <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
          <p className="text-[11px] font-semibold text-indigo-200 uppercase tracking-wide">
            Deployment Model · Rule {recommendation.deploymentRuleId}
          </p>
          <p className="text-xs sm:text-[13px] text-white/95 mt-1 leading-relaxed">
            {recommendation.deploymentReason}
          </p>
        </div>
      </div>
    </section>
  );
}
