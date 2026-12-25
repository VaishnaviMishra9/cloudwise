import { formatINR } from "@/lib/format";
import type {
  CostOptionBreakdown,
  DeploymentModel,
  RecommendationResult,
  RecommendationRule,
  ServiceModel,
  WorkloadInput,
} from "@/lib/types";

/**
 * Single source of truth for BOTH the recommendation engine and the
 * /how-we-decide documentation page.
 */
export const RECOMMENDATION_RULES: readonly RecommendationRule[] = [
  {
    id: "S1",
    category: "service",
    priority: 1,
    conditionSummary: "OS-level control needed = Yes",
    outcome: "IaaS",
    rationaleTemplate:
      "Your workload requires OS-level/root access, custom system packages, or kernel tuning, so Virtual Machines (IaaS) are required.",
  },
  {
    id: "S2",
    category: "service",
    priority: 2,
    conditionSummary:
      "OS-level control = No, and SaaS monthly cost <= PaaS and <= best IaaS (On-Demand / Reserved)",
    outcome: "SaaS",
    rationaleTemplate:
      "Without OS-level control requirements, SaaS is the lowest-cost option and eliminates infrastructure management.",
  },
  {
    id: "S3",
    category: "service",
    priority: 3,
    conditionSummary:
      "OS-level control = No, and PaaS monthly cost <= 115% of best IaaS (On-Demand / Reserved)",
    outcome: "PaaS",
    rationaleTemplate:
      "Without OS-level control requirements, managed PaaS keeps operational overhead low while staying within 15% of raw IaaS pricing.",
  },
  {
    id: "S4",
    category: "service",
    priority: 4,
    conditionSummary:
      "OS-level control = No, and best IaaS is more than 15% cheaper than PaaS (fallback)",
    outcome: "IaaS",
    rationaleTemplate:
      "Even without OS-level control, your steady or large-scale demand makes IaaS more than 15% cheaper than PaaS.",
  },
  {
    id: "D1",
    category: "deployment",
    priority: 1,
    conditionSummary:
      "Data must stay on campus = Yes, and (Peak-to-Average traffic ratio >= 2.0 OR Data transfer out >= 500 GB/month)",
    outcome: "Hybrid",
    rationaleTemplate:
      "Sensitive data stays on campus (private) while bursty peaks or high outbound traffic overflow economically to public cloud.",
  },
  {
    id: "D2",
    category: "deployment",
    priority: 2,
    conditionSummary:
      "Data must stay on campus = Yes (steady load, < 500 GB/month outbound)",
    outcome: "Private",
    rationaleTemplate:
      "On-campus data residency combined with predictable traffic and modest outbound transfer fits a dedicated private cloud or on-premise cluster.",
  },
  {
    id: "D3",
    category: "deployment",
    priority: 3,
    conditionSummary:
      "Data must stay on campus = No, and Shared community consortium = Yes",
    outcome: "Community",
    rationaleTemplate:
      "A community cloud shares infrastructure, compliance, and cost across partner organisations (such as ABES incubation startups or partner colleges).",
  },
  {
    id: "D4",
    category: "deployment",
    priority: 4,
    conditionSummary: "Default (no on-campus or consortium constraint)",
    outcome: "Public",
    rationaleTemplate:
      "With no residency or consortium restrictions, Public cloud maximizes elasticity, pay-as-you-go savings, and speed to launch.",
  },
];

export const HYBRID_PEAK_TO_AVG_THRESHOLD = 2.0;
export const HYBRID_DATA_OUT_GB_THRESHOLD = 500;
export const PAAS_COST_TOLERANCE_MULTIPLIER = 1.15;

