import type { WorkloadInput } from "./types";

export interface WorkloadTemplate {
  id: string;
  name: string;
  tagline: string;
  workload: WorkloadInput;
}

export const WORKLOAD_TEMPLATES: readonly WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    tagline: "Attendance & timetable spikes during class hours",
    workload: {
      users: 1200,
      trafficCurve: [
        15, 10, 8, 8, 12, 25, 60, 140, 290, 340, 260, 210, 190, 310, 280, 220,
        150, 95, 70, 55, 40, 30, 25, 18,
      ],
      storageGb: 600,
      dataOutGb: 350,
      needsOsControl: false,
      dataOnCampus: true,
      isSharedCommunity: false,
      vmSize: "auto",
    },
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    tagline: "Sharp lunch (12–14h) and dinner (19–22h) surges",
    workload: {
      users: 2500,
      trafficCurve: [
        45, 25, 18, 15, 15, 25, 50, 95, 130, 110, 140, 260, 420, 380, 190, 120,
        150, 240, 390, 520, 490, 360, 180, 90,
      ],
      storageGb: 400,
      dataOutGb: 800,
      needsOsControl: false,
      dataOnCampus: false,
      isSharedCommunity: false,
      vmSize: "auto",
    },
  },
  {
    id: "flash-sale",
    name: "Flash Sale",
    tagline: "Low baseline with sudden evening spike & SLA breaches",
    workload: {
      users: 5000,
      trafficCurve: [
        20, 18, 15, 15, 15, 20, 30, 45, 60, 65, 70, 85, 90, 80, 75, 80, 120,
        180, 480, 650, 590, 220, 75, 35,
      ],
      storageGb: 800,
      dataOutGb: 1500,
      needsOsControl: true,
      dataOnCampus: false,
      isSharedCommunity: false,
      vmSize: "auto",
    },
  },
  {
    id: "steady-b2b",
    name: "Steady B2B App",
    tagline: "Predictable 24x7 load where Reserved & On-Prem compete",
    workload: {
      users: 180,
      trafficCurve: [
        210, 205, 200, 200, 205, 215, 225, 240, 250, 255, 260, 258, 252, 255,
        258, 255, 248, 240, 235, 230, 225, 220, 215, 210,
      ],
      storageGb: 500,
      dataOutGb: 250,
      needsOsControl: false,
      dataOnCampus: false,
      isSharedCommunity: false,
      vmSize: "auto",
    },
  },
  {
    id: "startup-saas",
    name: "Startup Internal Tool",
    tagline: "Small team where SaaS subscription beats managing servers",
    workload: {
      users: 10,
      trafficCurve: [
        5, 4, 3, 3, 4, 8, 15, 30, 45, 55, 50, 42, 38, 48, 52, 46, 35, 20, 12,
        8, 6, 5, 5, 5,
      ],
      storageGb: 50,
      dataOutGb: 40,
      needsOsControl: false,
      dataOnCampus: false,
      isSharedCommunity: false,
      vmSize: "auto",
    },
  },
  {
    id: "incubation-hub",
    name: "Incubation Consortium",
    tagline: "Shared infrastructure across ABES partner startups",
    workload: {
      users: 400,
      trafficCurve: [
        30, 25, 20, 20, 25, 40, 75, 110, 160, 190, 185, 165, 150, 175, 180, 170,
        140, 110, 90, 70, 55, 45, 38, 32,
      ],
      storageGb: 350,
      dataOutGb: 200,
      needsOsControl: true,
      dataOnCampus: false,
      isSharedCommunity: true,
      vmSize: "auto",
    },
  },
];

export const DEFAULT_WORKLOAD: WorkloadInput = structuredClone(
  WORKLOAD_TEMPLATES[1].workload
);
