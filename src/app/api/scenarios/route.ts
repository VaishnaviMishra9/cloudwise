import { NextResponse } from "next/server";
import { DatabaseConfigError } from "@/lib/db";
import { createScenario, listScenarios } from "@/lib/db/scenarios";
import { createScenarioSchema, formatZodErrors } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ scenarios });
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("GET /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to load saved scenarios from database." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = createScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Scenario validation failed.",
        details: formatZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  try {
    const scenario = await createScenario(parsed.data);
    return NextResponse.json(
      {
        id: scenario.id,
        url: `/scenario/${scenario.id}`,
        scenario,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("POST /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to save scenario to database." },
      { status: 500 }
    );
  }
}
