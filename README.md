# DCA Planner & Saver — KIC Recruitment 2027

A production-quality, full-stack Fintech web application built for the **Kasetsart Investment Club (KIC) Recruitment 2027 Software Engineer Assignment**.

**DCA Planner & Saver** empowers investors to model Dollar-Cost Averaging (DCA) investment strategies with monthly compounding, visualize long-term wealth accumulation interactively, inspect yearly schedules, and persist investment plans in PostgreSQL for ongoing comparison.

---

## Application Screenshots

### Overview Dashboard
![Overview Dashboard](docs/screenshots/overview.png)

### DCA Calculator & Compound Growth Chart
![DCA Calculator](docs/screenshots/calculator.png)

### Saved Investment Plans
![Saved Plans](docs/screenshots/saved-plans.png)

### Plan Details & Breakdown
![Plan Details](docs/screenshots/plan-detail.png)

### About DCA Educational Guide
![About DCA](docs/screenshots/about-dca.png)

---

## Key Features

- **Overview Dashboard (`/`)**
  - Welcoming Fintech hero with quick actions (`Start Planning`, `View Saved Plans`) and live combined projected value from PostgreSQL.
  - Real-time planned portfolio snapshot (**Total Saved Plans**, **Total Planned Investment**, **Avg. Expected Annual Return**) clearly distinguished from actual investment performance.
  - Visual 3-step explanation of how DCA works with an illustrative compounding curve and quick access to recent saved plans.
- **Interactive DCA Calculator (`/calculator`)**
  - Clean investment parameter form supporting optional initial lump sum (THB), required monthly investment (THB), investment horizon (years) with quick duration presets (`5`, `10`, `15`, `20`, `30` years), and expected annual return (%) including zero and negative stress-test scenarios.
  - All financial calculations execute on the backend (`POST /api/calculate`) with shared Zod validation on both frontend and backend.
  - Highlighted **Total Portfolio Value** hero card paired with **Total Principal Invested**, **Compound Profit** (green for gains, red for losses), and a principal-vs-growth composition bar.
  - Interactive **Recharts** area chart (`Your Investment Growth`) and toggleable **Yearly Breakdown Table** with tabular numerals and THB formatting.
- **Saved Investment Plans (`/plans` & `/plans/[id]`)**
  - Save any calculated projection via modal dialog with required plan name and optional notes (`POST /api/plans`).
  - Search saved plans by name, sort by newest or oldest, inspect complete plan parameters, interactive charts, and yearly breakdown schedules, and permanently delete plans with confirmation dialogs (`DELETE /api/plans/[id]`).
  - Full database persistence across refreshes and server restarts (zero hardcoded mock data).
- **About DCA (`/about`)**
  - Clear, visual educational guide explaining Dollar-Cost Averaging, unit cost averaging across price swings, benefits of disciplined investing, multi-horizon monthly compounding examples (5, 10, 20, 30 years), and a transparent financial disclaimer.
- **Polished Fintech UX**
  - Responsive desktop sidebar & mobile drawer navigation, optional dark mode toggle, skeleton loading states, empty states, error states with retry actions, and toast notifications.

---

## Technology Stack & Rationale

| Layer | Technology | Rationale |
| --- | --- | --- |
| **Framework** | Next.js 16 (App Router) + TypeScript | Unified full-stack React framework with server components, dynamic routes, and strongly typed API route handlers. |
| **Styling & UI** | Tailwind CSS v4 + shadcn/ui + Radix UI | Minimalist, accessible Fintech component primitives with predictable spacing, subtle borders, and tabular numeric typography (`Inter`). |
| **Icons & Charts** | Lucide React + Recharts | Crisp stroke iconography and responsive SVG charting with custom tooltips and legends. |
| **Forms & Validation** | React Hook Form + Zod | Single source of truth for schema validation shared across client forms and REST API routes. |
| **Database & ORM** | PostgreSQL + Prisma ORM v6 | Relational ACID persistence with type-safe queries, JSON storage for yearly schedules, and reproducible SQL migrations. |
| **Testing & Tooling** | Vitest, ESLint, pnpm | Fast unit test execution for financial math and validation rules, strict linting, and reproducible installs. |

---

## System Architecture

The codebase separates presentation, HTTP transport, domain logic, validation, and data persistence cleanly:

