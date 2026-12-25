import { customAlphabet } from "nanoid";
import { ensureSchema, getSql } from "./index";
import { runEstimate } from "@/lib/engine";
import { workloadInputSchema } from "@/lib/validation";
import type {
  SavedScenarioRecord,
  SavedScenarioWithEstimate,
  WorkloadInput,
} from "@/lib/types";

const generateId = customAlphabet("23456789abcdefghjkmnpqrstuvwxyz", 10);

interface ScenarioRow {
  id: string;
  name: string;
  description: string;
  input_json: unknown;
  created_at: string | Date;
}

function mapRow(row: ScenarioRow): SavedScenarioRecord {
  const parsed = workloadInputSchema.parse(row.input_json);
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    input: parsed,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function listScenarios(
  limit = 50
): Promise<SavedScenarioWithEstimate[]> {
  await ensureSchema();
  const sql = getSql();
  const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
  const rows = (await sql`
    SELECT id, name, description, input_json, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT ${safeLimit}
  `) as ScenarioRow[];

  return rows.map((row) => {
    const record = mapRow(row);
    return {
      ...record,
      estimate: runEstimate(record.input),
    };
  });
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioWithEstimate | null> {
  if (!/^[a-zA-Z0-9_-]{4,20}$/.test(id)) {
    return null;
  }
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, description, input_json, created_at
    FROM scenarios
    WHERE id = ${id}
    LIMIT 1
  `) as ScenarioRow[];

  if (rows.length === 0) {
    return null;
  }

  const record = mapRow(rows[0]);
  return {
    ...record,
    estimate: runEstimate(record.input),
  };
}

export async function createScenario(params: {
  name: string;
  description: string;
  workload: WorkloadInput;
}): Promise<SavedScenarioWithEstimate> {
  await ensureSchema();
  const sql = getSql();
  const id = generateId();
  const jsonPayload = JSON.stringify(params.workload);

  const rows = (await sql`
    INSERT INTO scenarios (id, name, description, input_json)
    VALUES (${id}, ${params.name}, ${params.description}, ${jsonPayload}::jsonb)
    RETURNING id, name, description, input_json, created_at
  `) as ScenarioRow[];

  const record = mapRow(rows[0]);
  return {
    ...record,
    estimate: runEstimate(record.input),
  };
}
