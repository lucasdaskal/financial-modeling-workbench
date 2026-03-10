'use client';
import { useState } from 'react';
import { Download, FileJson, FileSpreadsheet, Loader2 } from 'lucide-react';

interface ExportOption {
  label: string;
  description: string;
  format: string;
  icon: React.ReactNode;
  endpoint: string;
  color: string;
}

export default function ExportPage() {
  const [loading, setLoading] = useState<string | null>(null);

  const handleExport = async (endpoint: string, format: string, filename: string) => {
    setLoading(format);
    try {
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Export failed. Make sure the model data is loaded.');
    } finally {
      setLoading(null);
    }
  };

  const options: ExportOption[] = [
    {
      label: 'Excel Workbook',
      description: 'Formatted .xlsx with separate sheets for Assumptions, Income Statement, Balance Sheet, Cash Flow, and DCF Valuation. All three scenarios included.',
      format: 'xlsx',
      icon: <FileSpreadsheet className="w-8 h-8" />,
      endpoint: '/api/models/1/export/excel',
      color: 'text-green-400',
    },
    {
      label: 'JSON Export',
      description: 'Complete model data as JSON for backup, import into other tools, or programmatic use.',
      format: 'json',
      icon: <FileJson className="w-8 h-8" />,
      endpoint: '/api/models/1/export/json',
      color: 'text-blue-400',
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Export</h1>
        <p className="text-sm text-gray-400 mt-1">Download the Acme Software Co. model in multiple formats</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
        {options.map((opt) => (
          <div key={opt.format} className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl p-6 transition-colors">
            <div className={`mb-4 ${opt.color}`}>{opt.icon}</div>
            <h3 className="font-semibold text-white mb-2">{opt.label}</h3>
            <p className="text-sm text-gray-400 mb-5 leading-relaxed">{opt.description}</p>
            <button
              onClick={() => handleExport(opt.endpoint, opt.format, `acme-model.${opt.format}`)}
              disabled={loading !== null}
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:bg-gray-700 disabled:text-gray-500 text-gray-950 font-semibold py-2 px-4 rounded-lg text-sm transition-colors"
            >
              {loading === opt.format ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Exporting...</>
              ) : (
                <><Download className="w-4 h-4" /> Download {opt.label}</>
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
