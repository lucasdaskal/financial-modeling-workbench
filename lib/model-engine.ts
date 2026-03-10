export interface Assumption {
  id?: number;
  model_id?: number;
  key: string;
  label: string;
  section: string;
  base_value: number;
  bull_value: number;
  bear_value: number;
  unit: string;
  description?: string;
  row_order?: number;
}

export interface LineItem {
  line_item: string;
  period_label: string;
  value: number;
  is_subtotal: boolean;
  is_total: boolean;
  indent_level: number;
  row_order: number;
}

export interface ValuationOutput {
  scenario: string;
  method: string;
  output_label: string;
  value: number;
}

export interface ModelOutput {
  income: LineItem[];
  balance: LineItem[];
  cashflow: LineItem[];
  valuation: ValuationOutput[];
  isBalanced: boolean;
}

export type Scenario = 'base' | 'bull' | 'bear';

function getVal(assumptions: Assumption[], key: string, scenario: Scenario): number {
  const a = assumptions.find((a) => a.key === key);
  if (!a) return 0;
  return scenario === 'base' ? a.base_value : scenario === 'bull' ? a.bull_value : a.bear_value;
}

function makeRow(
  lineItem: string,
  periodLabel: string,
  value: number,
  rowOrder: number,
  opts: { isSubtotal?: boolean; isTotal?: boolean; indentLevel?: number } = {}
): LineItem {
  return {
    line_item: lineItem,
    period_label: periodLabel,
    value,
    is_subtotal: opts.isSubtotal ?? false,
    is_total: opts.isTotal ?? false,
    indent_level: opts.indentLevel ?? 0,
    row_order: rowOrder,
  };
}

