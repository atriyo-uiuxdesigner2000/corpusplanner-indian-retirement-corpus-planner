import { Check, Download, FileText, RotateCcw, Share2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AdSlot } from './components/AdSlot';
import { CashflowTable } from './components/CashflowTable';
import { InputPanel } from './components/InputPanel';
import { ResultsDashboard } from './components/ResultsDashboard';
import { BridgeOption, RetirementInputs } from './types/retirement';
import {
  DEFAULT_INPUTS,
  decodeInputsFromQuery,
  encodeInputsToQuery,
  formatIndianCompact,
} from './utils/formatters';
import { runRetirementPlanner } from './utils/retirementEngine';

const STORAGE_KEY = 'arthaplan_retirement_inputs_v1';

function loadInitialInputs(): RetirementInputs {
  try {
    const fromUrl = decodeInputsFromQuery(window.location.search);
    if (fromUrl) return fromUrl;

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<RetirementInputs>;
      if (
        typeof parsed.currentAge === 'number' &&
        typeof parsed.retirementAge === 'number' &&
        typeof parsed.monthlyLifestyleExpense === 'number'
      ) {
        return {
          ...DEFAULT_INPUTS,
          ...parsed,
          corpusBreakdown: {
            ...DEFAULT_INPUTS.corpusBreakdown,
            ...(parsed.corpusBreakdown ?? {}),
          },
          milestones: Array.isArray(parsed.milestones)
            ? parsed.milestones
            : DEFAULT_INPUTS.milestones,
        };
      }
    }
  } catch {
    // Fallback cleanly to default inputs
  }
  return DEFAULT_INPUTS;
}

