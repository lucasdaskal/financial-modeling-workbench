'use client';
import { useState, useEffect } from 'react';

interface StatRow {
  line_item: string;
  period_label: string;
  value: number;
  is_subtotal: number;
  is_total: number;
  indent_level: number;
  row_order: number;
}

const PERIODS = ['2025', '2026', '2027', '2028', '2029'];

const STATEMENT_TYPES = [
  { key: 'income', label: 'Income Statement' },
  { key: 'balance', label: 'Balance Sheet' },
  { key: 'cashflow', label: 'Cash Flow' },
];

const SCENARIOS = [
  { key: 'bear', label: 'Bear', headerClass: 'text-red-400' },
  { key: 'base', label: 'Base', headerClass: 'text-amber-400' },
  { key: 'bull', label: 'Bull', headerClass: 'text-green-400' },
];

function formatVal(value: number, lineItem: string): string {
  if (lineItem.includes('%')) return `${value.toFixed(1)}%`;
  const abs = Math.abs(value);
  const neg = value < 0 ? '(' : '';
  const end = value < 0 ? ')' : '';
  if (abs >= 1_000_000) return `${neg}$${(abs / 1_000_000).toFixed(1)}M${end}`;
  if (abs >= 1_000) return `${neg}$${(abs / 1_000).toFixed(0)}K${end}`;
  return `${neg}$${abs.toFixed(0)}${end}`;
}

export default function StatementsPage() {
  const [stmtType, setStmtType] = useState('income');
  const [scenario, setScenario] = useState('base');
  const [rows, setRows] = useState<StatRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/models/1/statements?type=${stmtType}&scenario=${scenario}`)
      .then((r) => r.json())
      .then((data) => { setRows(Array.isArray(data) ? data : []); })
      .finally(() => setLoading(false));
  }, [stmtType, scenario]);

  // Pivot rows into { lineItem → { period → value } }
  const lineItemOrder: string[] = [];
  const valueMap: Record<string, Record<string, number>> = {};
  const metaMap: Record<string, StatRow> = {};

  rows.forEach((r) => {
    if (!valueMap[r.line_item]) {
      valueMap[r.line_item] = {};
      lineItemOrder.push(r.line_item);
      metaMap[r.line_item] = r;
    }
    valueMap[r.line_item][r.period_label] = r.value;
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Financial Statements</h1>
        <p className="text-sm text-gray-400 mt-1">3-statement model output · Acme Software Co.</p>
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded-lg p-1">
          {STATEMENT_TYPES.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setStmtType(key)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${stmtType === key ? 'bg-amber-500 text-gray-950' : 'text-gray-400 hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded-lg p-1">
          {SCENARIOS.map(({ key, label, headerClass }) => (
            <button
              key={key}
              onClick={() => setScenario(key)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${scenario === key ? `bg-gray-800 ${headerClass}` : 'text-gray-500 hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-x-auto">
        {loading ? (
          <div className="py-20 text-center text-gray-500 text-sm">Loading...</div>
        ) : (
          <table className="w-full text-sm min-w-[700px]">
            <thead>
              <tr className="bg-gray-800/60 border-b border-gray-700">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-56">Line Item</th>
                {PERIODS.map((p) => (
                  <th key={p} className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{p}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lineItemOrder.map((lineItem) => {
                const meta = metaMap[lineItem];
                const isTotal = meta?.is_total === 1;
                const isSubtotal = meta?.is_subtotal === 1;
                const isPct = lineItem.includes('%');
                const isCheck = lineItem.includes('Check');
                const indent = (meta?.indent_level ?? 0) * 20;

                return (
                  <tr
                    key={lineItem}
                    className={`border-b border-gray-800/40 hover:bg-gray-800/20 ${isTotal ? 'bg-gray-800/40 border-t border-gray-700' : isSubtotal ? 'border-t border-gray-700/50' : ''}`}
                  >
                    <td
                      className={`px-6 py-2.5 ${isTotal ? 'font-bold text-white' : isSubtotal ? 'font-semibold text-gray-200' : isPct ? 'italic text-gray-500 text-xs' : 'text-gray-300'}`}
                      style={{ paddingLeft: `${24 + indent}px` }}
                    >
                      {lineItem}
                    </td>
                    {PERIODS.map((period) => {
                      const val = valueMap[lineItem]?.[period];
                      const display = val !== undefined ? formatVal(val, lineItem) : '—';
                      const isGreenCheck = isCheck && Math.abs(val ?? 1) < 1;

                      return (
                        <td
                          key={period}
                          className={`px-4 py-2.5 text-right font-mono text-xs ${
                            isCheck
                              ? isGreenCheck ? 'text-green-400 font-semibold' : 'text-red-400 font-semibold'
                              : isTotal ? 'text-white font-bold'
                              : isSubtotal ? 'text-gray-100 font-semibold'
                              : isPct ? 'text-gray-500 italic'
                              : val !== undefined && val < 0 ? 'text-gray-400' : 'text-gray-200'
                          }`}
                        >
                          {display}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
