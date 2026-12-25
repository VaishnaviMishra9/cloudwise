import { SYSTEM_PARAMETERS, type SystemParameters } from "@/config/cloudConfig";
import { formatHour } from "@/lib/format";
import type {
  ElasticitySimulationResult,
  HourlyElasticityPoint,
  SlaBreachHour,
} from "@/lib/types";

/**
 * Page 1 formula:
 * Instances needed in an hour = ceiling(requests per second / (instance capacity * target utilisation)),
 * never below the minimum.
 */
export function computeInstancesNeeded(
  rps: number,
  capacityRps: number,
  params: SystemParameters = SYSTEM_PARAMETERS
): number {
  if (capacityRps <= 0 || rps <= 0) {
    return params.minInstances;
  }
  const effectiveCapacity = capacityRps * params.targetUtilisation;
  const raw = Math.ceil(rps / effectiveCapacity);
  return Math.max(params.minInstances, raw);
}

/**
 * Simulates elastic autoscaling across a 24-hour traffic curve with a configurable
 * scale-up delay (default: 1 hour). Scaling down is immediate; scaling up launches
 * new instances that begin serving traffic `scaleUpDelayHours` later.
 */
export function simulateElasticity(
  trafficCurve: readonly number[],
  capacityRps: number,
  hourlyRate: number,
  tierLabel: string,
  params: SystemParameters = SYSTEM_PARAMETERS
): ElasticitySimulationResult {
  const delay = Math.max(0, Math.floor(params.scaleUpDelayHours));
  const needed = trafficCurve.map((rps) =>
    computeInstancesNeeded(rps, capacityRps, params)
  );

  const peakRps = trafficCurve.length > 0 ? Math.max(...trafficCurve) : 0;
  const avgRps =
    trafficCurve.length > 0
      ? trafficCurve.reduce((sum, v) => sum + v, 0) / trafficCurve.length
      : 0;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;
  const peakInstances = needed.length > 0 ? Math.max(...needed) : params.minInstances;

  // Map<readyHour, instanceDelta> for in-flight scale-up requests.
  const pending = new Map<number, number>();
  const hourlyPoints: HourlyElasticityPoint[] = [];
  const breaches: SlaBreachHour[] = [];

  let available = needed[0] ?? params.minInstances;
  let elasticDailyInstanceHours = 0;

  for (let h = 0; h < trafficCurve.length; h++) {
    const rps = trafficCurve[h];
    const req = needed[h];

    // Activate any instances whose scale-up delay finishes at hour h.
    if (h > 0 && pending.has(h)) {
      available += pending.get(h) ?? 0;
      pending.delete(h);
    }

    let active: number;

    if (h === 0) {
      // Warm start at hour 0 with steady baseline capacity matching hour 0 demand.
      active = req;
      available = req;
    } else if (req <= available) {
      // Immediate scale-down or steady state.
      active = req;
      available = req;
      pending.clear();
    } else if (delay === 0) {
      // Instant scale-up when delay is configured to 0.
      available = req;
      active = req;
    } else {
      // Scale-up requested now serves traffic starting at h + delay.
      active = available;

      let inFlight = 0;
      for (const delta of pending.values()) {
        inFlight += delta;
      }

      const desiredGap = req - (available + inFlight);
      if (desiredGap > 0) {
        const readyHour = h + delay;
        pending.set(readyHour, (pending.get(readyHour) ?? 0) + desiredGap);
      } else if (desiredGap < 0) {
        // Trim excess future pending launches from furthest hour inward.
        let excess = -desiredGap;
        const sortedHours = Array.from(pending.keys()).sort((a, b) => b - a);
        for (const rh of sortedHours) {
          if (excess <= 0) break;
          const current = pending.get(rh) ?? 0;
          if (current <= excess) {
            pending.delete(rh);
            excess -= current;
          } else {
            pending.set(rh, current - excess);
            excess = 0;
          }
        }
      }
    }

    const targetCapacityRps = active * capacityRps * params.targetUtilisation;
    const hardCapacityRps = active * capacityRps;
    const isBreach = active < req;
    const shortfallInstances = Math.max(0, req - active);

    let breachSeverity: "none" | "target_breach" | "hard_overload" = "none";
    if (isBreach) {
      breachSeverity = rps > hardCapacityRps ? "hard_overload" : "target_breach";
      breaches.push({
        hour: h,
        label: formatHour(h),
        rps,
        neededInstances: req,
        activeInstances: active,
        shortfallInstances,
        targetCapacityRps,
        hardCapacityRps,
        severity: breachSeverity,
      });
    }

    // Billed elastic hours use target instances needed per hour.
    elasticDailyInstanceHours += req;

    hourlyPoints.push({
      hour: h,
      label: formatHour(h),
      rps,
      neededInstances: req,
      activeInstances: active,
      fixedPeakInstances: peakInstances,
      targetCapacityRps,
      hardCapacityRps,
      isBreach,
      breachSeverity,
      shortfallInstances,
      hourlyCostElastic: req * hourlyRate,
      hourlyCostFixed: peakInstances * hourlyRate,
    });
  }

  const fixedDailyInstanceHours = peakInstances * params.hoursPerDay;
  const overProvisioningWastePct =
    fixedDailyInstanceHours > 0
      ? ((fixedDailyInstanceHours - elasticDailyInstanceHours) /
          fixedDailyInstanceHours) *
        100
      : 0;

  const monthlyFixedComputeCost =
    fixedDailyInstanceHours * params.daysPerMonth * hourlyRate;
  const monthlyElasticComputeCost =
    elasticDailyInstanceHours * params.daysPerMonth * hourlyRate;
  const moneySavedByScalingMonthly =
    monthlyFixedComputeCost - monthlyElasticComputeCost;

  return {
    tierLabel,
    capacityRps,
    hourlyRate,
    peakRps,
    avgRps,
    peakToAvgRatio,
    peakInstances,
    minInstances: params.minInstances,
    fixedDailyInstanceHours,
    elasticDailyInstanceHours,
    overProvisioningWastePct,
    monthlyFixedComputeCost,
    monthlyElasticComputeCost,
    moneySavedByScalingMonthly,
    breachCount: breaches.length,
    breaches,
    hourlyPoints,
  };
}
