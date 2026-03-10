'use client';
import { useState, useEffect } from 'react';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine,
} from 'recharts';

interface StatRow { line_item: string; period_label: string; value: number; }

const PERIODS = ['2025', '2026', '2027', '2028', '2029'];
const TOOLTIP_STYLE = { backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px', color: '#e5e7eb', fontSize: '12px' };

function useStatements(type: string, scenario: string) {
  const [data, setData] = useState<StatRow[]>([]);
  useEffect(() => {
    fetch(`/api/models/1/statements?type=${type}&scenario=${scenario}`)
      .then((r) => r.json())
      .then((d) => setData(Array.isArray(d) ? d : []));
  }, [type, scenario]);
  return data;
}

function getVal(rows: StatRow[], lineItem: string, period: string): number {
  return rows.find((r) => r.line_item === lineItem && r.period_label === period)?.value ?? 0;
}

export default function ChartsPage() {
  const baseIncome = useStatements('income', 'base');
  const bullIncome = useStatements('income', 'bull');
  const bearIncome = useStatements('income', 'bear');
  const baseCF = useStatements('cashflow', 'base');

  const revenueData = PERIODS.map((p) => ({
    period: p,
    Bear: getVal(bearIncome, 'Revenue', p) / 1e6,
    Base: getVal(baseIncome, 'Revenue', p) / 1e6,
    Bull: getVal(bullIncome, 'Revenue', p) / 1e6,
  }));

  const marginData = PERIODS.map((p) => ({
    period: p,
    'Gross Margin': getVal(baseIncome, 'Gross Margin %', p),
    'EBITDA Margin': getVal(baseIncome, 'EBITDA Margin %', p),
    'Net Margin': getVal(baseIncome, 'Net Margin %', p),
  }));

  const cfData = PERIODS.map((p) => ({
    period: p,
    'Operating CF': getVal(baseCF, 'Cash from Operations', p) / 1e6,
    'Investing CF': getVal(baseCF, 'Cash from Investing', p) / 1e6,
    'Net Change': getVal(baseCF, 'Net Change in Cash', p) / 1e6,
  }));

  const waterfallData = PERIODS.map((p) => ({
    period: p,
    Revenue: getVal(baseIncome, 'Revenue', p) / 1e6,
    'Gross Profit': getVal(baseIncome, 'Gross Profit', p) / 1e6,
    EBITDA: getVal(baseIncome, 'EBITDA', p) / 1e6,
    'Net Income': getVal(baseIncome, 'Net Income', p) / 1e6,
  }));

  const fmtM = (v: number) => `$${Number(v).toFixed(1)}M`;
  const fmtPct = (v: number) => `${Number(v).toFixed(1)}%`;

  const chartCard = (title: string, subtitle: string, children: React.ReactNode) => (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
      </div>
      {children}
    </div>
  );

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Charts</h1>
        <p className="text-sm text-gray-400 mt-1">Visual story of the Acme Software Co. financial model</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Fan */}
        {chartCard('Revenue Projection — Scenario Fan', 'Bear floor · Base midline · Bull ceiling', (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="period" stroke="#6b7280" tick={{ fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}M`} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: unknown) => [fmtM(v as number), '']} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Area type="monotone" dataKey="Bull" stroke="#4ade80" fill="#4ade8018" strokeWidth={2} />
              <Area type="monotone" dataKey="Base" stroke="#f59e0b" fill="#f59e0b15" strokeWidth={2} />
              <Area type="monotone" dataKey="Bear" stroke="#f87171" fill="#f8717115" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        ))}

        {/* Margin Progression */}
        {chartCard('Margin Progression', 'Gross · EBITDA · Net margins across 5 years (Base Case)', (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={marginData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="period" stroke="#6b7280" tick={{ fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} domain={['auto', 'auto']} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: unknown) => [fmtPct(v as number), '']} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <ReferenceLine y={0} stroke="#374151" />
              <Line type="monotone" dataKey="Gross Margin" stroke="#4ade80" strokeWidth={2} dot={{ r: 3, fill: '#4ade80' }} />
              <Line type="monotone" dataKey="EBITDA Margin" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3, fill: '#f59e0b' }} />
              <Line type="monotone" dataKey="Net Margin" stroke="#60a5fa" strokeWidth={2} dot={{ r: 3, fill: '#60a5fa' }} />
            </LineChart>
          </ResponsiveContainer>
        ))}

        {/* Cash Flow Bridge */}
        {chartCard('Cash Flow Bridge', 'Operating · Investing · Net change by year (Base Case)', (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={cfData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="period" stroke="#6b7280" tick={{ fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}M`} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: unknown) => [fmtM(v as number), '']} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <ReferenceLine y={0} stroke="#374151" />
              <Bar dataKey="Operating CF" fill="#4ade80" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Investing CF" fill="#f87171" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Net Change" fill="#60a5fa" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ))}

        {/* Revenue to Net Income */}
        {chartCard('Revenue Waterfall', 'From top-line revenue down to Net Income (Base Case)', (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={waterfallData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="period" stroke="#6b7280" tick={{ fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}M`} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: unknown) => [fmtM(v as number), '']} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Revenue" fill="#6b7280" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Gross Profit" fill="#a78bfa" radius={[3, 3, 0, 0]} />
              <Bar dataKey="EBITDA" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Net Income" fill="#4ade80" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ))}
      </div>
    </div>
  );
}
