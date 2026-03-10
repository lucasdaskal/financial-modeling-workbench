# Financial Modeling Workbench

A professional-grade financial modeling tool for building, stress-testing, and presenting forward-looking financial models. This is not a transaction tracker — it's an analysis engine built to answer: *"What will this business, investment, or project be worth, and under what assumptions?"*

Comes pre-loaded with a complete SaaS company model (Acme Software Co., 2025–2029) across three scenarios: Bear, Base, and Bull.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS |
| Database | SQLite via `better-sqlite3` |
| Charts | Recharts |
| Export | ExcelJS |
| Icons | Lucide React |

---

## Getting Started

### Prerequisites

- Node.js 18+ (recommend installing via [nvm](https://github.com/nvm-sh/nvm))
- npm

### Install

```bash
git clone https://github.com/lucasdaskal/financial-modeling-workbench.git
cd financial-modeling-workbench
npm install
```

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Database seed

The database seeds itself automatically on first load — no manual step required. When you open the app for the first time, the SQLite file is created at `data/models.db` and populated with the full Acme Software Co. model (assumptions, 3-statement outputs, and DCF valuation across all three scenarios).

To verify the seed ran correctly, hit:

```
http://localhost:3000/api/debug/model
```

This returns a JSON summary of row counts and sample data.

### Reset the database

To start fresh, delete the database file and restart the server:

```bash
rm data/models.db
npm run dev
```

---

## Pages

### `/` — Model Library
The home screen. Displays a card for each saved model with its name, type, and last-updated timestamp. Entry point for opening a model into the workbench.

### `/assumptions` — Assumptions Engine
The control panel of the workbench. Organized into five sections (Revenue Drivers, Cost Structure, CapEx, Working Capital, Macro & Valuation). Each assumption has editable Bear, Base, and Bull input fields. Any change triggers a full recalculation across all three scenarios within 300ms — the results are persisted to SQLite and reflected immediately across all other pages.

### `/statements` — Financial Statements
Displays the full 3-statement model output: Income Statement, Balance Sheet, and Cash Flow. Switch between statement types with the tab selector and between scenarios with the scenario toggle. Rows are styled like a real financial model — bold totals, indented line items, subtotal separators, and a balance check row at the bottom of the Balance Sheet that turns green when Assets = Liabilities + Equity.

### `/valuation` — DCF Valuation
Discounted cash flow analysis across all three scenarios. Shows Bear/Base/Bull summary cards (Enterprise Value, Equity Value, Price Per Share), a full DCF bridge (PV of FCFs + PV of Terminal Value → Enterprise Value → Equity Value), and a key metrics table including Revenue CAGR, EBITDA margin, and implied trading multiples.

### `/charts` — Charts
Four Recharts visualizations:
- **Revenue Scenario Fan** — area chart showing Bear, Base, and Bull revenue projections over 5 years
- **Margin Progression** — line chart tracking Gross, EBITDA, and Net margins across the projection period
- **Cash Flow Bridge** — grouped bar chart of Operating, Investing, and Net cash flows by year
- **Revenue Waterfall** — bars showing Revenue, Gross Profit, EBITDA, and Net Income side by side

### `/export` — Export
Download the full model as:
- **Excel (.xlsx)** — formatted workbook with separate sheets for Assumptions, Income Statement, Balance Sheet, Cash Flow, and DCF Valuation, covering all three scenarios
- **JSON** — complete model snapshot for backup or programmatic use

---

## Project Structure

```
financial-modeling-workbench/
├── app/
│   ├── api/
│   │   ├── debug/model/        # DB verification endpoint
│   │   └── models/[id]/
│   │       ├── recalculate/    # POST: update assumption, rebuild all statements
│   │       ├── statements/     # GET: fetch statement rows by type + scenario
│   │       ├── valuation/      # GET: fetch DCF output
│   │       └── export/         # GET: excel + json download
│   ├── assumptions/            # Assumptions control panel
│   ├── charts/                 # Recharts visualizations
│   ├── export/                 # Export page
│   ├── statements/             # 3-statement model viewer
│   └── valuation/              # DCF valuation page
├── components/
│   └── Sidebar.tsx             # Fixed navigation sidebar
├── lib/
│   ├── db.ts                   # SQLite connection + schema init
│   ├── model-engine.ts         # Pure TS calculation engine (assumptions → statements)
│   ├── seed.ts                 # Acme Software Co. seed data + initial calculation
│   └── utils.ts                # Formatting helpers
└── data/
    └── models.db               # SQLite database (auto-created, git-ignored)
```

---

## Calculation Engine

`lib/model-engine.ts` is a purely functional, synchronous TypeScript engine:

```ts
calculateModel(assumptions, periods, scenario) => { income, balance, cashflow, valuation }
```

It takes a flat array of assumptions and a scenario (`base | bull | bear`), runs all calculations in memory, and returns structured output. It has no side effects and no async — all DB writes happen in the API layer. The balance sheet is derived to guarantee Assets = Liabilities + Equity by construction.

---

## License

MIT
