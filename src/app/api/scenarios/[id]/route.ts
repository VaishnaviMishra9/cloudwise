import { NextResponse } from "next/server";
import { DatabaseConfigError } from "@/lib/db";
import { getScenarioById } from "@/lib/db/scenarios";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ scenario });
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error(`GET /api/scenarios/${id} failed:`, err);
    return NextResponse.json(
      { error: "Failed to load scenario from database." },
      { status: 500 }
    );
  }
}