export default function App() {
  const [inputs, setInputs] = useState<RetirementInputs>(loadInitialInputs);
  const [copiedLink, setCopiedLink] = useState(false);

  const result = useMemo(() => runRetirementPlanner(inputs), [inputs]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(inputs));
        const query = encodeInputsToQuery(inputs);
        const newUrl = `${window.location.pathname}?${query}${window.location.hash}`;
        window.history.replaceState(null, '', newUrl);
      } catch {
        // Ignore storage / history limits
      }
    }, 180);

    return () => window.clearTimeout(timer);
  }, [inputs]);

  const handleResetDefault = () => {
    setInputs(DEFAULT_INPUTS);
    try {
      localStorage.removeItem(STORAGE_KEY);
      window.history.replaceState(null, '', window.location.pathname);
    } catch {
      // Ignore
    }
  };

  const handleShareLink = async () => {
    const query = encodeInputsToQuery(inputs);
    const shareUrl = `${window.location.origin}${window.location.pathname}?${query}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      window.history.replaceState(null, '', `?${query}`);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleExportCsv = () => {
    const activeRows = result.stressRows ?? result.baselineRows;
    const headers = [
      'Age',
      'Year',
      'Phase',
      'Saved / Contribution (INR)',
      'Spent / Expense (INR)',
      'Big Future Goal (INR)',
      'Balance Left (INR)',
    ];

    const csvLines = [
      headers.join(','),
      ...activeRows.map((row) =>
        [
          row.age,
          row.year,
          row.phase === 'accumulation' ? 'Saving Years' : 'Spending Years',
          Math.round(row.annualContribution),
          Math.round(row.annualExpense),
          Math.round(row.milestoneOutflow),
          Math.round(row.closingBalance),
        ].join(',')
      ),
    ];

    const blob = new Blob([csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `retirement-plan-age-${inputs.currentAge}-to-${inputs.lifeExpectancy}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleApplyFix = (option: BridgeOption) => {
    setInputs((prev) => {
      if (option.id === 'sip' && option.newMonthlySip !== undefined) {
        return { ...prev, monthlySip: option.newMonthlySip };
      }
      if (option.id === 'stepup' && option.newStepUpRate !== undefined) {
        return { ...prev, stepUpSipRate: option.newStepUpRate };
      }
      if (option.id === 'delay' && option.newRetirementAge !== undefined) {
        return { ...prev, retirementAge: option.newRetirementAge };
      }
      return prev;
    });
  };

  const activeScheduleRows = result.stressRows ?? result.baselineRows;
  const { summary } = result;
  const lastsText =
    summary.depletionAge !== null
      ? `Age ${summary.depletionAge}`
      : `Age ${inputs.lifeExpectancy}+`;

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar: Strictly 1 row, 3 zones */}
      <header className="no-print border-b border-slate-200 bg-white w-full">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ArthaPlan
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#overview"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Results
            </a>
            <a
              href="#projections"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Charts
            </a>
            <a
              href="#cashflow-table"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Yearly Table
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 sm:px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Sticky Mini-Summary Bar (< 1024px) */}
      <div
        role="region"
        aria-label="Live retirement summary"
        className="no-print lg:hidden sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-b border-slate-200 px-3 py-2 shadow-sm"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 text-xs font-mono-num">
          <span className="text-slate-600 truncate">
            Need: <strong className="text-slate-900">{formatIndianCompact(summary.requiredTargetCorpus)}</strong>
          </span>
          <span className="text-slate-300 shrink-0" aria-hidden="true">|</span>
          <span className="text-slate-600 truncate">
            Have: <strong className="text-slate-900">{formatIndianCompact(summary.projectedCorpusAtRetirement)}</strong>
          </span>
          <span className="text-slate-300 shrink-0" aria-hidden="true">|</span>
          <span className="text-slate-600 truncate">
            <strong
              className={
                summary.depletionAge !== null
                  ? 'text-rose-700'
                  : 'text-emerald-700'
              }
            >
              {lastsText}
            </strong>
          </span>
        </div>
      </div>

      {/* Print-Only Summary Header */}
      <div className="hidden print-only border-b border-slate-300 pb-4 mb-6 px-6 pt-2">
        <div className="flex items-baseline justify-between">
          <h1 className="text-xl font-bold text-slate-900">
            Indian Retirement Plan Report
          </h1>
          <span className="font-mono-num text-xs text-slate-500">
            {new Date().toLocaleDateString('en-IN')}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-3 text-xs text-slate-700">
          <div>
            Age: <strong className="font-mono-num">{inputs.currentAge} → {inputs.retirementAge} → {inputs.lifeExpectancy}</strong>
          </div>
          <div>
            Expenses: <strong className="font-mono-num">{formatIndianCompact(inputs.monthlyLifestyleExpense + inputs.monthlyMedicalExpense)}/mo</strong>
          </div>
          <div>
            Monthly SIP: <strong className="font-mono-num">{formatIndianCompact(inputs.monthlySip)}</strong>
          </div>
          <div>
            Saved Already: <strong className="font-mono-num">{formatIndianCompact(inputs.existingCorpus)}</strong>
          </div>
        </div>
      </div>

      <main
        id="top"
        className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 min-w-0"
      >
        {/* Clean Title + Wrapping Action Buttons */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 sm:gap-4 min-w-0">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Indian Retirement Planner
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              Instant · Private · No Login · Slide to see your future
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={handleShareLink}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={handleResetDefault}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Fixed-Height AdSense-Safe Leaderboard (Zero CLS) */}
        <AdSlot variant="leaderboard" />

        {/* Main Page Layout: 1-col Mobile/Tablet, 5/7 2-col Desktop (lg: 1024px+) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start min-w-0">
          <div className="lg:col-span-5 min-w-0 w-full space-y-4 no-print">
            <InputPanel inputs={inputs} onChange={setInputs} />
          </div>

          <div className="lg:col-span-7 min-w-0 w-full static lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:pr-1 sticky-panel-scroll print-full-width">
            <ResultsDashboard
              inputs={inputs}
              result={result}
              onApplyFix={handleApplyFix}
              onEnableStressTest={() =>
                setInputs((prev) => ({ ...prev, enableStressTest: true }))
              }
            />
          </div>
        </div>

        {/* Collapsible Year-by-Year Table */}
        <CashflowTable
          rows={activeScheduleRows}
          isStressActive={inputs.enableStressTest}
          onExportCsv={handleExportCsv}
        />
      </main>

      <footer className="no-print border-t border-slate-200 bg-white mt-8 w-full">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>ArthaPlan · 100% private in your browser.</p>
          <p>Numbers are estimates for planning.</p>
        </div>
      </footer>
    </div>
  );
}
