'use client';
import { useState, useEffect } from 'react';

interface ValRow { scenario: string; method: string; output_label: string; value: number; }

function fmtVal(value: number, label: string): string {
  if (label.includes('Share')) return `$${value.toFixed(2)}`;
  if (label.includes('CAGR') || label.includes('Margin')) return `${value.toFixed(1)}%`;
  if (label.includes('EV/')) return `${value.toFixed(1)}x`;
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

const SCENARIOS = [
  { key: 'bear', label: 'Bear Case', borderClass: 'border-red-500/25', bgClass: 'bg-red-500/5', badgeClass: 'bg-red-500/10 text-red-400 border-red-500/20', valueClass: 'text-red-300' },
  { key: 'base', label: 'Base Case', borderClass: 'border-amber-500/25', bgClass: 'bg-amber-500/5', badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/20', valueClass: 'text-amber-300' },
  { key: 'bull', label: 'Bull Case', borderClass: 'border-green-500/25', bgClass: 'bg-green-500/5', badgeClass: 'bg-green-500/10 text-green-400 border-green-500/20', valueClass: 'text-green-300' },
];

const DCF_BRIDGE = ['PV of Free Cash Flows', 'PV of Terminal Value', 'Enterprise Value', 'Less: Net Debt', 'Equity Value', 'Price Per Share'];
const KEY_METRICS = ['Enterprise Value', 'Equity Value', 'Price Per Share', 'Revenue CAGR', 'Year 5 EBITDA Margin %', 'Implied EV/Revenue', 'Implied EV/EBITDA', 'Year 5 Revenue', 'Year 5 EBITDA'];

export default function ValuationPage() {
  const [data, setData] = useState<ValRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/models/1/valuation')
      .then((r) => r.json())
      .then((d) => { setData(Array.isArray(d) ? d : []); })
      .finally(() => setLoading(false));
  }, []);

  const get = (scenario: string, label: string) => {
    const item = data.find((d) => d.scenario === scenario && d.output_label === label);
    return item ? fmtVal(item.value, label) : '—';
  };

  if (loading) return <div className="py-20 text-center text-gray-500">Loading valuation data...</div>;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">DCF Valuation</h1>
        <p className="text-sm text-gray-400 mt-1">Discounted cash flow analysis · Acme Software Co.</p>
      </div>

      {/* Scenario summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {SCENARIOS.map(({ key, label, borderClass, bgClass, badgeClass, valueClass }) => (
          <div key={key} className={`border rounded-xl p-6 ${borderClass} ${bgClass}`}>
            <span className={`inline-block text-xs font-semibold border rounded-full px-2.5 py-1 mb-4 ${badgeClass}`}>{label}</span>
            <div className="space-y-4">
              {['Enterprise Value', 'Equity Value', 'Price Per Share'].map((metric) => (
                <div key={metric}>
                  <div className="text-xs text-gray-500 mb-0.5">{metric}</div>
                  <div className={`text-2xl font-bold ${valueClass}`}>{get(key, metric)}</div>
                </div>
              ))}
              <div className="pt-3 border-t border-gray-700/50 space-y-2">
                {['Revenue CAGR', 'Year 5 EBITDA Margin %'].map((metric) => (
                  <div key={metric} className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">{metric}</span>
                    <span className={`text-sm font-semibold ${valueClass}`}>{get(key, metric)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* DCF bridge */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-gray-800">
          <h3 className="text-sm font-semibold text-white">DCF Valuation Bridge</h3>
          <p className="text-xs text-gray-500 mt-0.5">How free cash flows and terminal value sum to equity value</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-800/40 border-b border-gray-700">
              <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Component</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-red-400 uppercase tracking-wider">Bear</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-amber-400 uppercase tracking-wider">Base</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-green-400 uppercase tracking-wider">Bull</th>
            </tr>
          </thead>
          <tbody>
            {DCF_BRIDGE.map((metric) => {
              const isKey = metric === 'Enterprise Value' || metric === 'Equity Value' || metric === 'Price Per Share';
              return (
                <tr key={metric} className={`border-b border-gray-800/40 hover:bg-gray-800/20 ${isKey ? 'bg-gray-800/30' : ''}`}>
                  <td className={`px-6 py-3 ${isKey ? 'font-semibold text-white' : 'text-gray-400'}`}>{metric}</td>
                  {['bear', 'base', 'bull'].map((s) => (
                    <td key={s} className={`px-4 py-3 text-right font-mono ${isKey ? 'text-white font-bold' : 'text-gray-300'}`}>
                      {get(s, metric)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Key metrics */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800">
          <h3 className="text-sm font-semibold text-white">Key Metrics by Scenario</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-800/40 border-b border-gray-700">
              <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Metric</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-red-400 uppercase tracking-wider">Bear</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-amber-400 uppercase tracking-wider">Base</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-green-400 uppercase tracking-wider">Bull</th>
            </tr>
          </thead>
          <tbody>
            {KEY_METRICS.map((metric) => (
              <tr key={metric} className="border-b border-gray-800/40 hover:bg-gray-800/20">
                <td className="px-6 py-2.5 text-gray-400">{metric}</td>
                {['bear', 'base', 'bull'].map((s) => (
                  <td key={s} className="px-4 py-2.5 text-right font-mono text-gray-200">{get(s, metric)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
