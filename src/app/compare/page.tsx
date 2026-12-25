import { isDatabaseConfigured } from "@/lib/db";
import { listScenarios } from "@/lib/db/scenarios";
import { CompareWorkspace } from "@/components/CompareWorkspace";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Compare Scenarios — CloudWise",
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const sp = await searchParams;
  if (!isDatabaseConfigured()) {
    return <CompareWorkspace scenarios={[]} dbConfigured={false} />;
  }

  try {
    const scenarios = await listScenarios();
    return (
      <CompareWorkspace
        scenarios={scenarios}
        initialA={sp.a}
        initialB={sp.b}
        dbConfigured={true}
      />
    );
  } catch {
    return <CompareWorkspace scenarios={[]} dbConfigured={false} />;
  }
}
