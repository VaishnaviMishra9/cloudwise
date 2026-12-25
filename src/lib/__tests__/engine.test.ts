import { describe, expect, it } from "vitest";
import { RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudConfig";
import {
  computeInstancesNeeded,
  simulateElasticity,
} from "@/lib/engine/elasticityEngine";
import { runEstimate } from "@/lib/engine";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";
import { workloadInputSchema } from "@/lib/validation";

describe("computeInstancesNeeded (Page 1 formula)", () => {
  it("never drops below minInstances even at 0 req/s", () => {
    expect(computeInstancesNeeded(0, 100)).toBe(SYSTEM_PARAMETERS.minInstances);
    expect(computeInstancesNeeded(5, 400)).toBe(SYSTEM_PARAMETERS.minInstances);
  });

  it("applies 70% target utilisation with ceiling rounding", () => {
    // 100 * 0.70 = 70 req/s per VM Small
    expect(computeInstancesNeeded(70, 100)).toBe(1);
    expect(computeInstancesNeeded(71, 100)).toBe(2);
    expect(computeInstancesNeeded(140, 100)).toBe(2);
    expect(computeInstancesNeeded(141, 100)).toBe(3);
  });

  it("respects custom targetUtilisation override (viva live-edit test)", () => {
    expect(
      computeInstancesNeeded(100, 100, {
        ...SYSTEM_PARAMETERS,
        targetUtilisation: 0.5,
      })
    ).toBe(2);
  });
});

describe("simulateElasticity (1-hour scale-up delay & SLA breaches)", () => {
  it("flags SLA breach hour on sudden spike with 1-hour delay", () => {
    const curve = Array(24).fill(50); // 1 VM Small needed
    curve[10] = 280; // 280 / 70 = 4 VM Small needed -> jump of +3
    curve[11] = 280; // ready at hour 11
    curve[12] = 50; // scales down immediately

    const sim = simulateElasticity(
      curve,
      RATE_CARD.iaas.small.capacityRps,
      RATE_CARD.iaas.small.hourlyRate,
      RATE_CARD.iaas.small.label
    );

    expect(sim.peakInstances).toBe(4);
    expect(sim.breachCount).toBe(1);
    expect(sim.breaches[0].hour).toBe(10);
    expect(sim.breaches[0].activeInstances).toBe(1);
    expect(sim.breaches[0].neededInstances).toBe(4);
    expect(sim.breaches[0].shortfallInstances).toBe(3);
    expect(sim.breaches[0].severity).toBe("hard_overload");
    expect(sim.hourlyPoints[11].activeInstances).toBe(4);
    expect(sim.hourlyPoints[11].isBreach).toBe(false);
    expect(sim.hourlyPoints[12].activeInstances).toBe(1);
  });

  it("handles scaleUpDelayHours = 0 with zero breaches", () => {
    const curve = Array(24).fill(50);
    curve[10] = 350;
    const sim = simulateElasticity(curve, 100, 4, "VM Small", {
      ...SYSTEM_PARAMETERS,
      scaleUpDelayHours: 0,
    });
    expect(sim.breachCount).toBe(0);
  });

  it("increases breaches when scaleUpDelayHours = 2", () => {
    const curve = Array(24).fill(50);
    curve[10] = 280;
    curve[11] = 280;
    curve[12] = 280;
    const sim = simulateElasticity(curve, 100, 4, "VM Small", {
      ...SYSTEM_PARAMETERS,
      scaleUpDelayHours: 2,
    });
    expect(sim.breachCount).toBe(2);
    expect(sim.breaches.map((b) => b.hour)).toEqual([10, 11]);
    expect(sim.hourlyPoints[12].activeInstances).toBe(4);
  });

  it("computes over-provisioning waste % and monthly money saved accurately", () => {
    const curve = Array(24).fill(70); // 1 instance
    curve[0] = 280; // 4 instances for 1 hour only
    const sim = simulateElasticity(curve, 100, 4, "VM Small");
    // Fixed: 4 * 24 = 96 instance-hours/day
    // Elastic: 4 + 23 = 27 instance-hours/day
    expect(sim.fixedDailyInstanceHours).toBe(96);
    expect(sim.elasticDailyInstanceHours).toBe(27);
    expect(sim.overProvisioningWastePct).toBeCloseTo(((96 - 27) / 96) * 100, 4);
    expect(sim.moneySavedByScalingMonthly).toBe((96 - 27) * 30 * 4);
  });
});

describe("costEngine, mixedPlan & breakEven", () => {
  it("matches exact ABES Cloud rate card values for a flat workload", () => {
    const res = runEstimate({
      users: 100,
      trafficCurve: Array(24).fill(280), // exactly 1 VM Large @ 70%, 1 On-Prem server
      storageGb: 100,
      dataOutGb: 50,
      needsOsControl: false,
      dataOnCampus: false,
      vmSize: "large",
    });

    const storage = 100 * 2;
    const transfer = 50 * 5;
    const onDemand = res.costComparison.find((c) => c.id === "iaas_ondemand")!;
    const reserved = res.costComparison.find((c) => c.id === "iaas_reserved")!;
    const paas = res.costComparison.find((c) => c.id === "paas")!;
    const saas = res.costComparison.find((c) => c.id === "saas")!;
    const onPrem = res.costComparison.find((c) => c.id === "on_premise")!;

    expect(onDemand.compute).toBe(16 * 720);
    expect(onDemand.storage).toBe(storage);
    expect(onDemand.transfer).toBe(transfer);

    expect(reserved.compute).toBeCloseTo(16 * 0.6 * 720, 2);
    // 280 / (150 * 0.70 = 105) => ceil(2.666) = 3 PaaS instances
    expect(paas.compute).toBe(3 * 6 * 720);
    expect(saas.compute).toBe(100 * 150);
    // On-Prem: 1 server -> 240000 / 36 + 3000
    expect(onPrem.compute).toBeCloseTo(240000 / 36 + 3000, 2);
  });

  it("mixed plan cost is always <= pure On-Demand and <= pure Reserved", () => {
    for (const tpl of WORKLOAD_TEMPLATES) {
      const res = runEstimate(tpl.workload);
      expect(res.mixedPlan.computeTotal).toBeLessThanOrEqual(
        res.mixedPlan.pureOnDemandCompute + 0.001
      );
      expect(res.mixedPlan.computeTotal).toBeLessThanOrEqual(
        res.mixedPlan.pureReservedCompute + 0.001
      );
    }
  });

  it("computes analytical break-even month for steady load", () => {
    const baseInput = {
      users: 500,
      trafficCurve: Array(24).fill(280),
      storageGb: 100,
      dataOutGb: 100,
      needsOsControl: true,
      dataOnCampus: false,
      vmSize: "large" as const,
    };

    const res60 = runEstimate(baseInput);
    const cloudMonthly = res60.breakEven.bestCloudMonthly;
    const onPremRecurring = res60.breakEven.onPremMonthlyRecurring;
    const expectedExact = 240000 / (cloudMonthly - onPremRecurring);
    expect(res60.breakEven.exactBreakEvenMonths).toBeCloseTo(expectedExact, 4);
    // For flat 280 req/s, exact crossover is ~61.4 mo -> outside 60-mo horizon.
    expect(res60.breakEven.breakEvenMonth).toBeNull();

    const res72 = runEstimate(baseInput, { breakEvenHorizonMonths: 72 });
    expect(res72.breakEven.breakEvenMonth).toBe(Math.ceil(expectedExact));
  });
});

describe("recommendationRules (S1-S4 & D1-D4)", () => {
  it("triggers S1 (IaaS) when needsOsControl is true", () => {
    const res = runEstimate(
      WORKLOAD_TEMPLATES.find((t) => t.id === "flash-sale")!.workload
    );
    expect(res.recommendation.serviceModel).toBe("IaaS");
    expect(res.recommendation.serviceRuleId).toBe("S1");
    expect(res.recommendation.deploymentModel).toBe("Public");
    expect(res.recommendation.deploymentRuleId).toBe("D4");
  });

  it("triggers S2 (SaaS) for small team startup tool", () => {
    const res = runEstimate(
      WORKLOAD_TEMPLATES.find((t) => t.id === "startup-saas")!.workload
    );
    expect(res.recommendation.serviceModel).toBe("SaaS");
    expect(res.recommendation.serviceRuleId).toBe("S2");
  });

  it("triggers S3 (PaaS) for bursty workload without OS control", () => {
    const res = runEstimate(
      WORKLOAD_TEMPLATES.find((t) => t.id === "food-delivery")!.workload
    );
    expect(res.recommendation.serviceModel).toBe("PaaS");
    expect(res.recommendation.serviceRuleId).toBe("S3");
  });

  it("triggers S4 (IaaS cost fallback) when steady workload makes IaaS >15% cheaper than PaaS", () => {
    const res = runEstimate(
      WORKLOAD_TEMPLATES.find((t) => t.id === "steady-b2b")!.workload
    );
    expect(res.recommendation.serviceModel).toBe("IaaS");
    expect(res.recommendation.serviceRuleId).toBe("S4");
  });

  it("triggers D1 (Hybrid) when dataOnCampus and bursty/high egress", () => {
    const res = runEstimate(
      WORKLOAD_TEMPLATES.find((t) => t.id === "college-erp")!.workload
    );
    expect(res.recommendation.deploymentModel).toBe("Hybrid");
    expect(res.recommendation.deploymentRuleId).toBe("D1");
  });

  it("triggers D2 (Private) when dataOnCampus and steady with low egress", () => {
    const res = runEstimate({
      users: 200,
      trafficCurve: Array(24).fill(100),
      storageGb: 300,
      dataOutGb: 100,
      needsOsControl: false,
      dataOnCampus: true,
    });
    expect(res.recommendation.deploymentModel).toBe("Private");
    expect(res.recommendation.deploymentRuleId).toBe("D2");
  });

  it("triggers D3 (Community) for incubation consortium", () => {
    const res = runEstimate(
      WORKLOAD_TEMPLATES.find((t) => t.id === "incubation-hub")!.workload
    );
    expect(res.recommendation.deploymentModel).toBe("Community");
    expect(res.recommendation.deploymentRuleId).toBe("D3");
  });
});

describe("workloadInputSchema validation", () => {
  it("rejects curves without 24 hours and negative values", () => {
    const badLength = workloadInputSchema.safeParse({
      users: 100,
      trafficCurve: [10, 20, 30],
      storageGb: 10,
      dataOutGb: 10,
      needsOsControl: false,
      dataOnCampus: false,
    });
    expect(badLength.success).toBe(false);

    const negativeTraffic = workloadInputSchema.safeParse({
      users: 100,
      trafficCurve: Array(24).fill(-5),
      storageGb: 10,
      dataOutGb: 10,
      needsOsControl: false,
      dataOnCampus: false,
    });
    expect(negativeTraffic.success).toBe(false);
  });
});
