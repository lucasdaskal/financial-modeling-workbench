'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, SlidersHorizontal, FileSpreadsheet, TrendingUp, BarChart2, Download } from 'lucide-react';

const NAV = [
  { href: '/', label: 'Models', icon: Home },
  { href: '/assumptions', label: 'Assumptions', icon: SlidersHorizontal },
  { href: '/statements', label: 'Statements', icon: FileSpreadsheet },
  { href: '/valuation', label: 'Valuation', icon: TrendingUp },
  { href: '/charts', label: 'Charts', icon: BarChart2 },
  { href: '/export', label: 'Export', icon: Download },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 w-64 bg-gray-900 border-r border-gray-800 flex flex-col z-40">
      <div className="p-6 border-b border-gray-800">
        <div className="text-base font-bold text-white tracking-tight">Financial Workbench</div>
        <div className="text-xs text-gray-500 mt-0.5">Professional Modeling Suite</div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                active
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
              {label === 'Assumptions' && (
                <span className="ml-auto text-[10px] bg-amber-500/10 text-amber-500 border border-amber-500/20 px-1.5 py-0.5 rounded">
                  KEY
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-800">
        <div className="text-xs font-medium text-gray-400">Acme Software Co.</div>
        <div className="text-xs text-gray-600 mt-0.5">5-Year Model · 2025–2029</div>
      </div>
    </aside>
  );
}