```text
kic-dca-planner-saver/
├── prisma/
│   ├── schema.prisma                   # PostgreSQL InvestmentPlan model
│   └── migrations/                     # Reproducible Prisma SQL migrations
├── docs/screenshots/                   # Application screenshots for documentation
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── calculate/route.ts      # POST /api/calculate
│   │   │   └── plans/
│   │   │       ├── route.ts            # GET /api/plans, POST /api/plans
│   │   │       └── [id]/route.ts       # GET /api/plans/[id], DELETE /api/plans/[id]
│   │   ├── about/page.tsx              # Page 4: About DCA educational guide
│   │   ├── calculator/page.tsx         # Page 2: DCA Calculator
│   │   ├── plans/
│   │   │   ├── page.tsx                # Page 3: Saved Investment Plans list
│   │   │   └── [id]/page.tsx           # Saved Plan full details view
│   │   ├── layout.tsx                  # Inter font + Dashboard AppShell
│   │   └── page.tsx                    # Page 1: Overview Dashboard
│   ├── components/
│   │   ├── dca/                        # Calculator form, Recharts chart, breakdown table, save dialog
│   │   ├── layout/                     # Sidebar, topbar, KIC branding, theme toggle
│   │   ├── overview/                   # Compounding curve SVG illustration
│   │   ├── plans/                      # Saved plans list, detail view, delete confirmation
│   │   └── ui/                         # shadcn/ui primitives (Button, Card, Dialog, Tabs, etc.)
│   ├── lib/
│   │   ├── api-response.ts             # Standardized JSON success/error helpers
│   │   ├── dca-calculator.ts           # Backend monthly compounding calculation engine
│   │   ├── dca-calculator.test.ts      # Vitest unit tests for financial math & validation
│   │   ├── format.ts                   # THB currency, percentage, and date formatters
│   │   ├── plans-repository.ts         # Prisma data access & overview statistics queries
│   │   ├── prisma.ts                   # Singleton PrismaClient instance
│   │   └── validations/dca.ts          # Shared Zod schemas and numeric bounds
│   └── types/dca.ts                    # Shared TypeScript DTOs and API contracts
├── docker-compose.yml                  # Optional local PostgreSQL container
├── .env.example                        # Environment variable template
└── package.json
```

**Data Flow:**
1. Client components validate inputs via Zod and submit HTTP requests to Next.js Route Handlers (`/api/*`).
2. Route Handlers validate payloads server-side, invoke the pure calculation engine (`src/lib/dca-calculator.ts`), and delegate persistence to `src/lib/plans-repository.ts`.
3. `POST /api/plans` always recomputes totals and yearly breakdown on the server from validated inputs rather than trusting client-supplied summary figures.

---

## Database Schema Overview

Defined in `prisma/schema.prisma`:

| Field | Type | Description |
| --- | --- | --- |
| `id` | `String` (`cuid`) | Primary key |
| `name` | `String` | User-assigned plan name (required, max 100 chars) |
| `description` | `String?` | Optional notes or goal description (max 500 chars) |
| `initialInvestment` | `Float` | Initial lump sum in THB (`>= 0`) |
| `monthlyInvestment` | `Float` | Monthly recurring investment in THB (`> 0`) |
| `durationYears` | `Int` | Investment horizon in whole years (`1..80`) |
| `annualReturnRate` | `Float` | Assumed annual return rate in percent (`-95..100`) |
| `totalPrincipal` | `Float` | Total principal invested (`P + C * n`) |
| `compoundProfit` | `Float` | Projected compound gain or loss (`FV - Principal`) |
| `totalValue` | `Float` | Projected final portfolio value (`FV`) |
| `yearlyBreakdown` | `Json` | Array of 12-month checkpoint snapshots |
| `createdAt` | `DateTime` | Record creation timestamp (indexed) |
| `updatedAt` | `DateTime` | Last update timestamp |

---

## DCA Calculation Methodology & Assumptions

All projections are computed exclusively on the backend in `src/lib/dca-calculator.ts` using **monthly compounding**:

- Let:
  - $P$ = Initial Investment (THB, optional, default `0`)
  - $C$ = Monthly Investment (THB, `> 0`)
  - $r$ = Expected Annual Return / 100
  - $i = (1 + r)^{1/12} - 1$ (effective monthly return rate)
  - $n = \text{durationYears} \times 12$ (total number of months)
- Future Value with end-of-month contributions:
  - When $i \neq 0$:
    $$FV = P \cdot (1 + i)^n + C \cdot \frac{(1 + i)^n - 1}{i}$$
  - When $i = 0$:
    $$FV = P + (C \cdot n)$$
- Summary metrics:
  - $\text{Total Principal} = P + (C \cdot n)$
  - $\text{Compound Profit} = FV - \text{Total Principal}$

**Key Assumptions:**
1. The initial lump sum $P$ is invested at Month 0 and begins compounding immediately from Month 1.
2. Each monthly contribution $C$ is added at the **end** of the month.
3. No premature rounding occurs during monthly compounding iterations; figures are rounded consistently to 2 decimal places only when generating yearly checkpoints and final summary values.
4. Zero-return (`0%`) and valid negative return assumptions (`-95%` to `100%`) are supported, while values that would cause mathematical domain errors (`<= -100%`) or numeric overflow (`> 1e15` THB) are rejected with HTTP `400`.