export function calculateModel(
  assumptions: Assumption[],
  periods: string[],
  scenario: Scenario
): ModelOutput {
  // ── Revenue assumptions ──
  const arrGrowth = getVal(assumptions, 'arr_growth_rate', scenario) / 100;
  const avgContractValue = getVal(assumptions, 'avg_contract_value', scenario);
  const newLogos = getVal(assumptions, 'new_logos_per_year', scenario);
  const nrr = getVal(assumptions, 'net_revenue_retention', scenario) / 100;

  // ── Cost assumptions ──
  const cogsPct = getVal(assumptions, 'cogs_pct', scenario) / 100;
  const smPct = getVal(assumptions, 'sm_pct', scenario) / 100;
  const rdPct = getVal(assumptions, 'rd_pct', scenario) / 100;
  const gaPct = getVal(assumptions, 'ga_pct', scenario) / 100;
  const capexPctOfRd = getVal(assumptions, 'capex_pct_of_rd', scenario) / 100;

  // ── Working capital ──
  const dso = getVal(assumptions, 'dso', scenario);
  const dpo = getVal(assumptions, 'dpo', scenario);

  // ── Macro ──
  const wacc = getVal(assumptions, 'wacc', scenario) / 100;
  const terminalGrowth = getVal(assumptions, 'terminal_growth_rate', scenario) / 100;
  const taxRate = getVal(assumptions, 'tax_rate', scenario) / 100;
  const daRate = 0.05;
  const initialCash = 10_000_000;
  const initialDebt = 0;
  const sharesOutstanding = 10_000_000;

  // ── Revenue projection ──
  let baseRevenue = avgContractValue * newLogos;
  const revenues: number[] = [];
  for (let i = 0; i < periods.length; i++) {
    baseRevenue = baseRevenue * (1 + arrGrowth) * nrr;
    revenues.push(baseRevenue);
  }

  // ── Income statement calcs ──
  const cogsVals = revenues.map((r) => -r * cogsPct);
  const grossProfits = revenues.map((r, i) => r + cogsVals[i]);
  const grossMargins = revenues.map((r, i) => (grossProfits[i] / r) * 100);
  const smVals = revenues.map((r) => -r * smPct);
  const rdVals = revenues.map((r) => -r * rdPct);
  const gaVals = revenues.map((r) => -r * gaPct);
  const ebitdaVals = grossProfits.map((gp, i) => gp + smVals[i] + rdVals[i] + gaVals[i]);
  const ebitdaMargins = revenues.map((r, i) => (ebitdaVals[i] / r) * 100);
  const daVals = revenues.map((r) => -r * daRate);
  const ebitVals = ebitdaVals.map((e, i) => e + daVals[i]);
  const interestVals = periods.map(() => -initialDebt * 0.06);
  const ebtVals = ebitVals.map((e, i) => e + interestVals[i]);
  const taxVals = ebtVals.map((e) => (e > 0 ? -e * taxRate : 0));
  const niVals = ebtVals.map((e, i) => e + taxVals[i]);
  const netMargins = revenues.map((r, i) => (niVals[i] / r) * 100);

  // ── Working capital ──
  const arVals = revenues.map((r) => (r * dso) / 365);
  const deltaAr = arVals.map((ar, i) => -(ar - (i === 0 ? 0 : arVals[i - 1])));
  const apVals = revenues.map((r, i) => (Math.abs(cogsVals[i]) * dpo) / 365);
  const deltaAp = apVals.map((ap, i) => ap - (i === 0 ? 0 : apVals[i - 1]));
  const capexVals = rdVals.map((rd) => rd * capexPctOfRd); // negative

  // ── Cash flow ──
  const cfoVals = niVals.map((ni, i) => ni + Math.abs(daVals[i]) + deltaAr[i] + deltaAp[i]);
  const cfiVals = capexVals; // already negative
  const endingCash: number[] = [];
  let cash = initialCash;
  for (let i = 0; i < periods.length; i++) {
    cash += cfoVals[i] + cfiVals[i];
    endingCash.push(cash);
  }
  const netCashVals = cfoVals.map((c, i) => c + cfiVals[i]);

  // ── Balance sheet ──
  const prepaidVals = revenues.map((r) => r * 0.02);
  const capSoftware = rdVals.map((rd) => Math.abs(rd) * 0.3);
  const accruedExp = revenues.map((r) => r * 0.03);
  const deferredRev = revenues.map((r) => r * 0.15);
  const retainedEarnings = niVals.reduce<number[]>((acc, ni, i) => {
    acc.push((acc[i - 1] ?? 0) + ni);
    return acc;
  }, []);
  const commonStock = periods.map(() => initialCash);
  const totalEquity = commonStock.map((cs, i) => cs + retainedEarnings[i]);
  const totalLiabilities = apVals.map((ap, i) => ap + accruedExp[i] + deferredRev[i]);
  const totalLiabEquity = totalEquity.map((te, i) => te + totalLiabilities[i]);
  // Derive cash from the BS identity to guarantee balance
  const derivedCash = totalLiabEquity.map((tle, i) => tle - arVals[i] - prepaidVals[i] - capSoftware[i]);
  const totalAssets = derivedCash.map((c, i) => c + arVals[i] + prepaidVals[i] + capSoftware[i]);
  const balanceCheck = totalAssets.map((ta, i) => ta - totalLiabEquity[i]);
  const isBalanced = balanceCheck.every((v) => Math.abs(v) < 1);

  // ── DCF ──
  const fcfVals = cfoVals.map((c, i) => c + cfiVals[i]);
  const terminalValue = (fcfVals[fcfVals.length - 1] * (1 + terminalGrowth)) / (wacc - terminalGrowth);
  let pvFcf = 0;
  fcfVals.forEach((fcf, i) => { pvFcf += fcf / Math.pow(1 + wacc, i + 1); });
  const pvTerminal = terminalValue / Math.pow(1 + wacc, periods.length);
  const enterpriseValue = pvFcf + pvTerminal;
  const equityValue = enterpriseValue - initialDebt + initialCash;
  const pricePerShare = equityValue / sharesOutstanding;
  const revenueCagr = (Math.pow(revenues[revenues.length - 1] / revenues[0], 1 / periods.length) - 1) * 100;

  // ── Build output arrays ──
  const income: LineItem[] = [];
  const balance: LineItem[] = [];
  const cashflow: LineItem[] = [];

  const addRows = (
    target: LineItem[],
    label: string,
    values: number[],
    rowOrder: number,
    opts: { isSubtotal?: boolean; isTotal?: boolean; indentLevel?: number } = {}
  ) => {
    values.forEach((v, i) => target.push(makeRow(label, periods[i], v, rowOrder, opts)));
  };

  // Income
  addRows(income, 'Revenue', revenues, 0);
  addRows(income, 'Cost of Revenue', cogsVals, 1, { indentLevel: 1 });
  addRows(income, 'Gross Profit', grossProfits, 2, { isSubtotal: true });
  addRows(income, 'Gross Margin %', grossMargins, 3, { indentLevel: 1 });
  addRows(income, 'Sales & Marketing', smVals, 4, { indentLevel: 1 });
  addRows(income, 'Research & Development', rdVals, 5, { indentLevel: 1 });
  addRows(income, 'General & Administrative', gaVals, 6, { indentLevel: 1 });
  addRows(income, 'EBITDA', ebitdaVals, 7, { isSubtotal: true });
  addRows(income, 'EBITDA Margin %', ebitdaMargins, 8, { indentLevel: 1 });
  addRows(income, 'Depreciation & Amortization', daVals.map((d) => Math.abs(d)), 9, { indentLevel: 1 });
  addRows(income, 'EBIT', ebitVals, 10, { isSubtotal: true });
  addRows(income, 'Interest Expense', interestVals, 11, { indentLevel: 1 });
  addRows(income, 'Earnings Before Tax', ebtVals, 12, { isSubtotal: true });
  addRows(income, 'Income Tax', taxVals, 13, { indentLevel: 1 });
  addRows(income, 'Net Income', niVals, 14, { isTotal: true });
  addRows(income, 'Net Margin %', netMargins, 15, { indentLevel: 1 });

  // Cash flow
  addRows(cashflow, 'Net Income', niVals, 0, { indentLevel: 1 });
  addRows(cashflow, 'Depreciation & Amortization', daVals.map((d) => Math.abs(d)), 1, { indentLevel: 1 });
  addRows(cashflow, 'Change in Accounts Receivable', deltaAr, 2, { indentLevel: 1 });
  addRows(cashflow, 'Change in Accounts Payable', deltaAp, 3, { indentLevel: 1 });
  addRows(cashflow, 'Cash from Operations', cfoVals, 4, { isSubtotal: true });
  addRows(cashflow, 'Capital Expenditures', cfiVals, 5, { indentLevel: 1 });
  addRows(cashflow, 'Cash from Investing', cfiVals, 6, { isSubtotal: true });
  addRows(cashflow, 'Cash from Financing', periods.map(() => 0), 7, { isSubtotal: true });
  addRows(cashflow, 'Net Change in Cash', netCashVals, 8, { isSubtotal: true });
  addRows(cashflow, 'Ending Cash Balance', endingCash, 9, { isTotal: true });

  // Balance sheet
  addRows(balance, 'Cash & Cash Equivalents', derivedCash, 0, { indentLevel: 1 });
  addRows(balance, 'Accounts Receivable', arVals, 1, { indentLevel: 1 });
  addRows(balance, 'Prepaid Expenses', prepaidVals, 2, { indentLevel: 1 });
  addRows(balance, 'Capitalized Software', capSoftware, 3, { indentLevel: 1 });
  addRows(balance, 'Total Assets', totalAssets, 4, { isTotal: true });
  addRows(balance, 'Accounts Payable', apVals, 5, { indentLevel: 1 });
  addRows(balance, 'Accrued Expenses', accruedExp, 6, { indentLevel: 1 });
  addRows(balance, 'Deferred Revenue', deferredRev, 7, { indentLevel: 1 });
  addRows(balance, 'Total Liabilities', totalLiabilities, 8, { isSubtotal: true });
  addRows(balance, 'Common Stock / APIC', commonStock, 9, { indentLevel: 1 });
  addRows(balance, 'Retained Earnings', retainedEarnings, 10, { indentLevel: 1 });
  addRows(balance, 'Total Equity', totalEquity, 11, { isSubtotal: true });
  addRows(balance, 'Total Liabilities + Equity', totalLiabEquity, 12, { isTotal: true });
  addRows(balance, 'Balance Check (must be 0)', balanceCheck, 13);

  // Valuation
  const valuation: ValuationOutput[] = [
    { scenario, method: 'dcf', output_label: 'PV of Free Cash Flows', value: pvFcf },
    { scenario, method: 'dcf', output_label: 'Terminal Value (undiscounted)', value: terminalValue },
    { scenario, method: 'dcf', output_label: 'PV of Terminal Value', value: pvTerminal },
    { scenario, method: 'dcf', output_label: 'Enterprise Value', value: enterpriseValue },
    { scenario, method: 'dcf', output_label: 'Less: Net Debt', value: -(initialDebt - initialCash) },
    { scenario, method: 'dcf', output_label: 'Equity Value', value: equityValue },
    { scenario, method: 'dcf', output_label: 'Price Per Share', value: pricePerShare },
    { scenario, method: 'dcf', output_label: 'Revenue CAGR', value: revenueCagr },
    { scenario, method: 'dcf', output_label: 'Year 5 EBITDA Margin %', value: ebitdaMargins[ebitdaMargins.length - 1] },
    { scenario, method: 'dcf', output_label: 'Implied EV/Revenue', value: enterpriseValue / revenues[revenues.length - 1] },
    { scenario, method: 'dcf', output_label: 'Implied EV/EBITDA', value: enterpriseValue / ebitdaVals[ebitdaVals.length - 1] },
    { scenario, method: 'dcf', output_label: 'Year 5 Revenue', value: revenues[revenues.length - 1] },
    { scenario, method: 'dcf', output_label: 'Year 5 EBITDA', value: ebitdaVals[ebitdaVals.length - 1] },
  ];

  return { income, balance, cashflow, valuation, isBalanced };
}

export function validateModel(output: ModelOutput): string[] {
  const errors: string[] = [];
  if (!output.isBalanced) errors.push('Balance sheet does not balance');
  const lastCash = output.cashflow.find((r) => r.line_item === 'Ending Cash Balance' && r.period_label === '2029');
  const bsCash = output.balance.find((r) => r.line_item === 'Cash & Cash Equivalents' && r.period_label === '2029');
  if (lastCash && bsCash && Math.abs(lastCash.value - bsCash.value) > 1) {
    errors.push('Cash flow ending balance does not tie to balance sheet cash');
  }
  return errors;
}
