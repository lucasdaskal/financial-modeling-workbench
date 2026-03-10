import { NextResponse } from 'next/server';
import { initDb } from '@/lib/db';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  try {
    const db = initDb();
    const rows = db
      .prepare('SELECT * FROM valuation WHERE model_id = ? ORDER BY scenario, method, output_label')
      .all(params.id);
    return NextResponse.json(rows);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
