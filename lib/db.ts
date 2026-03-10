import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(process.cwd(), 'data', 'models.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
  }
  return _db;
}

export function initDb(): Database.Database {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS models (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL DEFAULT 'three_statement',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS assumptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      model_id INTEGER NOT NULL REFERENCES models(id) ON DELETE CASCADE,
      section TEXT NOT NULL,
      key TEXT NOT NULL,
      label TEXT NOT NULL,
      base_value REAL NOT NULL,
      bull_value REAL NOT NULL,
      bear_value REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT '%',
      description TEXT,
      row_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS projections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      model_id INTEGER NOT NULL REFERENCES models(id) ON DELETE CASCADE,
      scenario TEXT NOT NULL,
      period_label TEXT NOT NULL,
      period_index INTEGER NOT NULL,
      metric TEXT NOT NULL,
      value REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS statements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      model_id INTEGER NOT NULL REFERENCES models(id) ON DELETE CASCADE,
      scenario TEXT NOT NULL,
      statement_type TEXT NOT NULL,
      line_item TEXT NOT NULL,
      period_label TEXT NOT NULL,
      value REAL NOT NULL,
      is_subtotal INTEGER NOT NULL DEFAULT 0,
      is_total INTEGER NOT NULL DEFAULT 0,
      indent_level INTEGER NOT NULL DEFAULT 0,
      row_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS valuation (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      model_id INTEGER NOT NULL REFERENCES models(id) ON DELETE CASCADE,
      scenario TEXT NOT NULL,
      method TEXT NOT NULL,
      output_label TEXT NOT NULL,
      value REAL NOT NULL
    );
  `);

  return db;
}
