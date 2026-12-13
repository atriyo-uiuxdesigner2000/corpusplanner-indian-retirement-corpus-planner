import { ChevronDown, ChevronUp, Download } from 'lucide-react';
import { useState } from 'react';
import { YearlyCashflowRow } from '../types/retirement';
import { formatIndianCompact } from '../utils/formatters';

interface CashflowTableProps {
  rows: YearlyCashflowRow[];
  isStressActive: boolean;
  onExportCsv: () => void;
}

export function CashflowTable({
  rows,
  isStressActive,
  onExportCsv,
}: CashflowTableProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section
      id="cashflow-table"
      className="w-full min-w-0 rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:p-6">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="no-print min-h-[44px] flex items-center gap-2 text-left min-w-0 cursor-pointer"
        >
          {isOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">
              Year-by-Year Table{isStressActive ? ' (Crash Test)' : ''}
            </h2>
            <p className="text-xs text-slate-500">
              {isOpen ? 'Hide' : 'View'} all {rows.length} years (Age, Saved / Spent, Balance Left)
            </p>
          </div>
        </button>

        <h2 className="hidden print:block text-sm font-bold text-slate-900">
          Year-by-Year Table{isStressActive ? ' (Crash Test)' : ''}
        </h2>

        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="min-h-[44px] rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            {isOpen ? 'Hide Table' : 'Show Table'}
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      <div className={`${isOpen ? 'block' : 'hidden print:block'} border-t border-slate-200 w-full overflow-x-auto`}>
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="sticky left-0 z-10 bg-slate-50 border-r border-slate-200/70 py-2.5 pl-4 sm:pl-6 pr-3 font-semibold whitespace-nowrap">
                Age
              </th>
              <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                Phase
              </th>
              <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                Saved / Spent
              </th>
              <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                Big Goal
              </th>
              <th className="py-2.5 pl-3 pr-4 sm:pr-6 font-semibold text-right whitespace-nowrap">
                Balance Left
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => {
              const rowBg = row.isDepletionYear
                ? 'bg-rose-50'
                : row.isRetirementYear
                  ? 'bg-emerald-50'
                  : 'bg-white hover:bg-slate-50';

              const stickyCellBg = row.isDepletionYear
                ? 'bg-rose-50'
                : row.isRetirementYear
                  ? 'bg-emerald-50'
                  : 'bg-white';

              const isSaving = row.phase === 'accumulation';

              return (
                <tr key={row.age} className={`${rowBg} transition-colors`}>
                  <td
                    className={`sticky left-0 z-10 ${stickyCellBg} border-r border-slate-100 font-mono-num py-2.5 pl-4 sm:pl-6 pr-3 font-medium text-slate-900 whitespace-nowrap`}
                  >
                    <span>{row.age}</span>
                    {row.isRetirementYear && (
                      <span className="ml-2 font-sans text-[11px] font-semibold text-emerald-700">
                        Retire
                      </span>
                    )}
                    {row.isDepletionYear && (
                      <span className="ml-2 font-sans text-[11px] font-semibold text-rose-700">
                        Runs Out
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {isSaving ? 'Saving Years' : 'Spending Years'}
                  </td>
                  <td
                    className={`font-mono-num py-2.5 px-3 text-right font-medium whitespace-nowrap ${
                      isSaving ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {isSaving
                      ? `+ ${formatIndianCompact(row.annualContribution)}`
                      : `− ${formatIndianCompact(row.annualExpense)}`}
                  </td>
                  <td className="font-mono-num py-2.5 px-3 text-right text-amber-700 whitespace-nowrap">
                    {row.milestoneOutflow > 0
                      ? `− ${formatIndianCompact(row.milestoneOutflow)}`
                      : '—'}
                  </td>
                  <td
                    className={`font-mono-num py-2.5 pl-3 pr-4 sm:pr-6 text-right font-bold whitespace-nowrap ${
                      row.closingBalance <= 0
                        ? 'text-rose-700'
                        : 'text-slate-900'
                    }`}
                  >
                    {formatIndianCompact(row.closingBalance)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