---

## API Endpoint Documentation

All endpoints return a consistent JSON envelope:
- Success: `{ "success": true, "data": ... }`
- Error: `{ "success": false, "error": { "message": "...", "code": "...", "details": { ... } } }`

### 1. `POST /api/calculate`
Calculates a DCA projection without persisting to the database.

**Request Body:**
```json
{
  "initialInvestment": 10000,
  "monthlyInvestment": 5000,
  "durationYears": 10,
  "annualReturnRate": 8
}
```

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "totalPrincipal": 610000,
    "compoundProfit": 312210.62,
    "totalValue": 922210.62,
    "yearlyBreakdown": [
      {
        "year": 1,
        "totalPrincipal": 70000,
        "portfolioValue": 72999.01,
        "compoundProfit": 2999.01
      }
    ]
  }
}
```
- Returns `400 Bad Request` for invalid types, negative initial investment, non-positive monthly investment/duration, invalid return rates, or overflow.

### 2. `GET /api/plans`
Retrieves all saved investment plans from PostgreSQL.

- **Query Parameters:**
  - `search` (optional): case-insensitive substring filter on `name`
  - `sort` (optional): `newest` (default) or `oldest`
- **Response (`200 OK`):** `{ "success": true, "data": [InvestmentPlanDTO, ...] }`

### 3. `POST /api/plans`
Validates inputs, computes DCA projections on the backend, and stores a new plan.

**Request Body:**
```json
{
  "name": "Retirement S&P 500 Plan",
  "description": "Long-term index fund DCA",
  "initialInvestment": 10000,
  "monthlyInvestment": 5000,
  "durationYears": 10,
  "annualReturnRate": 8
}
```
- **Response (`201 Created`):** `{ "success": true, "data": InvestmentPlanDTO }`
- **Response (`400 Bad Request`):** Validation error details.

### 4. `GET /api/plans/[id]`
Retrieves a single saved investment plan with full `yearlyBreakdown`.
- **Response (`200 OK`):** `{ "success": true, "data": InvestmentPlanDTO }`
- **Response (`404 Not Found`):** If the plan ID does not exist.

### 5. `DELETE /api/plans/[id]`
Permanently deletes an investment plan by ID.
- **Response (`200 OK`):** `{ "success": true, "data": { "id": "...", "deleted": true } }`
- **Response (`404 Not Found`):** If the plan ID does not exist.

---

## Installation & Local Setup

### Prerequisites
- **Node.js** `v20+` (tested on `v24.4.0`)
- **pnpm** `v10+`
- **PostgreSQL** `16+` (installed locally or via Docker)

### 1. Clone and Install Dependencies
```bash
git clone https://github.com/Tanawat599/kic-dca-planner-saver.git
cd kic-dca-planner-saver
pnpm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and update `DATABASE_URL` with your PostgreSQL credentials:
```bash
cp .env.example .env
```

Example `.env`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/kic_dca_planner?schema=public"
```

### 3. Start PostgreSQL & Run Database Migrations
If you prefer Docker for PostgreSQL:
```bash
docker compose up -d
```
Or ensure your local PostgreSQL service is running and create the database (`createdb kic_dca_planner`).

Then apply the Prisma migrations and generate the Prisma client:
```bash
pnpm db:migrate
pnpm db:generate
```

### 4. Run the Application (Frontend & Backend)
Next.js serves both the React App Router frontend and the REST API routes from a single server:

```bash
# Development mode
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

For a production build:
```bash
pnpm build
pnpm start
```

### Useful Development Commands
| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start Next.js development server with Turbopack |
| `pnpm build` | Generate Prisma client and build production bundle |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint across the codebase |
| `pnpm test` | Run Vitest unit test suite |
| `pnpm db:migrate` | Apply Prisma migrations in development |
| `pnpm db:deploy` | Apply Prisma migrations in production |
| `pnpm db:studio` | Open Prisma Studio to inspect PostgreSQL records |

---

## AI Usage Log

- **Tools used:** Antigravity AI coding assistant (Gemini) for full-stack scaffolding, UI layout implementation, Prisma schema design, and browser QA automation.
- **What AI helped with:** Accelerated modular Next.js App Router setup, shadcn/ui component primitives, Recharts visualization setup, Zod validation schemas, Vitest test generation, and end-to-end API/browser verification.
- **Issues identified & corrected:** Resolved Next.js 16 `cacheComponents` prerendering incompatibility with dynamic PostgreSQL pages, refactored three React 19 `react-hooks/set-state-in-effect` ESLint violations using server-computed initial calculator results and `useSyncExternalStore` for theme persistence, and redesigned the calculator's summary metric card hierarchy after browser visual QA revealed right-edge clipping on 7-digit THB portfolio values.
