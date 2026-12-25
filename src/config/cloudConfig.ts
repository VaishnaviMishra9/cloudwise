/**
 * Single source of truth for CloudWise system parameters, the fictional
 * ABES Cloud rate card, and hackathon submission metadata.
 *
 * All simulation engines, API routes, UI views, and the /how-we-decide page
 * read directly from this file so changing a parameter here updates everything.
 */

export const SYSTEM_PARAMETERS = {
  /** Target utilisation per instance (70%) */
  targetUtilisation: 0.7,
  /** Minimum running instances at every hour */
  minInstances: 1,
  /** Scale-up delay in hours: a new instance serves traffic only from the next hour */
  scaleUpDelayHours: 1,
  /** Simulation window */
  hoursPerDay: 24,
  daysPerMonth: 30,
  hoursPerMonth: 720,
  /** On-premise amortization period and break-even chart horizon */
  onPremAmortizationMonths: 36,
  breakEvenHorizonMonths: 60,
} as const;

export type IaasSizeId = "small" | "medium" | "large";

export interface IaasTierSpec {
  readonly id: IaasSizeId;
  readonly label: string;
  readonly shortLabel: string;
  readonly specs: string;
  readonly hourlyRate: number;
  readonly capacityRps: number;
}

export const RATE_CARD = {
  currency: "INR",
  currencySymbol: "₹",
  iaas: {
    small: {
      id: "small",
      label: "IaaS VM Small",
      shortLabel: "VM Small",
      specs: "2 vCPU, 4 GB",
      hourlyRate: 4,
      capacityRps: 100,
    },
    medium: {
      id: "medium",
      label: "IaaS VM Medium",
      shortLabel: "VM Medium",
      specs: "4 vCPU, 8 GB",
      hourlyRate: 8,
      capacityRps: 200,
    },
    large: {
      id: "large",
      label: "IaaS VM Large",
      shortLabel: "VM Large",
      specs: "8 vCPU, 16 GB",
      hourlyRate: 16,
      capacityRps: 400,
    },
  } satisfies Record<IaasSizeId, IaasTierSpec>,
  /** Reserved IaaS discount applied across all 720 hours of the month (40% off) */
  reservedDiscount: 0.4,
  paas: {
    label: "PaaS App Instance",
    hourlyRate: 6,
    capacityRps: 150,
  },
  saas: {
    label: "SaaS Subscription",
    monthlyPerUser: 150,
  },
  onPremise: {
    label: "On-Premise Server (= VM Large)",
    oneTimeCapex: 240_000,
    amortizationMonths: 36,
    monthlyPowerAndUpkeep: 3_000,
    capacityRps: 400,
  },
  /** Storage cost per GB per month */
  storagePerGbMonth: 2,
  /** Outbound data transfer cost per GB */
  dataTransferOutPerGb: 5,
} as const;

export const IAAS_TIERS: readonly IaasTierSpec[] = [
  RATE_CARD.iaas.small,
  RATE_CARD.iaas.medium,
  RATE_CARD.iaas.large,
];

export const HACKATHON_META = {
  problemNumber: 2,
  problemName: "CloudWise",
  studentName: "YOUR_FULL_NAME",
  studentSection: "YOUR_SECTION",
  rollNo: process.env.STUDENT_ROLL_NO || "REPLACE_WITH_ROLL_NO",
} as const;

export type SystemParameters = {
  targetUtilisation: number;
  minInstances: number;
  scaleUpDelayHours: number;
  hoursPerDay: number;
  daysPerMonth: number;
  hoursPerMonth: number;
  onPremAmortizationMonths: number;
  breakEvenHorizonMonths: number;
};
