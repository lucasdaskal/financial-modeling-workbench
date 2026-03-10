import { NextResponse } from 'next/server';
import { initDb } from '@/lib/db';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const db = initDb();
  const model = db.prepare('SELECT * FROM models WHERE id = ?').get(params.id);
  const assumptions = db.prepare('SELECT * FROM assumptions WHERE model_id = ?').all(params.id);
  const statements = db.prepare('SELECT * FROM statements WHERE model_id = ?').all(params.id);
  const valuation = db.prepare('SELECT * FROM valuation WHERE model_id = ?').all(params.id);

  const payload = JSON.stringify({ model, assumptions, statements, valuation }, null, 2);
  return new NextResponse(payload, {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="acme-model.json"',
    },
  });
}
