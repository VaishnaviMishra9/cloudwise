import Link from "next/link";
import { notFound } from "next/navigation";
import { Database } from "lucide-react";
import { DatabaseConfigError } from "@/lib/db";
import { getScenarioById } from "@/lib/db/scenarios";
import { ScenarioReportView } from "@/components/ScenarioReportView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return {
    title: `Scenario ${id} — CloudWise`,
    description: "Shareable CloudWise workload cost and elasticity report.",
  };
}

export default async function ScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      notFound();
    }
    return <ScenarioReportView scenario={scenario} />;
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center max-w-xl mx-auto">
          <Database className="h-8 w-8 text-amber-600 mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-bold text-amber-950 mt-3">
            Database Not Configured
          </h1>
          <p className="text-sm text-amber-800 mt-1">
            Set <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">DATABASE_URL</code>{" "}
            to your Neon Postgres connection string to load saved scenarios.
          </p>
          <Link
            href="/"
            className="inline-flex mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Back to Advisor
          </Link>
        </div>
      );
    }
    throw err;
  }
}
