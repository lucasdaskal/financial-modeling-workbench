import Link from 'next/link';
import { seedDatabase } from '@/lib/seed';
import { initDb } from '@/lib/db';

interface Model {
  id: number;
  name: string;
  description: string;
  type: string;
  created_at: string;
  updated_at: string;
}

function getModels(): Model[] {
  try {
    seedDatabase();
    const db = initDb();
    return db.prepare('SELECT * FROM models ORDER BY updated_at DESC').all() as Model[];
  } catch {
    return [];
  }
}

const TYPE_LABELS: Record<string, string> = {
  three_statement: '3-Statement',
  dcf: 'DCF',
  lbo: 'LBO',
  custom: 'Custom',
};

export default function HomePage() {
  const models = getModels();

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Model Library</h1>
          <p className="text-gray-400 mt-1 text-sm">Select a model to open it in the workbench</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-gray-950 font-semibold rounded-lg text-sm transition-colors">
          + New Model
        </button>
      </div>

      {models.length === 0 ? (
        <div className="text-center py-20 text-gray-500">No models yet. Click &ldquo;New Model&rdquo; to get started.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {models.map((model) => (
            <div key={model.id} className="group bg-gray-900 border border-gray-800 hover:border-amber-500/30 rounded-xl p-6 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white truncate">{model.name}</h3>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{model.description}</p>
                </div>
                <span className="ml-3 shrink-0 text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full">
                  {TYPE_LABELS[model.type] ?? model.type}
                </span>
              </div>

              <div className="flex items-center gap-4 text-xs text-gray-600 mb-4">
                <span>Updated {new Date(model.updated_at).toLocaleDateString()}</span>
                <span>2025–2029</span>
              </div>

              <div className="flex gap-2">
                <Link
                  href="/assumptions"
                  className="flex-1 text-center text-sm bg-amber-500 hover:bg-amber-400 text-gray-950 font-semibold py-2 px-3 rounded-lg transition-colors"
                >
                  Open
                </Link>
                <Link
                  href="/statements"
                  className="text-sm text-gray-400 hover:text-white border border-gray-700 hover:border-gray-600 py-2 px-3 rounded-lg transition-colors"
                >
                  Statements
                </Link>
                <Link
                  href="/valuation"
                  className="text-sm text-gray-400 hover:text-white border border-gray-700 hover:border-gray-600 py-2 px-3 rounded-lg transition-colors"
                >
                  DCF
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
