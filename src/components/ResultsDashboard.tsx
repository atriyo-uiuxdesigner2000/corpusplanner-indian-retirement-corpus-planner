import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  BridgeOption,
  RetirementInputs,
  SimulationResult,
} from '../types/retirement';
import { formatINR, formatIndianCompact } from '../utils/formatters';
import { ChartsPanel } from './ChartsPanel';

interface ResultsDashboardProps {
  inputs: RetirementInputs;
  result: SimulationResult;
  onApplyFix: (option: BridgeOption) => void;
  onEnableStressTest: () => void;
}

export function ResultsDashboard({
  inputs,
  result,
  onApplyFix,
  onEnableStressTest,
}: ResultsDashboardProps) {
  const { summary, bridgeOptions } = result;

  const isShortfall = summary.shortfallOrSurplus < 0;
  const hasEarlyDepletion = summary.depletionAge !== null;
  const isHealthy = summary.isOnTrack;

  const getFixLine = (opt: BridgeOption): string => {
    if (opt.id === 'sip' && opt.newMonthlySip !== undefined) {
      const extra = opt.newMonthlySip - inputs.monthlySip;
      return `Save ${formatINR(extra)} more per month`;
    }
    if (opt.id === 'stepup' && opt.newStepUpRate !== undefined) {
      const extraPct = Number((opt.newStepUpRate - inputs.stepUpSipRate).toFixed(1));
      return `Increase SIP by ${extraPct}% yearly`;
    }
    if (opt.id === 'delay' && opt.newRetirementAge !== undefined) {
      const extraYrs = opt.newRetirementAge - inputs.retirementAge;
      return `Retire ${extraYrs} ${extraYrs === 1 ? 'year' : 'years'} later`;
    }
    return opt.deltaLabel;
  };

  return (
    <div id="overview" className="space-y-4 sm:space-y-5 w-full min-w-0">
      {/* 4 Big Color-Coded Result Cards: 1-col on mobile, 2x2 on sm+ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 w-full min-w-0">
        {/* 1. Money You Will Need */}
        <div className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print-break-inside-avoid">
          <p className="text-xs font-semibold text-slate-500">
            Money You Will Need
          </p>
          <p className="font-mono-num mt-1.5 text-2xl sm:text-3xl font-bold leading-tight break-words tracking-tight text-slate-900">
            {formatIndianCompact(summary.requiredTargetCorpus)}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 leading-snug">
            Equals{' '}
            <span className="font-mono-num font-semibold text-slate-800">
              {formatIndianCompact(summary.requiredTargetCorpusTodayValue)}
            </span>{' '}
            in today&apos;s value
          </p>
        </div>

        {/* 2. Money You Will Have */}
        <div className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print-break-inside-avoid">
          <p className="text-xs font-semibold text-slate-500">
            Money You Will Have
          </p>
          <p className="font-mono-num mt-1.5 text-2xl sm:text-3xl font-bold leading-tight break-words tracking-tight text-slate-900">
            {formatIndianCompact(summary.projectedCorpusAtRetirement)}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 font-mono-num leading-snug">
            Total Retirement Fund at Age {inputs.retirementAge}
          </p>
        </div>

        {/* 3. Status Card */}
        <div
          className={`w-full min-w-0 rounded-xl border p-4 sm:p-6 print-break-inside-avoid ${
            isHealthy
              ? 'border-emerald-200 bg-emerald-50/50'
              : 'border-rose-200 bg-rose-50/50'
          }`}
        >
          <p className="text-xs font-semibold text-slate-500">Status</p>
          <div className="mt-1.5 flex items-start gap-2 min-w-0">
            {isHealthy ? (
              <CheckCircle2
                className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="h-6 w-6 text-rose-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <p
              className={`font-mono-num text-2xl sm:text-3xl font-bold leading-tight break-words min-w-0 tracking-tight ${
                isHealthy ? 'text-emerald-800' : 'text-rose-700'
              }`}
            >
              {isHealthy
                ? `On Track (+${formatIndianCompact(summary.shortfallOrSurplus)})`
                : isShortfall
                  ? `Short by ${formatIndianCompact(Math.abs(summary.shortfallOrSurplus))}`
                  : `Runs Out at Age ${summary.depletionAge}`}
            </p>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 leading-snug">
            {isHealthy
              ? 'Covers all spending years.'
              : 'Pick a quick fix below.'}
          </p>
        </div>

        {/* 4. Money Lasts Till */}
        <div className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print-break-inside-avoid">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <p className="text-xs font-semibold text-slate-500">
              Money Lasts Till
            </p>
            {inputs.enableStressTest && (
              <span className="text-[11px] font-semibold text-amber-700 whitespace-nowrap shrink-0">
                Crash Test
              </span>
            )}
          </div>
          <p
            className={`font-mono-num mt-1.5 text-2xl sm:text-3xl font-bold leading-tight break-words tracking-tight ${
              hasEarlyDepletion ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {hasEarlyDepletion
              ? `Runs out at Age ${summary.depletionAge}`
              : `Age ${inputs.lifeExpectancy}+ (Safe)`}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 leading-snug">
            {hasEarlyDepletion ? (
              <>
                <span className="font-mono-num font-semibold text-rose-700">
                  {inputs.lifeExpectancy -
                    (summary.depletionAge ?? inputs.lifeExpectancy)}{' '}
                  years
                </span>{' '}
                short of Age {inputs.lifeExpectancy}
              </>
            ) : (
              <>
                Leftover:{' '}
                <span className="font-mono-num font-semibold text-slate-900">
                  {formatIndianCompact(summary.legacySurplus)}
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* 1-Click "Fix My Shortfall" Card */}
      {!isHealthy ? (
        <section className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print-break-inside-avoid">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Fix My Shortfall (Pick One)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 min-w-0">
            {bridgeOptions.map((opt) => (
              <div
                key={opt.id}
                className="w-full min-w-0 flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-4"
              >
                <p className="text-sm font-bold text-slate-900 leading-snug break-words">
                  {getFixLine(opt)}
                </p>

                {opt.achievable && (
                  <button
                    type="button"
                    onClick={() => onApplyFix(opt)}
                    className="no-print mt-3 min-h-[44px] inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Apply</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="w-full min-w-0 rounded-xl border border-emerald-200 bg-white p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print-break-inside-avoid">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              {inputs.enableStressTest ? (
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <TrendingUp className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900">
                {inputs.enableStressTest
                  ? 'Safe Even in Market Crash'
                  : 'Your Retirement Plan Is Safe'}
              </h3>
              <p className="text-xs text-slate-600">
                {inputs.enableStressTest
                  ? `Survives a ${inputs.stressCrashRate}% drop after retirement till Age ${inputs.lifeExpectancy}.`
                  : `Covers all spending years with ${formatIndianCompact(summary.legacySurplus)} left.`}
              </p>
            </div>
          </div>

          {!inputs.enableStressTest && (
            <button
              type="button"
              onClick={onEnableStressTest}
              className="no-print min-h-[44px] shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              Try Market Crash Test
            </button>
          )}
        </section>
      )}

      {/* 2 Clean Interactive Charts */}
      <ChartsPanel
        result={result}
        retirementAge={inputs.retirementAge}
        enableStressTest={inputs.enableStressTest}
        applyTaxDrag={inputs.applyTaxDrag}
        currentMonthlyLifestyle={inputs.monthlyLifestyleExpense}
        currentMonthlyMedical={inputs.monthlyMedicalExpense}
      />
    </div>
  );
}
