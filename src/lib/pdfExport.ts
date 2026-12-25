import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { EstimateResult, WorkloadInput } from "./types";
import { formatINR, formatPercent } from "./format";

export function exportScenarioPdf(params: {
  title: string;
  description?: string;
  workload: WorkloadInput;
  estimate: EstimateResult;
  shareUrl?: string;
}) {
  const { title, description, workload, estimate, shareUrl } = params;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 84, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("CloudWise - Workload Cost & Architecture Report", 40, 36);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `ABES Cloud Rate Card (Simulated) | Generated ${new Date().toLocaleDateString("en-IN")}`,
    40,
    56
  );
  if (shareUrl) {
    doc.text(shareUrl, 40, 72);
  }

  let y = 108;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(title || "Untitled Workload Scenario", 40, y);
  y += 16;

  if (description) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(description, 40, y, { maxWidth: pageWidth - 80 });
    y += 18;
  }

  // Recommendation summary box
  doc.setFillColor(238, 242, 255);
  doc.roundedRect(40, y, pageWidth - 80, 68, 6, 6, "F");
  doc.setTextColor(49, 46, 129);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(
    `Recommendation: ${estimate.recommendation.serviceModel} on ${estimate.recommendation.deploymentModel} Cloud`,
    54,
    y + 22
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const serviceLines = doc.splitTextToSize(
    estimate.recommendation.serviceReason,
    pageWidth - 108
  );
  doc.text(serviceLines, 54, y + 38);
  const deployLines = doc.splitTextToSize(
    estimate.recommendation.deploymentReason,
    pageWidth - 108
  );
  doc.text(deployLines, 54, y + 38 + serviceLines.length * 11);
  y += Math.max(82, 48 + (serviceLines.length + deployLines.length) * 11);

  // Workload summary table
  autoTable(doc, {
    startY: y,
    head: [["Workload Input", "Value", "System Parameter", "Value"]],
    body: [
      [
        "Users",
        workload.users.toLocaleString("en-IN"),
        "Target Utilisation",
        `${Math.round(estimate.parametersUsed.targetUtilisation * 100)}%`,
      ],
      [
        "Storage",
        `${workload.storageGb} GB`,
        "Minimum Instances",
        String(estimate.parametersUsed.minInstances),
      ],
      [
        "Data Transfer Out",
        `${workload.dataOutGb} GB/mo`,
        "Scale-Up Delay",
        `${estimate.parametersUsed.scaleUpDelayHours} hr`,
      ],
      [
        "OS-Level Control",
        workload.needsOsControl ? "Yes" : "No",
        "Peak / Avg Traffic",
        `${estimate.trafficStats.peakRps} / ${Math.round(estimate.trafficStats.avgRps)} req/s`,
      ],
      [
        "Data On Campus",
        workload.dataOnCampus ? "Yes" : "No",
        "Selected IaaS Tier",
        estimate.selectedIaasLabel,
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 41, 59], fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 40, right: 40 },
  });

  const afterInputsY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? y + 120;

  // Monthly cost comparison table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("30-Day Monthly Cost Comparison (INR)", 40, afterInputsY + 24);

  autoTable(doc, {
    startY: afterInputsY + 32,
    head: [["Option", "Compute", "Storage", "Transfer Out", "Total / Month"]],
    body: estimate.costComparison.map((c) => [
      c.label,
      formatINR(c.compute),
      formatINR(c.storage),
      formatINR(c.transfer),
      formatINR(c.total),
    ]),
    theme: "striped",
    headStyles: { fillColor: [67, 56, 202], fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right", fontStyle: "bold" },
    },
    margin: { left: 40, right: 40 },
  });

  const afterCostsY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? afterInputsY + 180;

  // Elasticity & bonus summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Elasticity, Mixed Plan & Break-Even Summary", 40, afterCostsY + 24);

  const breakEvenLabel = estimate.breakEven.breakEvenMonth
    ? `Month ${estimate.breakEven.breakEvenMonth} (exact: ${estimate.breakEven.exactBreakEvenMonths?.toFixed(1)} mo)`
    : `Not within ${estimate.breakEven.horizonMonths} months`;

  autoTable(doc, {
    startY: afterCostsY + 32,
    head: [["Metric", "Value"]],
    body: [
      [
        "Over-Provisioning Waste (Fixed Peak vs Elastic)",
        formatPercent(estimate.elasticity.overProvisioningWastePct),
      ],
      [
        "Money Saved by Elastic Scaling (Monthly)",
        formatINR(estimate.elasticity.moneySavedByScalingMonthly),
      ],
      [
        "SLA Breach Hours (Scale-Up Delay)",
        `${estimate.elasticity.breachCount} hour(s)`,
      ],
      [
        "Optimal Mixed Plan (Reserved + On-Demand)",
        `${estimate.mixedPlan.optimalReservedCount} reserved + up to ${estimate.mixedPlan.maxOnDemandCount} on-demand (${formatINR(estimate.mixedPlan.totalMonthly)}/mo)`,
      ],
      ["On-Premise Break-Even vs Cheapest Cloud", breakEvenLabel],
    ],
    theme: "grid",
    headStyles: { fillColor: [15, 118, 110], fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 40, right: 40 },
  });

  if (estimate.elasticity.breaches.length > 0) {
    const afterSummaryY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY ?? afterCostsY + 140;

    autoTable(doc, {
      startY: afterSummaryY + 16,
      head: [["Breach Hour", "Traffic (req/s)", "Needed", "Active", "Shortfall", "Severity"]],
      body: estimate.elasticity.breaches.map((b) => [
        b.label,
        String(b.rps),
        String(b.neededInstances),
        String(b.activeInstances),
        `-${b.shortfallInstances}`,
        b.severity === "hard_overload" ? "Hard Overload (>100%)" : "Target Breach (>70%)",
      ]),
      theme: "striped",
      headStyles: { fillColor: [185, 28, 28], fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5 },
      margin: { left: 40, right: 40 },
    });
  }

  const safeSlug = (title || "cloudwise-scenario")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`${safeSlug || "cloudwise-scenario"}-report.pdf`);
}
