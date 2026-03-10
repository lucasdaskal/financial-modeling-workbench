'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { RefreshCw, Info } from 'lucide-react';

interface Assumption {
  id: number;
  key: string;
  label: string;
  section: string;
  base_value: number;
  bull_value: number;
  bear_value: number;
  unit: string;
  description: string;
}

const SECTIONS: { key: string; label: string }[] = [
  { key: 'revenue', label: 'Revenue Drivers' },
  { key: 'costs', label: 'Cost Structure' },
  { key: 'capex', label: 'Capital Expenditure' },
  { key: 'working_capital', label: 'Working Capital' },
  { key: 'macro', label: 'Macro & Valuation' },
];

type ScenarioField = 'bear_value' | 'base_value' | 'bull_value';

const SCENARIO_COLS: { field: ScenarioField; label: string; color: string; inputClass: string }[] = [
  { field: 'bear_value', label: 'Bear', color: 'text-red-400', inputClass: 'border-red-500/20 focus:border-red-500/50 text-red-300 focus:ring-red-500/10' },
  { field: 'base_value', label: 'Base', color: 'text-amber-400', inputClass: 'border-amber-500/20 focus:border-amber-500/50 text-amber-300 focus:ring-amber-500/10' },
  { field: 'bull_value', label: 'Bull', color: 'text-green-400', inputClass: 'border-green-500/20 focus:border-green-500/50 text-green-300 focus:ring-green-500/10' },
];

export default function AssumptionsPage() {
  const [assumptions, setAssumptions] = useState<Assumption[]>([]);
  const [activeSection, setActiveSection] = useState('revenue');
  const [recalculating, setRecalculating] = useState(false);
  const [lastCalc, setLastCalc] = useState<Date | null>(null);
  const [tooltip, setTooltip] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch('/api/models/1')
      .then((r) => r.json())
      .then((data) => {
        if (data.assumptions) setAssumptions(data.assumptions);
        setLastCalc(new Date());
      })
      .catch(console.error);
  }, []);

  const triggerRecalculate = useCallback(
    (updatedAssumption: Assumption) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        setRecalculating(true);
        try {
          await fetch('/api/models/1/recalculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              key: updatedAssumption.key,
              base_value: updatedAssumption.base_value,
              bull_value: updatedAssumption.bull_value,
              bear_value: updatedAssumption.bear_value,
            }),
          });
          setLastCalc(new Date());
        } finally {
          setRecalculating(false);
        }
      }, 300);
    },
    []
  );

  const handleChange = useCallback(
    (id: number, field: ScenarioField, rawValue: string) => {
      const num = parseFloat(rawValue);
      if (isNaN(num)) return;
      setAssumptions((prev) => {
        const next = prev.map((a) => (a.id === id ? { ...a, [field]: num } : a));
        const updated = next.find((a) => a.id === id);
        if (updated) triggerRecalculate(updated);
        return next;
      });
    },
    [triggerRecalculate]
  );

  const filtered = assumptions.filter((a) => a.section === activeSection);
  const sectionCount = (key: string) => assumptions.filter((a) => a.section === key).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Assumptions</h1>
          <p className="text-sm text-gray-400 mt-1">
            Edit model inputs — changes trigger recalculation across all scenarios in 300ms
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {recalculating ? (
            <span className="flex items-center gap-2 text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Recalculating...
            </span>
          ) : lastCalc ? (
            <span className="text-gray-500 text-xs">
              Last calculated {lastCalc.toLocaleTimeString()}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex gap-6">
        {/* Section navigator */}
        <div className="w-52 shrink-0">
          <div className="space-y-0.5">
            {SECTIONS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setActiveSection(key)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  activeSection === key
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                <span>{label}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded ${activeSection === key ? 'bg-amber-500/20 text-amber-400' : 'bg-gray-800 text-gray-500'}`}>
                  {sectionCount(key)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Assumptions table */}
        <div className="flex-1 min-w-0">
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-12 gap-2 px-6 py-3 bg-gray-800/60 border-b border-gray-700">
              <div className="col-span-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Assumption</div>
              {SCENARIO_COLS.map(({ label, color }) => (
                <div key={label} className={`col-span-2 text-center text-xs font-semibold uppercase tracking-wider ${color}`}>{label}</div>
              ))}
              <div className="col-span-2 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Unit</div>
            </div>

            {filtered.length === 0 && (
              <div className="px-6 py-12 text-center text-gray-500 text-sm">No assumptions in this section.</div>
            )}

            {filtered.map((a) => (
              <div key={a.id} className="grid grid-cols-12 gap-2 px-6 py-3.5 border-b border-gray-800/60 last:border-0 hover:bg-gray-800/20 transition-colors items-center group">
                <div className="col-span-4">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium text-white">{a.label}</span>
                    {a.description && (
                      <button
                        onMouseEnter={() => setTooltip(a.description)}
                        onMouseLeave={() => setTooltip(null)}
                        className="text-gray-600 hover:text-gray-400 transition-colors"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {tooltip === a.description && a.description && (
                    <div className="mt-1 text-xs text-gray-400 bg-gray-800 border border-gray-700 rounded px-2 py-1.5 max-w-xs">
                      {a.description}
                    </div>
                  )}
                </div>

                {SCENARIO_COLS.map(({ field, inputClass }) => (
                  <div key={field} className="col-span-2">
                    <input
                      type="number"
                      value={a[field]}
                      step={a.unit === '%' ? 0.5 : a.unit === 'days' ? 1 : 1000}
                      onChange={(e) => handleChange(a.id, field, e.target.value)}
                      className={`w-full bg-gray-800 border rounded-lg px-2.5 py-1.5 text-sm text-center font-mono focus:outline-none focus:ring-2 transition-colors ${inputClass}`}
                    />
                  </div>
                ))}

                <div className="col-span-2 flex justify-center">
                  <span className="text-xs bg-gray-800 text-gray-400 border border-gray-700 px-2 py-0.5 rounded-full font-mono">
                    {a.unit}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
