import { isDatabaseConfigured } from "@/lib/db";
import { listScenarios } from "@/lib/db/scenarios";
import { ScenariosGallery } from "@/components/ScenariosGallery";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Saved Scenarios — CloudWise",
};

export default async function ScenariosPage() {
  if (!isDatabaseConfigured()) {
    return <ScenariosGallery scenarios={[]} dbConfigured={false} />;
  }

  try {
    const scenarios = await listScenarios();
    return <ScenariosGallery scenarios={scenarios} dbConfigured={true} />;
  } catch {
    return <ScenariosGallery scenarios={[]} dbConfigured={false} />;
  }
}
