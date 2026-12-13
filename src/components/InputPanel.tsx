import { Plus, ShieldAlert, Trash2, Wallet } from 'lucide-react';
import { CorpusBreakdown, MilestoneExpense, RetirementInputs } from '../types/retirement';
import {
  STARTER_PRESETS,
  formatIndianCommas,
  formatIndianCompact,
  parseIndianNumber,
} from '../utils/formatters';
import { CurrencySliderInput, NumberSliderInput } from './ParameterControls';

interface InputPanelProps {
  inputs: RetirementInputs;
  onChange: (next: RetirementInputs) => void;
}

export function InputPanel({ inputs, onChange }: InputPanelProps) {
  const baseYear = new Date().getFullYear();

  const updateField = <K extends keyof RetirementInputs>(
    field: K,
    value: RetirementInputs[K]
  ) => {
    const next = { ...inputs, [field]: value };

    if (field === 'currentAge') {
      const ca = value as number;
      if (next.retirementAge <= ca) next.retirementAge = Math.min(84, ca + 1);
      if (next.lifeExpectancy <= next.retirementAge) {
        next.lifeExpectancy = Math.min(105, next.retirementAge + 1);
      }
    } else if (field === 'retirementAge') {
      const ra = value as number;
      if (ra <= next.currentAge) next.retirementAge = next.currentAge + 1;
      if (next.lifeExpectancy <= next.retirementAge) {
        next.lifeExpectancy = Math.min(105, next.retirementAge + 1);
      }
    } else if (field === 'lifeExpectancy') {
      const le = value as number;
      if (le <= next.retirementAge) next.lifeExpectancy = next.retirementAge + 1;
    }

    onChange(next);
  };

  const updateBreakdown = (key: keyof CorpusBreakdown, val: number) => {
    const nextBreakdown = { ...inputs.corpusBreakdown, [key]: Math.max(0, val) };
    const total =
      nextBreakdown.epf +
      nextBreakdown.ppf +
      nextBreakdown.nps +
      nextBreakdown.mutualFunds +
      nextBreakdown.fdOthers;
    onChange({
      ...inputs,
      corpusBreakdown: nextBreakdown,
      existingCorpus: total,
    });
  };

  const toggleBreakdownMode = () => {
    if (!inputs.useCorpusBreakdown) {
      const sum =
        inputs.corpusBreakdown.epf +
        inputs.corpusBreakdown.ppf +
        inputs.corpusBreakdown.nps +
        inputs.corpusBreakdown.mutualFunds +
        inputs.corpusBreakdown.fdOthers;
      onChange({
        ...inputs,
        useCorpusBreakdown: true,
        existingCorpus: sum,
      });
    } else {
      onChange({
        ...inputs,
        useCorpusBreakdown: false,
      });
    }
  };

  const addMilestone = () => {
    const defaultAge = Math.min(
      inputs.lifeExpectancy - 1,
      Math.max(inputs.currentAge + 1, inputs.currentAge + 10)
    );
    const newItem: MilestoneExpense = {
      id: `ms-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: 'Marriage / House',
      targetAge: defaultAge,
      todayCost: 1500000,
    };
    onChange({
      ...inputs,
      milestones: [...inputs.milestones, newItem],
    });
  };

  const updateMilestone = (id: string, patch: Partial<MilestoneExpense>) => {
    onChange({
      ...inputs,
      milestones: inputs.milestones.map((m) =>
        m.id === id ? { ...m, ...patch } : m
      ),
    });
  };

  const removeMilestone = (id: string) => {
    onChange({
      ...inputs,
      milestones: inputs.milestones.filter((m) => m.id !== id),
    });
  };

  return (
    <div className="space-y-4 no-print w-full min-w-0">
      {/* Quick Starter Presets: 1-col on mobile, 3-col on sm+ */}
      <div className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <p className="text-xs font-semibold text-slate-600 mb-2.5">
          Quick Starters
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {STARTER_PRESETS.map((preset) => {
            const isSelected =
              inputs.currentAge === preset.inputs.currentAge &&
              inputs.monthlySip === preset.inputs.monthlySip &&
              inputs.monthlyLifestyleExpense ===
                preset.inputs.monthlyLifestyleExpense;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(preset.inputs)}
                className={`min-h-[44px] w-full rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Card 1: Your Age */}
      <section className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h2 className="text-sm font-bold text-slate-900">1. Your Age</h2>
          <span className="font-mono-num text-xs text-slate-500 shrink-0">
            {inputs.retirementAge - inputs.currentAge} saving yrs
          </span>
        </div>

        <NumberSliderInput
          id="input-current-age"
          label="Current Age"
          value={inputs.currentAge}
          min={18}
          max={70}
          step={1}
          unit="yrs"
          onChange={(v) => updateField('currentAge', Math.round(v))}
        />
        <NumberSliderInput
          id="input-retirement-age"
          label="Retire At"
          value={inputs.retirementAge}
          min={inputs.currentAge + 1}
          max={80}
          step={1}
          unit="yrs"
          helperNote={`Year ${baseYear + (inputs.retirementAge - inputs.currentAge)}`}
          onChange={(v) => updateField('retirementAge', Math.round(v))}
        />
        <NumberSliderInput
          id="input-life-expectancy"
          label="Plan Till Age"
          value={inputs.lifeExpectancy}
          min={inputs.retirementAge + 1}
          max={105}
          step={1}
          unit="yrs"
          helperNote={`${inputs.lifeExpectancy - inputs.retirementAge + 1} spending yrs`}
          onChange={(v) => updateField('lifeExpectancy', Math.round(v))}
        />
      </section>

      {/* Card 2: Monthly Expenses (Today) */}
      <section className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h2 className="text-sm font-bold text-slate-900">
            2. Monthly Expenses (Today)
          </h2>
          <span className="font-mono-num text-xs text-slate-500 shrink-0">
            {formatIndianCompact(
              inputs.monthlyLifestyleExpense + inputs.monthlyMedicalExpense
            )}
            /mo
          </span>
        </div>

        <CurrencySliderInput
          id="input-lifestyle-expense"
          label="Home & Food Expense"
          value={inputs.monthlyLifestyleExpense}
          min={10000}
          max={500000}
          step={2500}
          onChange={(v) => updateField('monthlyLifestyleExpense', v)}
        />

        <NumberSliderInput
          id="input-lifestyle-inflation"
          label="Yearly Price Rise"
          value={inputs.lifestyleInflation}
          min={2}
          max={15}
          step={0.5}
          decimals={1}
          unit="%"
          onChange={(v) => updateField('lifestyleInflation', v)}
          tooltip={{
            title: 'Yearly Price Rise',
            content: 'How fast everyday home & food prices go up each year.',
          }}
        />

        <div className="border-t border-slate-100 pt-4 space-y-4">
          <CurrencySliderInput
            id="input-medical-expense"
            label="Medical Expense"
            value={inputs.monthlyMedicalExpense}
            min={0}
            max={200000}
            step={1000}
            onChange={(v) => updateField('monthlyMedicalExpense', v)}
          />

          <NumberSliderInput
            id="input-medical-inflation"
            label="Medical Price Rise"
            value={inputs.medicalInflation}
            min={4}
            max={20}
            step={0.5}
            decimals={1}
            unit="%"
            onChange={(v) => updateField('medicalInflation', v)}
            tooltip={{
              title: 'Medical Price Rise',
              content:
                'Hospital and medicine costs in India rise much faster (~12%) than groceries.',
            }}
          />
        </div>
      </section>

      {/* Card 3: Your Savings & SIP */}
      <section className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">
          3. Your Savings & SIP
        </h2>

        <CurrencySliderInput
          id="input-existing-corpus"
          label="Money Already Saved"
          value={inputs.existingCorpus}
          min={0}
          max={50000000}
          step={50000}
          disabled={inputs.useCorpusBreakdown}
          onChange={(v) => updateField('existingCorpus', v)}
        />

        {/* Expandable Split: EPF, PPF, Mutual Fund, FD */}
        <div className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5">
          <button
            type="button"
            onClick={toggleBreakdownMode}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <span className="flex items-center gap-2 text-left min-w-0">
              <Wallet className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
              <span className="truncate">Split by EPF, PPF, Mutual Fund, FD</span>
            </span>
            <span className="text-emerald-700 font-semibold shrink-0">
              {inputs.useCorpusBreakdown ? 'Simple' : 'Expand'}
            </span>
          </button>

          {inputs.useCorpusBreakdown && (
            <div className="mt-2 pt-3 pb-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  { key: 'epf', label: 'EPF' },
                  { key: 'ppf', label: 'PPF' },
                  { key: 'mutualFunds', label: 'Mutual Fund' },
                  { key: 'fdOthers', label: 'FD & Others' },
                ] as const
              ).map((item) => (
                <div key={item.key} className="space-y-1 min-w-0">
                  <label
                    htmlFor={`bd-${item.key}`}
                    className="block text-xs font-medium text-slate-600"
                  >
                    {item.label}
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                      ₹
                    </span>
                    <input
                      id={`bd-${item.key}`}
                      type="text"
                      inputMode="numeric"
                      value={formatIndianCommas(inputs.corpusBreakdown[item.key])}
                      onChange={(e) =>
                        updateBreakdown(item.key, parseIndianNumber(e.target.value))
                      }
                      className="font-mono-num min-h-[44px] w-full rounded-md border border-slate-200 bg-white py-2 pl-7 pr-2.5 text-right text-base sm:text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <CurrencySliderInput
          id="input-monthly-sip"
          label="Monthly SIP You Save"
          value={inputs.monthlySip}
          min={0}
          max={500000}
          step={1000}
          onChange={(v) => updateField('monthlySip', v)}
        />

        <NumberSliderInput
          id="input-step-up"
          label="Increase SIP Every Year"
          value={inputs.stepUpSipRate}
          min={0}
          max={30}
          step={0.5}
          decimals={1}
          unit="%"
          onChange={(v) => updateField('stepUpSipRate', v)}
        />

        <div className="border-t border-slate-100 pt-4 space-y-4">
          <NumberSliderInput
            id="input-pre-return"
            label="Return Before Retirement"
            value={inputs.preRetirementReturn}
            min={4}
            max={20}
            step={0.5}
            decimals={1}
            unit="%"
            onChange={(v) => updateField('preRetirementReturn', v)}
          />

          <NumberSliderInput
            id="input-post-return"
            label="Return After Retirement"
            value={inputs.postRetirementReturn}
            min={3}
            max={14}
            step={0.25}
            decimals={2}
            unit="%"
            onChange={(v) => updateField('postRetirementReturn', v)}
          />
        </div>
      </section>

      {/* Card 4: Extra Options */}
      <section className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">4. Extra Options</h2>
          <button
            type="button"
            onClick={addMilestone}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add Big Future Goal</span>
          </button>
        </div>

        {/* Big Future Goals List */}
        {inputs.milestones.length > 0 && (
          <div className="space-y-3">
            {inputs.milestones.map((m) => {
              const yearsAway = Math.max(0, m.targetAge - inputs.currentAge);
              const futureCost =
                m.todayCost *
                Math.pow(1 + inputs.lifestyleInflation / 100, yearsAway);

              return (
                <div
                  key={m.id}
                  className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-3"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="text"
                      aria-label="Goal name"
                      value={m.label}
                      placeholder="Child College / House"
                      onChange={(e) =>
                        updateMilestone(m.id, { label: e.target.value })
                      }
                      className="min-h-[44px] flex-1 min-w-0 rounded-md border border-slate-200 bg-white px-3 py-2 text-base sm:text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={`Delete ${m.label}`}
                      onClick={() => removeMilestone(m.id)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* 1-col mobile, 2-col sm+ */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <label className="block text-xs text-slate-500 mb-1">
                        At Age
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={inputs.currentAge}
                        max={inputs.lifeExpectancy}
                        value={m.targetAge}
                        onChange={(e) => {
                          const ageVal = Math.min(
                            inputs.lifeExpectancy,
                            Math.max(
                              inputs.currentAge,
                              Number.parseInt(e.target.value, 10) ||
                                inputs.currentAge
                            )
                          );
                          updateMilestone(m.id, { targetAge: ageVal });
                        }}
                        className="font-mono-num min-h-[44px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-base sm:text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs text-slate-500 mb-1">
                        Today&apos;s Cost (₹)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatIndianCommas(m.todayCost)}
                        onChange={(e) =>
                          updateMilestone(m.id, {
                            todayCost: parseIndianNumber(e.target.value),
                          })
                        }
                        className="font-mono-num min-h-[44px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-right text-base sm:text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 gap-2">
                    <span>Cost at Age {m.targetAge}:</span>
                    <span className="font-mono-num font-semibold text-slate-800 shrink-0">
                      {formatIndianCompact(futureCost)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* After-Tax Reality Toggle */}
        <div className="border-t border-slate-100 pt-3 min-h-[44px] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-800">
              After-Tax Reality
            </p>
            <p className="text-xs text-slate-500">
              Deduct Indian tax from returns
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={inputs.applyTaxDrag}
            aria-label="Toggle After-Tax Reality"
            onClick={() => updateField('applyTaxDrag', !inputs.applyTaxDrag)}
            className="min-h-[44px] shrink-0 inline-flex items-center justify-end cursor-pointer"
          >
            <span
              className={`relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                inputs.applyTaxDrag ? 'bg-emerald-600' : 'bg-slate-200'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                  inputs.applyTaxDrag ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Market Crash Test Toggle */}
        <div className="border-t border-slate-100 pt-3 space-y-3">
          <div className="min-h-[44px] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-800">
                  Market Crash Test
                </p>
              </div>
              <p className="text-xs text-slate-500">
                Drop right after retirement
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={inputs.enableStressTest}
              aria-label="Toggle Market Crash Test"
              onClick={() =>
                updateField('enableStressTest', !inputs.enableStressTest)
              }
              className="min-h-[44px] shrink-0 inline-flex items-center justify-end cursor-pointer"
            >
              <span
                className={`relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                  inputs.enableStressTest ? 'bg-amber-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                    inputs.enableStressTest ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </div>

          {inputs.enableStressTest && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50/70 border border-amber-200 p-3">
              <span className="text-xs font-medium text-slate-700">
                2-Year Crash Drop
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: '-20%', val: -20 },
                  { label: '-15%', val: -15 },
                  { label: '0%', val: 0 },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => updateField('stressCrashRate', opt.val)}
                    className={`font-mono-num min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                      inputs.stressCrashRate === opt.val
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
