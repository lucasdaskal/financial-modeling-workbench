import { NextResponse } from 'next/server';
import { initDb } from '@/lib/db';
import { calculateModel } from '@/lib/model-engine';
import type { Assumption, Scenario } from '@/lib/model-engine';

const PERIODS = ['2025', '2026', '2027', '2028', '2029'];
const SCENARIOS: Scenario[] = ['base', 'bull', 'bear'];

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const db = initDb();
    const body = await req.json() as { key?: string; base_value?: number; bull_value?: number; bear_value?: number };

    if (body.key !== undefined) {
      db.prepare('UPDATE assumptions SET base_value = ?, bull_value = ?, bear_value = ? WHERE model_id = ? AND key = ?')
        .run(body.base_value, body.bull_value, body.bear_value, params.id, body.key);
      db.prepare('UPDATE models SET updated_at = datetime("now") WHERE id = ?').run(params.id);
    }

    const assumptions = db
      .prepare('SELECT * FROM assumptions WHERE model_id = ?')
      .all(params.id) as Assumption[];

    db.prepare('DELETE FROM statements WHERE model_id = ?').run(params.id);
    db.prepare('DELETE FROM valuation WHERE model_id = ?').run(params.id);

    const insertStmt = db.prepare(`
      INSERT INTO statements (model_id, scenario, statement_type, line_item, period_label, value, is_subtotal, is_total, indent_level, row_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertVal = db.prepare('INSERT INTO valuation (model_id, scenario, method, output_label, value) VALUES (?, ?, ?, ?, ?)');

    let isBalanced = true;
    for (const scenario of SCENARIOS) {
      const output = calculateModel(assumptions, PERIODS, scenario);
      if (!output.isBalanced) isBalanced = false;

      for (const item of output.income) {
        insertStmt.run(params.id, scenario, 'income', item.line_item, item.period_label, item.value, item.is_subtotal ? 1 : 0, item.is_total ? 1 : 0, item.indent_level, item.row_order);
      }
      for (const item of output.balance) {
        insertStmt.run(params.id, scenario, 'balance', item.line_item, item.period_label, item.value, item.is_subtotal ? 1 : 0, item.is_total ? 1 : 0, item.indent_level, item.row_order);
      }
      for (const item of output.cashflow) {
        insertStmt.run(params.id, scenario, 'cashflow', item.line_item, item.period_label, item.value, item.is_subtotal ? 1 : 0, item.is_total ? 1 : 0, item.indent_level, item.row_order);
      }
      for (const v of output.valuation) {
        insertVal.run(params.id, v.scenario, v.method, v.output_label, v.value);
      }
    }

    return NextResponse.json({ ok: true, isBalanced });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
