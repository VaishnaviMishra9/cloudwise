import {
  IAAS_TIERS,
  RATE_CARD,
  SYSTEM_PARAMETERS,
  type IaasSizeId,
  type SystemParameters,
} from "@/config/cloudConfig";
import { computeInstancesNeeded, simulateElasticity } from "./elasticityEngine";
import type {
  BreakEvenPoint,
  BreakEvenResult,
  CostOptionBreakdown,
  IaasTierComparison,
  MixedPlanPoint,
  MixedPlanResult,
  WorkloadInput,
} from "@/lib/types";

export function computeMixedPlanForTier(
  trafficCurve: readonly number[],
  size: IaasSizeId,
  storageMonthly: number,
  transferMonthly: number,
  params: SystemParameters = SYSTEM_PARAMETERS
): MixedPlanResult {
  const tier = RATE_CARD.iaas[size];
  const needed = trafficCurve.map((rps) =>
    computeInstancesNeeded(rps, tier.capacityRps, params)
  );
  const peakInstances = needed.length > 0 ? Math.max(...needed) : params.minInstances;
  const reservedHourlyRate = tier.hourlyRate * (1 - RATE_CARD.reservedDiscount);

  const pureOnDemandCompute =
    needed.reduce((sum, n) => sum + n, 0) * params.daysPerMonth * tier.hourlyRate;
  const pureReservedCompute =
    peakInstances * params.hoursPerMonth * reservedHourlyRate;

  const curve: MixedPlanPoint[] = [];
  let best: MixedPlanPoint | null = null;

  for (let r = 0; r <= peakInstances; r++) {
    const reservedMonthly = r * params.hoursPerMonth * reservedHourlyRate;
    const onDemandDailyHours = needed.reduce((sum, n) => sum + Math.max(0, n - r), 0);
    const onDemandMonthly = onDemandDailyHours * params.daysPerMonth * tier.hourlyRate;
    const computeTotal = reservedMonthly + onDemandMonthly;
    const totalMonthly = computeTotal + storageMonthly + transferMonthly;

    const point: MixedPlanPoint = {
      reservedCount: r,
      reservedMonthly,
      onDemandMonthly,
      computeTotal,
      totalMonthly,
    };
    curve.push(point);

    if (!best || point.computeTotal < best.computeTotal) {
      best = point;
    }
  }

  const optimal = best ?? {
    reservedCount: 0,
    reservedMonthly: 0,
    onDemandMonthly: pureOnDemandCompute,
    computeTotal: pureOnDemandCompute,
    totalMonthly: pureOnDemandCompute + storageMonthly + transferMonthly,
  };

  return {
    vmSize: size,
    vmLabel: tier.label,
    peakInstances,
    optimalReservedCount: optimal.reservedCount,
    maxOnDemandCount: Math.max(0, peakInstances - optimal.reservedCount),
    reservedMonthly: optimal.reservedMonthly,
    onDemandMonthly: optimal.onDemandMonthly,
    computeTotal: optimal.computeTotal,
    storageMonthly,
    transferMonthly,
    totalMonthly: optimal.totalMonthly,
    pureOnDemandCompute,
    pureReservedCompute,
    savingsVsOnDemandMonthly: pureOnDemandCompute - optimal.computeTotal,
    savingsVsReservedMonthly: pureReservedCompute - optimal.computeTotal,
    curve,
  };
}

export function compareIaasTiers(
  trafficCurve: readonly number[],
  storageMonthly: number,
  transferMonthly: number,
  params: SystemParameters = SYSTEM_PARAMETERS
): IaasTierComparison[] {
  return IAAS_TIERS.map((tier) => {
    const elasticity = simulateElasticity(
      trafficCurve,
      tier.capacityRps,
      tier.hourlyRate,
      tier.label,
      params
    );
    const mixed = computeMixedPlanForTier(
      trafficCurve,
      tier.id,
      storageMonthly,
      transferMonthly,
      params
    );

    return {
      size: tier.id,
      label: tier.label,
      hourlyRate: tier.hourlyRate,
      capacityRps: tier.capacityRps,
      peakInstances: elasticity.peakInstances,
      onDemandCompute: elasticity.monthlyElasticComputeCost,
      reservedCompute: mixed.pureReservedCompute,
      mixedCompute: mixed.computeTotal,
      mixedReservedCount: mixed.optimalReservedCount,
      overProvisioningWastePct: elasticity.overProvisioningWastePct,
    };
  });
}

