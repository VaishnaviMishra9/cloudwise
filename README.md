# CloudWise

## 1. Project Overview

- **Project name:** CloudWise
- **Name:** `YOUR_FULL_NAME`
- **Roll number:** `REPLACE_WITH_ROLL_NO`
- **Section:** `YOUR_SECTION`
- **Problem chosen:** Problem 2 · CloudWise
- **Summary:** Cloud service-model advisor comparing ABES Cloud costs and simulating 24-hour elastic scaling.

## 2. System Parameters

Every system parameter and ABES Cloud rate-card value is centralized in **one file**: [`src/config/cloudConfig.ts`](src/config/cloudConfig.ts).

| Parameter | Value | Config Key |
| :--- | :--- | :--- |
| Target utilisation | `70%` per instance | `SYSTEM_PARAMETERS.targetUtilisation` (`0.7`) |
| Minimum instances | `1`, at every hour | `SYSTEM_PARAMETERS.minInstances` (`1`) |
| Scale-up delay | `1 hour` (serves from next hour) | `SYSTEM_PARAMETERS.scaleUpDelayHours` (`1`) |
| Billing month | `30 days` (`720 hours`) | `SYSTEM_PARAMETERS.daysPerMonth` / `hoursPerMonth` |
| On-premise amortization | `36 months` | `SYSTEM_PARAMETERS.onPremAmortizationMonths` (`36`) |

Formula applied across UI, API, and tests:

```text
instances_needed(h) = max(minInstances, ceil(requests_per_second(h) / (capacity * targetUtilisation)))
```

## 3. Technical Architecture

Diagram source: [`docs/architecture.mmd`](docs/architecture.mmd) · Vector diagram: [`docs/architecture.svg`](docs/architecture.svg)

```mermaid
flowchart LR
    U[User Browser] -->|HTTPS| FE[Vercel Hobby<br/>Next.js App Router UI<br/>PaaS]
    U -->|GET /health<br/>POST /api/estimate<br/>GET/POST /api/scenarios| API[Next.js Route Handlers<br/>Serverless Functions<br/>PaaS / FaaS]
    API -->|Reads| CFG[src/config/cloudConfig.ts<br/>Single Source of Truth]
    API -->|Runs| ENG[Pure TS Engine<br/>Cost · Elasticity · Rules<br/>Mixed Plan · Break-Even]
    API -->|HTTPS SQL| DB[(Neon Serverless Postgres<br/>Free Tier · DBaaS / PaaS)]
    U -->|Client-side| PDF[PDF Export<br/>jsPDF + autoTable]
```

| Layer | Where It Runs | Service Model | Why |
| :--- | :--- | :--- | :--- |
| Frontend (UI) | Vercel Hobby (Next.js App Router + Tailwind + Recharts) | **PaaS** | Zero-config Git deploys, SSR + static optimization, HTTPS out of the box |
| Backend (API) | Vercel Serverless Functions (`/api/*`, `/health`) | **PaaS (Serverless/FaaS)** | Stateless, scale-to-zero execution; shares TypeScript engine types directly with UI |
| Database | Neon Serverless Postgres (`@neondatabase/serverless`) | **PaaS (Managed DBaaS)** | Persistent cloud Postgres over HTTP; survives redeploys and stays active without manual weekly wakes |
| Object Storage | Not needed | — | All scenarios store JSONB rows; PDF reports are generated client-side via `jsPDF` |
| Code Hosting | GitHub Public Repository | **SaaS** | Version control, commit history, and `/health` commit SHA verification |

**Deployment model:** Public Cloud (multi-tenant managed free tiers with TLS encryption and environment-variable secrets only).

## 4. Proof of Zero Cost

- **Vercel Hobby** — free tier (personal/non-commercial, ~100 GB bandwidth, 100k function calls/mo, pauses rather than bills).
- **Neon Postgres Free** — free tier (1 GB storage, 100 compute-hours, scales to zero after 5 min idle, no expiry).
- **GitHub Free** — free public repository.
- **No credit or debit card was entered, and no paid or pay-as-you-go plan was started on any platform.**

## 5. Scaling to 800 Users

If all **800 students** open CloudWise at the same time:
- **What happens:**
  - The estimation math runs instantaneously (<1 ms) per request because it is pure, stateless computation with no server-side memory state.
  - Most form interactions and chart updates run **client-side** in the browser after the initial Next.js payload loads, so Vercel CDN serves static assets effortlessly.
  - Concurrent **`GET /api/scenarios`** or **`POST /api/scenarios`** writes hit Neon Postgres.
