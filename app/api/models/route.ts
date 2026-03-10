import { NextResponse } from 'next/server';
import { seedDatabase } from '@/lib/seed';
import { initDb } from '@/lib/db';

export async function GET() {
  try {
    seedDatabase();
    const db = initDb();
    const models = db.prepare('SELECT * FROM models ORDER BY updated_at DESC').all();
    return NextResponse.json(models);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
