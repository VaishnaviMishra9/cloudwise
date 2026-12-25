import { neon } from "@neondatabase/serverless";

export class DatabaseConfigError extends Error {
  constructor(message = "DATABASE_URL is not configured") {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new DatabaseConfigError(
      "Cloud database is not configured. Set DATABASE_URL to your Neon Postgres connection string."
    );
  }
  return neon(url);
}

let schemaReadyPromise: Promise<void> | null = null;

/**
 * Ensures the scenarios table exists once per cold start so evaluators
 * deploying to a fresh Neon database never hit a missing-relation error.
 */
export async function ensureSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS scenarios (
          id VARCHAR(16) PRIMARY KEY,
          name VARCHAR(80) NOT NULL,
          description VARCHAR(240) NOT NULL DEFAULT '',
          input_json JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
        ON scenarios (created_at DESC)
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}