- **What fails first:**
  - The **free-tier Neon Postgres compute unit** (cold-start latency after idle and concurrent connection/compute-hour cap) would bottleneck before static pages or stateless serverless estimators.
  - Vercel Hobby burst concurrency / function GB-hour quotas come next if hundreds of users repeatedly hammer uncached SSR pages or API endpoints simultaneously.
- **How elasticity handles it:**
  - **Vercel Serverless Functions** automatically scale out horizontally across isolated function instances to serve concurrent `POST /api/estimate` and `GET /health` traffic, then scale back to zero when idle.
  - **Neon Serverless Driver (`@neondatabase/serverless`)** uses stateless HTTP queries instead of long-lived TCP pools, avoiding connection exhaustion spikes across serverless instances, and Neon autoscaling/read replicas can absorb higher database throughput if upgraded in production.

## 6. Setup and API

### Local Setup

```bash
git clone <YOUR_PUBLIC_REPO_URL>
cd "cloud project"
npm install
cp .env.example .env.local
# Fill in DATABASE_URL (Neon Postgres) and STUDENT_ROLL_NO
npm run db:init
npm run dev
```

### Environment Variables (`.env.example`)

Names only — never commit real values:

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | For saving/loading scenarios | Neon Postgres connection string |
| `STUDENT_ROLL_NO` | For `/health` | University roll number returned in `GET /health` |

### Scripts

- `npm run dev` — start local dev server
- `npm run test` — run Vitest unit test suite
- `npm run typecheck` — run TypeScript compiler check
- `npm run lint` — run ESLint
- `npm run build` — build production Next.js bundle
- `npm run db:init` — create `scenarios` table in Postgres

### REST API Endpoints

#### `GET /health`
Returns deployment health, problem number, and short Git commit SHA:

```json
{
  "roll_no": "REPLACE_WITH_ROLL_NO",
  "problem": 2,
  "commit": "a1b2c3d"
}
```

#### `POST /api/estimate`
Computes the recommendation, 30-day cost comparison, 24-hour elasticity simulation, mixed plan optimization, and break-even analysis.

Example request:

```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "users": 1200,
    "trafficCurve": [15,10,8,8,12,25,60,140,290,340,260,210,190,310,280,220,150,95,70,55,40,30,25,18],
    "storageGb": 600,
    "dataOutGb": 350,
    "needsOsControl": false,
    "dataOnCampus": true,
    "isSharedCommunity": false,
    "vmSize": "auto"
  }'
```

Returns `200 OK` with JSON containing:
- `parametersUsed` — active values from `src/config/cloudConfig.ts`
- `recommendation` — `{ serviceModel, serviceRuleId, serviceReason, deploymentModel, deploymentRuleId, deploymentReason }`
- `costComparison` — array of `{ id, label, compute, storage, transfer, total, details }`
- `elasticity` — hourly points, `overProvisioningWastePct`, `moneySavedByScalingMonthly`, `breachCount`, and `breaches[]`
- `mixedPlan` — optimal reserved + on-demand split and cost curve
- `breakEven` — cumulative 60-month series and `breakEvenMonth`

Returns `400 Bad Request` with `{ error, details }` for invalid JSON, missing hours (`length !== 24`), or negative/non-finite numbers.

#### `GET /api/scenarios`
Lists saved scenarios from Neon Postgres (newest first) with live-computed estimates.

#### `POST /api/scenarios`
Validates `{ name, description?, workload }`, persists `input_json` in Postgres, and returns `201 Created` with `{ id, url: "/scenario/{id}", scenario }`.

#### `GET /api/scenarios/{id}`
Returns the saved scenario and its live-computed estimate, or `404` if not found.

## 7. Important Links

- **Live demo (frontend):** `REPLACE_WITH_DEPLOYED_FRONTEND_URL`
- **Health endpoint:** `REPLACE_WITH_DEPLOYED_FRONTEND_URL/health`
- **GitHub repository:** `REPLACE_WITH_PUBLIC_GITHUB_REPO_URL`
- **Demo video (2–3 min):** `REPLACE_WITH_DEMO_VIDEO_URL`

## 8. Declaration

This repository represents my individual submission for Cloud Hackathon 2026 (Problem 2: CloudWise), built within the 48-hour window.

**AI tools used:** `REPLACE_WITH_AI_TOOLS_DISCLOSURE` (e.g., Antigravity AI coding assistant for scaffolding, calculation engine structure, UI components, and unit tests; all code reviewed, tested, and understood for viva).
