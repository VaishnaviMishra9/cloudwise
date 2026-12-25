import { neon } from "@neondatabase/serverless";
import fs from "node:fs";
import path from "node:path";

async function main() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    console.error("Error: DATABASE_URL environment variable is required.");
    process.exit(1);
  }

  const sql = neon(databaseUrl);
  const schemaPath = path.join(process.cwd(), "src", "lib", "db", "schema.sql");
  const ddl = fs.readFileSync(schemaPath, "utf8");
  const statements = ddl
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  for (const statement of statements) {
    await sql.query(statement);
  }

  console.log("Database schema initialized successfully.");
}

main().catch((err) => {
  console.error("Failed to initialize database schema:", err);
  process.exit(1);
});
