import { z } from "zod";
import { SYSTEM_PARAMETERS } from "@/config/cloudConfig";

export const finiteNumber = (label: string, min: number, max: number) =>
  z
    .number({ invalid_type_error: `${label} must be a number` })
    .finite(`${label} must be a finite number`)
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max.toLocaleString("en-IN")}`);

export const workloadInputSchema = z.object({
  users: finiteNumber("Users", 1, 1_000_000).refine(
    (n) => Number.isInteger(n),
    "Users must be a whole number"
  ),
  trafficCurve: z
    .array(finiteNumber("Hourly traffic (req/s)", 0, 1_000_000))
    .length(
      SYSTEM_PARAMETERS.hoursPerDay,
      `Traffic curve must contain exactly ${SYSTEM_PARAMETERS.hoursPerDay} hourly values`
    ),
  storageGb: finiteNumber("Storage (GB)", 0, 1_000_000),
  dataOutGb: finiteNumber("Data transfer out (GB)", 0, 1_000_000),
  needsOsControl: z.boolean({
    invalid_type_error: "OS-level control must be a boolean",
  }),
  dataOnCampus: z.boolean({
    invalid_type_error: "Data on campus must be a boolean",
  }),
  isSharedCommunity: z.boolean().optional().default(false),
  vmSize: z.enum(["auto", "small", "medium", "large"]).optional().default("auto"),
});

export const createScenarioSchema = z.object({
  name: z
    .string({ required_error: "Scenario name is required" })
    .trim()
    .min(2, "Scenario name must be at least 2 characters")
    .max(80, "Scenario name must be at most 80 characters"),
  description: z
    .string()
    .trim()
    .max(240, "Description must be at most 240 characters")
    .optional()
    .default(""),
  workload: workloadInputSchema,
});

export type ValidatedWorkloadInput = z.infer<typeof workloadInputSchema>;
export type CreateScenarioPayload = z.infer<typeof createScenarioSchema>;

export function formatZodErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "body";
    if (!result[key]) {
      result[key] = issue.message;
    }
  }
  return result;
}