export function selectIaasTier(
  requested: WorkloadInput["vmSize"],
  tierComparisons: readonly IaasTierComparison[]
): IaasSizeId {
  if (requested && requested !== "auto") {
    return requested;
  }
  const best = [...tierComparisons].sort(
    (a, b) => a.onDemandCompute - b.onDemandCompute || a.capacityRps - b.capacityRps
  )[0];
  return best?.size ?? "small";
}

export function computeOnPremiseCost(
  peakRps: number,
  storageMonthly: number,
  transferMonthly: number,
  params: SystemParameters = SYSTEM_PARAMETERS
): {
  servers: number;
  upfrontCapex: number;
  monthlyAmortizedCapex: number;
  monthlyPowerAndUpkeep: number;
  computeMonthly: number;
  breakdown: CostOptionBreakdown;
} {
  const servers = computeInstancesNeeded(
    peakRps,
    RATE_CARD.onPremise.capacityRps,
    params
  );
  const upfrontCapex = servers * RATE_CARD.onPremise.oneTimeCapex;
  const monthlyAmortizedCapex = upfrontCapex / params.onPremAmortizationMonths;
  const monthlyPowerAndUpkeep = servers * RATE_CARD.onPremise.monthlyPowerAndUpkeep;
  const computeMonthly = monthlyAmortizedCapex + monthlyPowerAndUpkeep;

  return {
    servers,
    upfrontCapex,
    monthlyAmortizedCapex,
    monthlyPowerAndUpkeep,
    computeMonthly,
    breakdown: {
      id: "on_premise",
      label: "On-Premise Server",
      shortLabel: "On-Premise",
      category: "on_premise",
      compute: computeMonthly,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: computeMonthly + storageMonthly + transferMonthly,
      details: `${servers} server(s) (= VM Large, 400 req/s) · amortized over ${params.onPremAmortizationMonths} mo + upkeep`,
      meta: {
        servers,
        upfrontCapex,
        monthlyAmortizedCapex,
        monthlyPowerAndUpkeep,
      },
    },
  };
}

export function computeBreakEven(
  onPremServers: number,
  onPremUpfrontCapex: number,
  onPremMonthlyPowerAndUpkeep: number,
  storageMonthly: number,
  transferMonthly: number,
  bestCloud: CostOptionBreakdown,
  params: SystemParameters = SYSTEM_PARAMETERS
): BreakEvenResult {
  const horizonMonths = params.breakEvenHorizonMonths;
  const onPremMonthlyRecurring =
    onPremMonthlyPowerAndUpkeep + storageMonthly + transferMonthly;
  const amortizedMonthlyTotal =
    onPremUpfrontCapex / params.onPremAmortizationMonths + onPremMonthlyRecurring;

  const points: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let month = 0; month <= horizonMonths; month++) {
    const onPremCumulative = onPremUpfrontCapex + month * onPremMonthlyRecurring;
    const bestCloudCumulative = month * bestCloud.total;
    const onPremAmortizedCumulative = month * amortizedMonthlyTotal;

    points.push({
      month,
      onPremCumulative,
      bestCloudCumulative,
      onPremAmortizedCumulative,
    });

    if (breakEvenMonth === null && month >= 1 && onPremCumulative <= bestCloudCumulative) {
      breakEvenMonth = month;
    }
  }

  const monthlySavingsAfterCapex = bestCloud.total - onPremMonthlyRecurring;
  const exactBreakEvenMonths =
    monthlySavingsAfterCapex > 0
      ? onPremUpfrontCapex / monthlySavingsAfterCapex
      : null;

  return {
    onPremServers,
    onPremUpfrontCapex,
    onPremMonthlyRecurring,
    bestCloudId: bestCloud.id,
    bestCloudLabel: bestCloud.label,
    bestCloudMonthly: bestCloud.total,
    breakEvenMonth,
    exactBreakEvenMonths,
    horizonMonths,
    points,
  };
}

export function computeStorageAndTransfer(
  storageGb: number,
  dataOutGb: number
): { storageMonthly: number; transferMonthly: number } {
  return {
    storageMonthly: storageGb * RATE_CARD.storagePerGbMonth,
    transferMonthly: dataOutGb * RATE_CARD.dataTransferOutPerGb,
  };
}
