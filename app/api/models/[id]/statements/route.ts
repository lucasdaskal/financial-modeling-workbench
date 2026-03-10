import { NextResponse } from 'next/server';
import { initDb } from '@/lib/db';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const { searchParams } = new URL(req.url);
    const scenario = searchParams.get('scenario') ?? 'base';
    const type = searchParams.get('type') ?? 'income';
    const db = initDb();
    const rows = db
      .prepare('SELECT * FROM statements WHERE model_id = ? AND scenario = ? AND statement_type = ? ORDER BY row_order, period_label')
      .all(params.id, scenario, type);
    return NextResponse.json(rows);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
