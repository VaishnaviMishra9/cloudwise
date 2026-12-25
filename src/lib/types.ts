import type { IaasSizeId, SystemParameters } from "@/config/cloudConfig";

export type VmSizeOption = IaasSizeId | "auto";
export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface WorkloadInput {
  users: number;
  /** 24 hourly traffic values in requests per second (index 0 = 00:00, index 23 = 23:00) */
  trafficCurve: number[];
  storageGb: number;
  dataOutGb: number;
  needsOsControl: boolean;
  dataOnCampus: boolean;
  /** Optional flag demonstrating the Community deployment model (e.g., shared across ABES partner startups) */
  isSharedCommunity?: boolean;
  /** Optional VM size override; defaults to "auto" (cheapest IaaS tier for the traffic curve) */
  vmSize?: VmSizeOption;
}

export type CostOptionId =
  | "iaas_ondemand"
  | "iaas_reserved"
  | "iaas_mixed"
  | "paas"
  | "saas"
  | "on_premise";

export interface CostOptionBreakdown {
  id: CostOptionId;
  label: string;
  shortLabel: string;
  category: "cloud" | "on_premise";
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  details: string;
  meta?: Record<string, number | string>;
}

export interface HourlyElasticityPoint {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  activeInstances: number;
  fixedPeakInstances: number;
  targetCapacityRps: number;
  hardCapacityRps: number;
  isBreach: boolean;
  breachSeverity: "none" | "target_breach" | "hard_overload";
  shortfallInstances: number;
  hourlyCostElastic: number;
  hourlyCostFixed: number;
}

export interface SlaBreachHour {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  activeInstances: number;
  shortfallInstances: number;
  targetCapacityRps: number;
  hardCapacityRps: number;
  severity: "target_breach" | "hard_overload";
}

export interface ElasticitySimulationResult {
  tierLabel: string;
  capacityRps: number;
  hourlyRate: number;
  peakRps: number;
  avgRps: number;
  peakToAvgRatio: number;
  peakInstances: number;
  minInstances: number;
  fixedDailyInstanceHours: number;
  elasticDailyInstanceHours: number;
  overProvisioningWastePct: number;
  monthlyFixedComputeCost: number;
  monthlyElasticComputeCost: number;
  moneySavedByScalingMonthly: number;
  breachCount: number;
  breaches: SlaBreachHour[];
  hourlyPoints: HourlyElasticityPoint[];
}

export interface MixedPlanPoint {
  reservedCount: number;
  reservedMonthly: number;
  onDemandMonthly: number;
  computeTotal: number;
  totalMonthly: number;
}

export interface MixedPlanResult {
  vmSize: IaasSizeId;
  vmLabel: string;
  peakInstances: number;
  optimalReservedCount: number;
  maxOnDemandCount: number;
  reservedMonthly: number;
  onDemandMonthly: number;
  computeTotal: number;
  storageMonthly: number;
  transferMonthly: number;
  totalMonthly: number;
  pureOnDemandCompute: number;
  pureReservedCompute: number;
  savingsVsOnDemandMonthly: number;
  savingsVsReservedMonthly: number;
  curve: MixedPlanPoint[];
}

export interface BreakEvenPoint {
  month: number;
  onPremCumulative: number;
  bestCloudCumulative: number;
  onPremAmortizedCumulative: number;
}

export interface BreakEvenResult {
  onPremServers: number;
  onPremUpfrontCapex: number;
  onPremMonthlyRecurring: number;
  bestCloudId: CostOptionId;
  bestCloudLabel: string;
  bestCloudMonthly: number;
  breakEvenMonth: number | null;
  exactBreakEvenMonths: number | null;
  horizonMonths: number;
  points: BreakEvenPoint[];
}

export interface RecommendationRule {
  id: string;
  category: "service" | "deployment";
  priority: number;
  conditionSummary: string;
  outcome: ServiceModel | DeploymentModel;
  rationaleTemplate: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  serviceRuleId: string;
  serviceReason: string;
  deploymentModel: DeploymentModel;
  deploymentRuleId: string;
  deploymentReason: string;
  summary: string;
}

export interface IaasTierComparison {
  size: IaasSizeId;
  label: string;
  hourlyRate: number;
  capacityRps: number;
  peakInstances: number;
  onDemandCompute: number;
  reservedCompute: number;
  mixedCompute: number;
  mixedReservedCount: number;
  overProvisioningWastePct: number;
}

export interface EstimateResult {
  parametersUsed: SystemParameters;
  selectedIaasSize: IaasSizeId;
  selectedIaasLabel: string;
  iaasTierComparisons: IaasTierComparison[];
  trafficStats: {
    peakRps: number;
    minRps: number;
    avgRps: number;
    peakToAvgRatio: number;
  };
  costComparison: CostOptionBreakdown[];
  cheapestCloudOption: CostOptionBreakdown;
  cheapestOverallOption: CostOptionBreakdown;
  elasticity: ElasticitySimulationResult;
  paasElasticity: ElasticitySimulationResult;
  mixedPlan: MixedPlanResult;
  breakEven: BreakEvenResult;
  recommendation: RecommendationResult;
}

export interface SavedScenarioRecord {
  id: string;
  name: string;
  description: string;
  input: WorkloadInput;
  createdAt: string;
}

export interface SavedScenarioWithEstimate extends SavedScenarioRecord {
  estimate: EstimateResult;
}
