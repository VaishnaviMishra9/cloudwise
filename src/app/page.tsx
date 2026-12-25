import { AdvisorWorkspace } from "@/components/AdvisorWorkspace";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ load?: string }>;
}) {
  const sp = await searchParams;
  let initialWorkload = undefined;
  let initialName = undefined;

  if (sp.load) {
    // Attempt to load a saved scenario if DB is configured; silently fall back to default.
    try {
      const { getScenarioById } = await import("@/lib/db/scenarios");
      const scenario = await getScenarioById(sp.load);
      if (scenario) {
        initialWorkload = scenario.input;
        initialName = scenario.name;
      }
    } catch {
      const tpl = WORKLOAD_TEMPLATES.find((t) => t.id === sp.load);
      if (tpl) {
        initialWorkload = tpl.workload;
        initialName = tpl.name;
      }
    }
  }

  return (
    <AdvisorWorkspace
      initialWorkload={initialWorkload}
      initialName={initialName}
    />
  );
}
