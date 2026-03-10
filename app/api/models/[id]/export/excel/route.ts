import { NextResponse } from 'next/server';
import { initDb } from '@/lib/db';
import ExcelJS from 'exceljs';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const db = initDb();
  const assumptions = db.prepare('SELECT * FROM assumptions WHERE model_id = ? ORDER BY section, row_order').all(params.id);
  const PERIODS = ['2025', '2026', '2027', '2028', '2029'];
  const SCENARIOS = ['base', 'bull', 'bear'];

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Financial Workbench';

  // --- Assumptions sheet ---
  const ws = wb.addWorksheet('Assumptions');
  ws.addRow(['Section', 'Label', 'Bear', 'Base', 'Bull', 'Unit', 'Description']).font = { bold: true };
  (assumptions as Record<string, unknown>[]).forEach((a) => {
    ws.addRow([a['section'], a['label'], a['bear_value'], a['base_value'], a['bull_value'], a['unit'], a['description'] ?? '']);
  });
  ws.getColumn(1).width = 20;
  ws.getColumn(2).width = 30;

  // --- Statement sheets ---
  for (const stmtType of ['income', 'balance', 'cashflow']) {
    const sheet = wb.addWorksheet(stmtType === 'income' ? 'Income Statement' : stmtType === 'balance' ? 'Balance Sheet' : 'Cash Flow');
    const headerRow = sheet.addRow(['Line Item', ...SCENARIOS.map((s) => PERIODS.map((p) => `${s.toUpperCase()} ${p}`)).flat()]);
    headerRow.font = { bold: true };

    const baseRows = db.prepare('SELECT * FROM statements WHERE model_id = ? AND scenario = ? AND statement_type = ? ORDER BY row_order').all(params.id, 'base', stmtType) as { line_item: string }[];
    const lineItems = Array.from(new Set(baseRows.map((r) => r.line_item)));

    lineItems.forEach((li) => {
      const rowData: (string | number)[] = [li];
      SCENARIOS.forEach((s) => {
        PERIODS.forEach((p) => {
          const r = db.prepare('SELECT value FROM statements WHERE model_id = ? AND scenario = ? AND statement_type = ? AND line_item = ? AND period_label = ?')
            .get(params.id, s, stmtType, li, p) as { value: number } | undefined;
          rowData.push(r?.value ?? 0);
        });
      });
      sheet.addRow(rowData);
    });
    sheet.getColumn(1).width = 35;
  }

  // --- Valuation sheet ---
  const vs = wb.addWorksheet('DCF Valuation');
  vs.addRow(['Metric', 'Bear', 'Base', 'Bull']).font = { bold: true };
  const valRows = db.prepare('SELECT DISTINCT output_label FROM valuation WHERE model_id = ? ORDER BY id').all(params.id) as { output_label: string }[];
  valRows.forEach(({ output_label }) => {
    const row = [output_label];
    for (const s of SCENARIOS) {
      const v = db.prepare('SELECT value FROM valuation WHERE model_id = ? AND scenario = ? AND output_label = ?').get(params.id, s, output_label) as { value: number } | undefined;
      row.push(String(v?.value?.toFixed(2) ?? '—'));
    }
    vs.addRow(row);
  });
  vs.getColumn(1).width = 35;

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="acme-model.xlsx"',
    },
  });
}
