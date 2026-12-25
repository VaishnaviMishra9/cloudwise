import { NextResponse } from "next/server";
import { runEstimate } from "@/lib/engine";
import { formatZodErrors, workloadInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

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

  const parsed = workloadInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Workload validation failed.",
        details: formatZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  const estimate = runEstimate(parsed.data);
  return NextResponse.json(
    {
      workload: parsed.data,
      ...estimate,
    },
    { status: 200 }
  );
}