export function evaluateRecommendation(
  input: WorkloadInput,
  costs: readonly CostOptionBreakdown[],
  peakToAvgRatio: number
): RecommendationResult {
  const getCost = (id: CostOptionBreakdown["id"]) =>
    costs.find((c) => c.id === id)?.total ?? Infinity;

  const iaasOnDemand = getCost("iaas_ondemand");
  const iaasReserved = getCost("iaas_reserved");
  const paasCost = getCost("paas");
  const saasCost = getCost("saas");
  const iaasBest = Math.min(iaasOnDemand, iaasReserved);

  let serviceModel: ServiceModel;
  let serviceRuleId: string;
  let serviceReason: string;

  if (input.needsOsControl) {
    serviceModel = "IaaS";
    serviceRuleId = "S1";
    serviceReason = `Rule S1 matched: You indicated OS-level control is required, so IaaS VMs are necessary (estimated ${formatINR(iaasBest)}/mo best pure IaaS vs ${formatINR(paasCost)}/mo PaaS).`;
  } else if (saasCost <= paasCost && saasCost <= iaasBest) {
    serviceModel = "SaaS";
    serviceRuleId = "S2";
    serviceReason = `Rule S2 matched: No OS control is needed and SaaS (${formatINR(saasCost)}/mo for ${input.users.toLocaleString("en-IN")} users) is cheaper than both PaaS (${formatINR(paasCost)}/mo) and best IaaS (${formatINR(iaasBest)}/mo).`;
  } else if (paasCost <= iaasBest * PAAS_COST_TOLERANCE_MULTIPLIER) {
    serviceModel = "PaaS";
    serviceRuleId = "S3";
    const diffPct =
      iaasBest > 0 ? (((paasCost - iaasBest) / iaasBest) * 100).toFixed(1) : "0.0";
    serviceReason = `Rule S3 matched: No OS control is needed and PaaS (${formatINR(paasCost)}/mo) reduces ops work while staying ${Number(diffPct) <= 0 ? `${Math.abs(Number(diffPct))}% below` : `within ${diffPct}% of`} best IaaS (${formatINR(iaasBest)}/mo).`;
  } else {
    serviceModel = "IaaS";
    serviceRuleId = "S4";
    const savingPct =
      paasCost > 0 ? (((paasCost - iaasBest) / paasCost) * 100).toFixed(1) : "0.0";
    serviceReason = `Rule S4 matched: Even without OS control, IaaS (${formatINR(iaasBest)}/mo) saves ${savingPct}% compared to PaaS (${formatINR(paasCost)}/mo) for your traffic profile.`;
  }

  let deploymentModel: DeploymentModel;
  let deploymentRuleId: string;
  let deploymentReason: string;

  if (
    input.dataOnCampus &&
    (peakToAvgRatio >= HYBRID_PEAK_TO_AVG_THRESHOLD ||
      input.dataOutGb >= HYBRID_DATA_OUT_GB_THRESHOLD)
  ) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "D1";
    const triggers: string[] = [];
    if (peakToAvgRatio >= HYBRID_PEAK_TO_AVG_THRESHOLD) {
      triggers.push(`bursty traffic (${peakToAvgRatio.toFixed(2)}× peak-to-average)`);
    }
    if (input.dataOutGb >= HYBRID_DATA_OUT_GB_THRESHOLD) {
      triggers.push(`high outbound transfer (${input.dataOutGb} GB/mo)`);
    }
    deploymentReason = `Rule D1 matched: Sensitive data stays on campus, while ${triggers.join(" and ")} benefit from bursting compute onto public cloud.`;
  } else if (input.dataOnCampus) {
    deploymentModel = "Private";
    deploymentRuleId = "D2";
    deploymentReason = `Rule D2 matched: Data must remain on campus and traffic is relatively steady (${peakToAvgRatio.toFixed(2)}× peak-to-average, ${input.dataOutGb} GB/mo out), fitting a dedicated private cloud.`;
  } else if (input.isSharedCommunity) {
    deploymentModel = "Community";
    deploymentRuleId = "D3";
    deploymentReason = `Rule D3 matched: No on-campus residency lock-in is required and this workload is shared across partner organisations, making a Community cloud ideal for pooling cost and governance.`;
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "D4";
    deploymentReason = `Rule D4 matched: No on-campus residency or consortium requirement applies, so Public cloud offers the best elasticity and pay-as-you-go economics.`;
  }

  return {
    serviceModel,
    serviceRuleId,
    serviceReason,
    deploymentModel,
    deploymentRuleId,
    deploymentReason,
    summary: `Recommended: ${serviceModel} on ${deploymentModel} Cloud`,
  };
}
