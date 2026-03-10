import { initDb } from './db';
import { calculateModel } from './model-engine';
import type { Assumption } from './model-engine';

const PERIODS = ['2025', '2026', '2027', '2028', '2029'];

const ACME_ASSUMPTIONS: Omit<Assumption, 'id' | 'model_id'>[] = [
  // Revenue
  { section: 'revenue', key: 'arr_growth_rate', label: 'ARR Growth Rate', base_value: 45, bull_value: 65, bear_value: 25, unit: '%', description: 'Year-over-year ARR growth rate', row_order: 1 },
  { section: 'revenue', key: 'avg_contract_value', label: 'Average Contract Value', base_value: 50000, bull_value: 60000, bear_value: 40000, unit: '$', description: 'Average annual contract value per customer', row_order: 2 },
  { section: 'revenue', key: 'new_logos_per_year', label: 'New Logos / Year', base_value: 80, bull_value: 120, bear_value: 50, unit: '#', description: 'New customers signed per year', row_order: 3 },
  { section: 'revenue', key: 'net_revenue_retention', label: 'Net Revenue Retention', base_value: 115, bull_value: 125, bear_value: 100, unit: '%', description: 'NRR including expansions minus churn', row_order: 4 },
  { section: 'revenue', key: 'churn_rate', label: 'Gross Churn Rate', base_value: 8, bull_value: 5, bear_value: 15, unit: '%', description: 'Annual gross revenue churn', row_order: 5 },
  // Costs
  { section: 'costs', key: 'cogs_pct', label: 'COGS % of Revenue', base_value: 20, bull_value: 18, bear_value: 25, unit: '%', description: 'Hosting, support, infrastructure as % of revenue', row_order: 1 },
  { section: 'costs', key: 'sm_pct', label: 'S&M % of Revenue', base_value: 35, bull_value: 30, bear_value: 45, unit: '%', description: 'Sales & Marketing as % of revenue', row_order: 2 },
  { section: 'costs', key: 'rd_pct', label: 'R&D % of Revenue', base_value: 25, bull_value: 22, bear_value: 30, unit: '%', description: 'Research & Development as % of revenue', row_order: 3 },
  { section: 'costs', key: 'ga_pct', label: 'G&A % of Revenue', base_value: 12, bull_value: 10, bear_value: 15, unit: '%', description: 'General & Administrative as % of revenue', row_order: 4 },
  // CapEx
  { section: 'capex', key: 'capex_pct_of_rd', label: 'Capitalized Dev as % of R&D', base_value: 30, bull_value: 25, bear_value: 35, unit: '%', description: 'R&D spend capitalized as software development costs', row_order: 1 },
  // Working Capital
  { section: 'working_capital', key: 'dso', label: 'Days Sales Outstanding', base_value: 45, bull_value: 35, bear_value: 60, unit: 'days', description: 'Average days to collect customer payments', row_order: 1 },
  { section: 'working_capital', key: 'dpo', label: 'Days Payable Outstanding', base_value: 30, bull_value: 35, bear_value: 25, unit: 'days', description: 'Average days to pay vendors', row_order: 2 },
  // Macro
  { section: 'macro', key: 'wacc', label: 'Discount Rate (WACC)', base_value: 12, bull_value: 10, bear_value: 15, unit: '%', description: 'Weighted average cost of capital', row_order: 1 },
  { section: 'macro', key: 'terminal_growth_rate', label: 'Terminal Growth Rate', base_value: 3, bull_value: 4, bear_value: 2, unit: '%', description: 'Long-run perpetuity growth rate', row_order: 2 },
  { section: 'macro', key: 'tax_rate', label: 'Effective Tax Rate', base_value: 25, bull_value: 22, bear_value: 28, unit: '%', description: 'Effective corporate income tax rate', row_order: 3 },
];

export function seedDatabase(): void {
  const db = initDb();

  const existing = db.prepare('SELECT COUNT(*) as count FROM models').get() as { count: number };
  if (existing.count > 0) return;

  const modelResult = db
    .prepare('INSERT INTO models (name, description, type) VALUES (?, ?, ?)')
    .run('Acme Software Co.', 'SaaS 5-year financial model · 2025–2029', 'three_statement');

  const modelId = modelResult.lastInsertRowid as number;

  const insertAssumption = db.prepare(`
    INSERT INTO assumptions (model_id, section, key, label, base_value, bull_value, bear_value, unit, description, row_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const a of ACME_ASSUMPTIONS) {
    insertAssumption.run(modelId, a.section, a.key, a.label, a.base_value, a.bull_value, a.bear_value, a.unit, a.description ?? null, a.row_order ?? 0);
  }

  // Calculate and persist results
  const scenarios: Array<'base' | 'bull' | 'bear'> = ['base', 'bull', 'bear'];
  const insertStatement = db.prepare(`
    INSERT INTO statements (model_id, scenario, statement_type, line_item, period_label, value, is_subtotal, is_total, indent_level, row_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertValuation = db.prepare(`
    INSERT INTO valuation (model_id, scenario, method, output_label, value)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const scenario of scenarios) {
    const output = calculateModel(ACME_ASSUMPTIONS as Assumption[], PERIODS, scenario);

    for (const item of output.income) {
      insertStatement.run(modelId, scenario, 'income', item.line_item, item.period_label, item.value, item.is_subtotal ? 1 : 0, item.is_total ? 1 : 0, item.indent_level, item.row_order);
    }
    for (const item of output.balance) {
      insertStatement.run(modelId, scenario, 'balance', item.line_item, item.period_label, item.value, item.is_subtotal ? 1 : 0, item.is_total ? 1 : 0, item.indent_level, item.row_order);
    }
    for (const item of output.cashflow) {
      insertStatement.run(modelId, scenario, 'cashflow', item.line_item, item.period_label, item.value, item.is_subtotal ? 1 : 0, item.is_total ? 1 : 0, item.indent_level, item.row_order);
    }
    for (const v of output.valuation) {
      insertValuation.run(modelId, v.scenario, v.method, v.output_label, v.value);
    }
  }
}
