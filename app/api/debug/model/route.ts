import { NextResponse } from 'next/server';
import { seedDatabase } from '@/lib/seed';
import { initDb } from '@/lib/db';

export async function GET() {
  try {
    seedDatabase();
    const db = initDb();
    const models = db.prepare('SELECT * FROM models').all();
    const assumptionCount = (db.prepare('SELECT COUNT(*) as count FROM assumptions').get() as { count: number }).count;
    const statementCount = (db.prepare('SELECT COUNT(*) as count FROM statements').get() as { count: number }).count;
    const valuationCount = (db.prepare('SELECT COUNT(*) as count FROM valuation').get() as { count: number }).count;
    const sample = db.prepare("SELECT * FROM statements WHERE scenario='base' AND statement_type='income' AND period_label='2025' ORDER BY row_order LIMIT 6").all();
    return NextResponse.json({ ok: true, models, counts: { assumptions: assumptionCount, statements: statementCount, valuation: valuationCount }, sample });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
