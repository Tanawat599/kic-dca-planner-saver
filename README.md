# KIC Portfolio — Investment Portfolio & DCA Platform

An upgraded full-stack **Investment Portfolio Platform** with Portseido-inspired fintech UX and original **Kasetsart Investment Club (KIC)** branding. Built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, PostgreSQL, Prisma ORM, Decimal.js, Recharts, and Vitest.

## Key Features

### 1. Portfolio Dashboard (`/`) & Holdings (`/portfolio`)
- **Portseido-inspired Hero Valuation**: Total Portfolio Value, Daily P&L, All-Time Profit/Loss (THB & %), Invested Capital, Unrealized P&L, Realized P&L, and Cash Balance.
- **Interactive P&L & Portfolio Value Chart**: Switch seamlessly across **`1W` / `1M` / `6M` / `1Y` / `ALL`** and view **Value vs Capital**, **P&L (THB)**, or **Return (%)** backed by historical `PortfolioSnapshot` records.
- **Asset Allocation**: Interactive donut chart and breakdown across Thai Stocks, US Stocks, ETFs, Mutual Funds, Gold, and Cash.
- **Multi-Portfolio Support**: Switch between Demo and Simulated portfolios from the dashboard header.

### 2. Market Explorer (`/markets`) & Asset Detail (`/markets/[symbol]`)
- **Multi-Asset Coverage**: Thai Stocks (`SET`), US Stocks (`NASDAQ/NYSE`), ETFs, Thai Mutual Funds, Gold (`XAUUSD`, `GOLD-THB`), Forex (`USDTHB`, `EURTHB`, `JPYTHB`), and Crypto (`BTC-USD`, `ETH-USD`).
- **Live Market Data Adapters**: Modular adapters (`YahooFinanceProvider` + `OpenErApiForexProvider`) with 5-minute TTL caching and PostgreSQL persistence.
- **Strict Data Transparency**: Every price clearly displays its source badge (`Live API`, `Cached API`, or `Demo Data`). Seeded demo prices are never presented as live prices.
- **Integrated Portfolio Position View**: Both Market Explorer and Asset Detail show whether you own the asset, your **average purchase price**, quantity held, total invested capital, current market value, unrealized P&L, and transaction history (or a clear empty state if not owned).

### 3. Watchlist & Favorites (`/watchlist`)
- Add/remove favorites from any table, asset detail page, or the Watchlist page.
- Search, filter by asset class, and sort by recency, symbol, price, or 24h change.
- Persisted in PostgreSQL with unique constraints preventing duplicates.

### 4. Simulated Portfolio / Paper Trading (`/simulated`)
- Clearly labelled **SIMULATED / PAPER TRADING**.
- Create, switch, and delete multiple simulated portfolios with custom starting virtual THB cash.
- Execute **BUY**, **SELL**, **DEPOSIT**, and **WITHDRAWAL** orders with real-time FX conversion, transaction fees, weighted average cost tracking, realized/unrealized P&L, and strict validation against insufficient cash or overselling.

### 5. DCA Planner & Saver (`/calculator`, `/plans`, `/plans/[id]`)
- All original DCA planning features preserved: server-side monthly compound return calculations, interactive growth charts, yearly breakdown table, and PostgreSQL persistence for saving, viewing, and deleting plans.

### 6. Transactions Ledger (`/transactions`)
- Complete filterable audit trail of all buys, sells, deposits, withdrawals, dividends, fees, and realized P&L across portfolios.

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS v4, Radix UI, Recharts, Lucide Icons, Sonner
- **Backend & Database**: Next.js Route Handlers, PostgreSQL 16, Prisma ORM 6, Zod 4, Decimal.js
- **Testing**: Vitest 5

## Getting Started

### 1. Prerequisites
- Node.js 20+
- `pnpm`
- PostgreSQL 16 (local or via Docker: `docker compose up -d`)

### 2. Environment Setup
```bash
cp .env.example .env
# Edit DATABASE_URL in .env to match your PostgreSQL instance
```

### 3. Install, Migrate & Seed Demo Data
```bash
pnpm install
pnpm exec prisma migrate dev
pnpm db:seed
```
The deterministic Prisma seed (`prisma/seed.ts`) populates:
- 23 realistic assets across Thai stocks, US stocks, ETFs, mutual funds, gold, forex, and crypto
- 550 days of deterministic historical prices per asset
- `KIC Core Growth (DEMO DATA)` portfolio with multi-asset transactions & daily snapshots
- `Paper Trading Sandbox (SIMULATED)` portfolio with virtual cash & starter trades
- Sample Watchlist favorites and DCA Investment Plans

### 4. Run Development Server
```bash
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000).

### 5. Run Tests & Production Build
```bash
pnpm test
pnpm lint
pnpm build
```

## REST API Endpoints

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/portfolios` | `GET`, `POST` | List portfolios with computed KPIs / create simulated portfolio |
| `/api/portfolios/[id]` | `GET`, `PATCH`, `DELETE` | Portfolio detail with `?range=1W\|1M\|6M\|1Y\|ALL`, update, delete |
| `/api/transactions` | `GET`, `POST` | List transactions / execute validated BUY, SELL, DEPOSIT, WITHDRAWAL, DIVIDEND |
| `/api/markets` | `GET` | List/search/filter market assets with user holding summaries |
| `/api/markets/refresh` | `POST` | Sync live quotes from market data adapters |
| `/api/markets/[symbol]` | `GET` | Asset detail, historical prices, holdings, and trade history |
| `/api/favorites` | `GET`, `POST` | List or add Watchlist favorites (duplicate-safe) |
| `/api/favorites/[assetId]` | `DELETE` | Remove asset from Watchlist |
| `/api/calculate` | `POST` | Backend DCA compound growth calculator |
| `/api/plans` | `GET`, `POST` | List or save DCA investment plans |
| `/api/plans/[id]` | `GET`, `DELETE` | View or delete a saved DCA plan |
