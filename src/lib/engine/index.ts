import {
  RATE_CARD,
  SYSTEM_PARAMETERS,
  type SystemParameters,
} from "@/config/cloudConfig";
import {
  compareIaasTiers,
  computeBreakEven,
  computeMixedPlanForTier,
  computeOnPremiseCost,
  computeStorageAndTransfer,
  selectIaasTier,
} from "./costEngine";
import { simulateElasticity } from "./elasticityEngine";
import { evaluateRecommendation } from "./recommendationRules";
import type { CostOptionBreakdown, EstimateResult, WorkloadInput } from "@/lib/types";

export function runEstimate(
  input: WorkloadInput,
  paramsOverride?: Partial<SystemParameters>
): EstimateResult {
  const params: SystemParameters = {
    ...SYSTEM_PARAMETERS,
    ...paramsOverride,
  };

  const { storageMonthly, transferMonthly } = computeStorageAndTransfer(
    input.storageGb,
    input.dataOutGb
  );

  const iaasTierComparisons = compareIaasTiers(
    input.trafficCurve,
    storageMonthly,
    transferMonthly,
    params
  );

  const selectedIaasSize = selectIaasTier(input.vmSize, iaasTierComparisons);
  const selectedTier = RATE_CARD.iaas[selectedIaasSize];

  const elasticity = simulateElasticity(
    input.trafficCurve,
    selectedTier.capacityRps,
    selectedTier.hourlyRate,
    selectedTier.label,
    params
  );

  const paasElasticity = simulateElasticity(
    input.trafficCurve,
    RATE_CARD.paas.capacityRps,
    RATE_CARD.paas.hourlyRate,
    RATE_CARD.paas.label,
    params
  );

  const mixedPlan = computeMixedPlanForTier(
    input.trafficCurve,
    selectedIaasSize,
    storageMonthly,
    transferMonthly,
    params
  );

  const reservedMonthlyCompute = mixedPlan.pureReservedCompute;
  const saasCompute = input.users * RATE_CARD.saas.monthlyPerUser;

  const onPrem = computeOnPremiseCost(
    elasticity.peakRps,
    storageMonthly,
    transferMonthly,
    params
  );

  const minRps = input.trafficCurve.length > 0 ? Math.min(...input.trafficCurve) : 0;

  const costComparison: CostOptionBreakdown[] = [
    {
      id: "iaas_ondemand",
      label: `On-Demand IaaS (${selectedTier.shortLabel})`,
      shortLabel: "On-Demand IaaS",
      category: "cloud",
      compute: elasticity.monthlyElasticComputeCost,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: elasticity.monthlyElasticComputeCost + storageMonthly + transferMonthly,
      details: `${selectedTier.label} (${selectedTier.specs}, ₹${selectedTier.hourlyRate}/hr, ${selectedTier.capacityRps} req/s) · ${elasticity.elasticDailyInstanceHours * params.daysPerMonth} instance-hrs/mo`,
      meta: {
        vmSize: selectedIaasSize,
        peakInstances: elasticity.peakInstances,
        monthlyInstanceHours: elasticity.elasticDailyInstanceHours * params.daysPerMonth,
      },
    },
    {
      id: "iaas_reserved",
      label: `Reserved IaaS (${selectedTier.shortLabel})`,
      shortLabel: "Reserved IaaS",
      category: "cloud",
      compute: reservedMonthlyCompute,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: reservedMonthlyCompute + storageMonthly + transferMonthly,
      details: `${elasticity.peakInstances} × ${selectedTier.shortLabel} @ ${Math.round(RATE_CARD.reservedDiscount * 100)}% off for all ${params.hoursPerMonth} hrs/mo`,
      meta: {
        vmSize: selectedIaasSize,
        peakInstances: elasticity.peakInstances,
      },
    },
    {
      id: "iaas_mixed",
      label: `Mixed Plan (${mixedPlan.optimalReservedCount}R + ≤${mixedPlan.maxOnDemandCount}OD)`,
      shortLabel: "Mixed IaaS",
      category: "cloud",
      compute: mixedPlan.computeTotal,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: mixedPlan.totalMonthly,
      details: `${mixedPlan.optimalReservedCount} reserved base + on-demand burst on ${selectedTier.shortLabel} (auto-optimized)`,
      meta: {
        vmSize: selectedIaasSize,
        reservedCount: mixedPlan.optimalReservedCount,
        maxOnDemandCount: mixedPlan.maxOnDemandCount,
      },
    },
    {
      id: "paas",
      label: "PaaS App Instances",
      shortLabel: "PaaS",
      category: "cloud",
      compute: paasElasticity.monthlyElasticComputeCost,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: paasElasticity.monthlyElasticComputeCost + storageMonthly + transferMonthly,
      details: `₹${RATE_CARD.paas.hourlyRate}/hr, ${RATE_CARD.paas.capacityRps} req/s · ${paasElasticity.elasticDailyInstanceHours * params.daysPerMonth} instance-hrs/mo`,
      meta: {
        peakInstances: paasElasticity.peakInstances,
      },
    },
    {
      id: "saas",
      label: "SaaS Subscription",
      shortLabel: "SaaS",
      category: "cloud",
      compute: saasCompute,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: saasCompute + storageMonthly + transferMonthly,
      details: `${input.users.toLocaleString("en-IN")} users × ₹${RATE_CARD.saas.monthlyPerUser}/user/mo · Unlimited capacity`,
      meta: {
        users: input.users,
      },
    },
    onPrem.breakdown,
  ];

  const cloudOptions = costComparison.filter((c) => c.category === "cloud");
  const cheapestCloudOption = [...cloudOptions].sort((a, b) => a.total - b.total)[0];
  const cheapestOverallOption = [...costComparison].sort((a, b) => a.total - b.total)[0];

  const breakEven = computeBreakEven(
    onPrem.servers,
    onPrem.upfrontCapex,
    onPrem.monthlyPowerAndUpkeep,
    storageMonthly,
    transferMonthly,
    cheapestCloudOption,
    params
  );

  const recommendation = evaluateRecommendation(
    input,
    costComparison,
    elasticity.peakToAvgRatio
  );

  return {
    parametersUsed: params,
    selectedIaasSize,
    selectedIaasLabel: selectedTier.label,
    iaasTierComparisons,
    trafficStats: {
      peakRps: elasticity.peakRps,
      minRps,
      avgRps: elasticity.avgRps,
      peakToAvgRatio: elasticity.peakToAvgRatio,
    },
    costComparison,
    cheapestCloudOption,
    cheapestOverallOption,
    elasticity,
    paasElasticity,
    mixedPlan,
    breakEven,
    recommendation,
  };
}
