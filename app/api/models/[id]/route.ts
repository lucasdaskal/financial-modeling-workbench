import { NextResponse } from 'next/server';
import { initDb } from '@/lib/db';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  try {
    const db = initDb();
    const model = db.prepare('SELECT * FROM models WHERE id = ?').get(params.id);
    if (!model) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const assumptions = db
      .prepare('SELECT * FROM assumptions WHERE model_id = ? ORDER BY section, row_order')
      .all(params.id);
    return NextResponse.json({ model, assumptions });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
