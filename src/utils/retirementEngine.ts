import {
  BridgeOption,
  RetirementInputs,
  SimulationResult,
  YearlyCashflowRow,
} from '../types/retirement';
import { formatINR } from './formatters';

interface CoreSimOutput {
  rows: YearlyCashflowRow[];
  projectedCorpusAtRetirement: number;
  depletionAge: number | null;
  legacySurplus: number;
  requiredTargetCorpus: number;
  requiredTargetCorpusPreTax: number;
  futureMonthlyLifestyle: number;
  futureMonthlyMedical: number;
  blendedInflationRate: number;
  effectivePreReturn: number;
  effectivePostReturn: number;
  totalMilestonesInflated: number;
}

/**
 * Present Value of a Growing Annuity (Beginning-of-period / Annuity Due)
 * Ensures corpus at retirement covers withdrawals from Retirement Age through Life Expectancy.
 */
function calculateGrowingAnnuityPV(
  firstAnnualWithdrawal: number,
  annualReturnRate: number,
  inflationRate: number,
  years: number
): number {
  if (years <= 0 || firstAnnualWithdrawal <= 0) return 0;
  const r = annualReturnRate;
  const g = inflationRate;

  if (Math.abs(r - g) < 1e-6) {
    return firstAnnualWithdrawal * years;
  }

  const ratio = (1 + g) / (1 + r);
  const pvOrdinary = firstAnnualWithdrawal * ((1 - Math.pow(ratio, years)) / (r - g));
  // Annuity due: retiree withdraws living expenses across the year starting at retirement onset
  return Math.max(0, pvOrdinary * (1 + r));
}

function runSingleSimulation(
  inputs: RetirementInputs,
  isStressScenario: boolean
): CoreSimOutput {
  const baseYear = new Date().getFullYear();
  const currentAge = Math.max(18, Math.round(inputs.currentAge));
  const retirementAge = Math.max(currentAge + 1, Math.round(inputs.retirementAge));
  const lifeExpectancy = Math.max(retirementAge + 1, Math.round(inputs.lifeExpectancy));

  const yearsToRetire = retirementAge - currentAge;
  const retirementYears = lifeExpectancy - retirementAge + 1;

  const infLife = inputs.lifestyleInflation / 100;
  const infMed = inputs.medicalInflation / 100;

  const effectivePreReturnPct = inputs.applyTaxDrag
    ? inputs.preRetirementReturn * (1 - inputs.preTaxDrag / 100)
    : inputs.preRetirementReturn;
  const effectivePostReturnPct = inputs.applyTaxDrag
    ? inputs.postRetirementReturn * (1 - inputs.postTaxDrag / 100)
    : inputs.postRetirementReturn;

  const rPre = effectivePreReturnPct / 100;
  const rPost = effectivePostReturnPct / 100;
  const rPostPreTax = inputs.postRetirementReturn / 100;

  // Phase 1 Endpoint: Future Monthly Expenses at Retirement
  const futureMonthlyLifestyle =
    inputs.monthlyLifestyleExpense * Math.pow(1 + infLife, yearsToRetire);
  const futureMonthlyMedical =
    inputs.monthlyMedicalExpense * Math.pow(1 + infMed, yearsToRetire);
  const futureMonthlyTotal = futureMonthlyLifestyle + futureMonthlyMedical;

  const blendedInflation =
    futureMonthlyTotal > 0
      ? (futureMonthlyLifestyle * infLife + futureMonthlyMedical * infMed) /
        futureMonthlyTotal
      : infLife;

  const firstYearWithdrawal = futureMonthlyTotal * 12;

  const requiredTargetCorpus = calculateGrowingAnnuityPV(
    firstYearWithdrawal,
    rPost,
    blendedInflation,
    retirementYears
  );

  const requiredTargetCorpusPreTax = calculateGrowingAnnuityPV(
    firstYearWithdrawal,
    rPostPreTax,
    blendedInflation,
    retirementYears
  );

  // Pre-compute inflation-adjusted milestones mapped by targetAge
  const milestoneMap = new Map<number, { total: number; labels: string[] }>();
  let totalMilestonesInflated = 0;

  for (const m of inputs.milestones) {
    if (m.todayCost <= 0) continue;
    const age = Math.round(m.targetAge);
    if (age < currentAge || age > lifeExpectancy) continue;
    const n = age - currentAge;
    const inflatedCost = m.todayCost * Math.pow(1 + infLife, n);
    totalMilestonesInflated += inflatedCost;

    const existing = milestoneMap.get(age) ?? { total: 0, labels: [] };
    existing.total += inflatedCost;
    existing.labels.push(m.label.trim() || 'Milestone');
    milestoneMap.set(age, existing);
  }

  const rows: YearlyCashflowRow[] = [];
  let balance = Math.max(0, inputs.existingCorpus);
  let projectedCorpusAtRetirement = balance;
  let depletionAge: number | null = null;
  const stepUpFactor = 1 + inputs.stepUpSipRate / 100;

  for (let age = currentAge; age <= lifeExpectancy; age++) {
    const yearIdx = age - currentAge;
    const calendarYear = baseYear + yearIdx;
    const isRetired = age >= retirementAge;
    const isRetirementYear = age === retirementAge;

    if (isRetirementYear) {
      projectedCorpusAtRetirement = balance;
    }

    const openingBalance = balance;
    const milestoneEntry = milestoneMap.get(age);
    const milestoneOutflow = milestoneEntry ? milestoneEntry.total : 0;
    const milestoneLabels = milestoneEntry ? milestoneEntry.labels : [];

    let annualContribution = 0;
    let annualLifestyleExpense = 0;
    let annualMedicalExpense = 0;
    let annualExpense = 0;
    let rateUsed = rPre;

    if (!isRetired) {
      annualContribution =
        inputs.monthlySip * 12 * Math.pow(stepUpFactor, yearIdx);
      rateUsed = rPre;
    } else {
      annualLifestyleExpense =
        inputs.monthlyLifestyleExpense * 12 * Math.pow(1 + infLife, yearIdx);
      annualMedicalExpense =
        inputs.monthlyMedicalExpense * 12 * Math.pow(1 + infMed, yearIdx);
      annualExpense = annualLifestyleExpense + annualMedicalExpense;

      const retirementYearIdx = age - retirementAge;
      if (isStressScenario && retirementYearIdx < 2) {
        rateUsed = inputs.stressCrashRate / 100;
      } else {
        rateUsed = rPost;
      }
    }

    // Investable base:
    // Pre-retirement: Opening + half-year SIPs - half-year milestone timing
    // Post-retirement: Opening - Annual Expenses - Milestone (annuity due)
    let investmentReturn = 0;
    if (!isRetired) {
      const avgBase = openingBalance + 0.5 * annualContribution - 0.5 * milestoneOutflow;
      investmentReturn = avgBase > 0 ? avgBase * rateUsed : 0;
    } else {
      const investableBase = openingBalance - annualExpense - milestoneOutflow;
      investmentReturn = investableBase > 0 ? investableBase * rateUsed : 0;
    }

    let rawClosing =
      openingBalance +
      annualContribution -
      annualExpense -
      milestoneOutflow +
      investmentReturn;

    let isDepletionYear = false;
    if (rawClosing <= 0) {
      if (depletionAge === null) {
        depletionAge = age;
        isDepletionYear = true;
      }
      rawClosing = 0;
    }

    rows.push({
      age,
      year: calendarYear,
      phase: isRetired ? 'retirement' : 'accumulation',
      openingBalance,
      annualContribution,
      annualLifestyleExpense,
      annualMedicalExpense,
      annualExpense,
      milestoneOutflow,
      milestoneLabels,
      effectiveReturnRate: rateUsed * 100,
      investmentReturn,
      closingBalance: rawClosing,
      isRetirementYear,
      isDepletionYear,
    });

    balance = rawClosing;
  }

  return {
    rows,
    projectedCorpusAtRetirement,
    depletionAge,
    legacySurplus: rows[rows.length - 1]?.closingBalance ?? 0,
    requiredTargetCorpus,
    requiredTargetCorpusPreTax,
    futureMonthlyLifestyle,
    futureMonthlyMedical,
    blendedInflationRate: blendedInflation * 100,
    effectivePreReturn: effectivePreReturnPct,
    effectivePostReturn: effectivePostReturnPct,
    totalMilestonesInflated,
  };
}

/**
 * Checks whether a given scenario satisfies both target corpus and full life expectancy survival
 */
function isPlanFullyFunded(inputs: RetirementInputs, useStress: boolean): boolean {
  const sim = runSingleSimulation(inputs, useStress);
  return (
    sim.projectedCorpusAtRetirement >= sim.requiredTargetCorpus &&
    sim.depletionAge === null
  );
}

/**
 * Numerically calculates 3 actionable ways to bridge a retirement shortfall
 */
function solveBridgeOptions(
  inputs: RetirementInputs,
  useStress: boolean
): BridgeOption[] {
  const options: BridgeOption[] = [];

  // Option A: Increase Monthly SIP
  let lowSip = 500;
  let highSip = 1500000;
  let solvedDeltaSip: number | null = null;

  if (
    isPlanFullyFunded(
      { ...inputs, monthlySip: inputs.monthlySip + highSip },
      useStress
    )
  ) {
    while (lowSip <= highSip) {
      const mid = Math.floor((lowSip + highSip) / 2 / 500) * 500;
      const testVal = Math.max(500, mid);
      if (
        isPlanFullyFunded(
          { ...inputs, monthlySip: inputs.monthlySip + testVal },
          useStress
        )
      ) {
        solvedDeltaSip = testVal;
        highSip = testVal - 500;
      } else {
        lowSip = testVal + 500;
      }
    }
  }

  options.push({
    id: 'sip',
    title: 'Boost Monthly SIP',
    description:
      solvedDeltaSip !== null
        ? `Increase your monthly investment to ${formatINR(inputs.monthlySip + solvedDeltaSip)}/mo starting today.`
        : 'Substantial SIP increase required alongside a step-up or delayed retirement.',
    deltaLabel:
      solvedDeltaSip !== null ? `+ ${formatINR(solvedDeltaSip)} / mo` : 'Not enough alone',
    achievable: solvedDeltaSip !== null,
    newMonthlySip:
      solvedDeltaSip !== null ? inputs.monthlySip + solvedDeltaSip : undefined,
  });

  // Option B: Increase Annual Step-Up %
  let solvedExtraStepUp: number | null = null;
  for (let delta = 0.5; delta <= 35; delta += 0.5) {
    const candidate = Math.min(45, inputs.stepUpSipRate + delta);
    if (
      isPlanFullyFunded({ ...inputs, stepUpSipRate: candidate }, useStress)
    ) {
      solvedExtraStepUp = Number(delta.toFixed(1));
      break;
    }
    if (candidate >= 45) break;
  }

  options.push({
    id: 'stepup',
    title: 'Accelerate Annual Step-Up',
    description:
      solvedExtraStepUp !== null
        ? `Step up your SIP by ${(inputs.stepUpSipRate + solvedExtraStepUp).toFixed(1)}% each year as income grows.`
        : 'Step-up alone cannot close the gap within a 45% annual cap.',
    deltaLabel:
      solvedExtraStepUp !== null ? `+ ${solvedExtraStepUp}% / yr` : 'Combine with SIP',
    achievable: solvedExtraStepUp !== null,
    newStepUpRate:
      solvedExtraStepUp !== null
        ? Number((inputs.stepUpSipRate + solvedExtraStepUp).toFixed(1))
        : undefined,
  });

  // Option C: Delay Retirement Age
  let solvedDelayYears: number | null = null;
  const maxDelay = Math.max(0, inputs.lifeExpectancy - inputs.retirementAge - 2);
  for (let extra = 1; extra <= Math.min(18, maxDelay); extra++) {
    if (
      isPlanFullyFunded(
        { ...inputs, retirementAge: inputs.retirementAge + extra },
        useStress
      )
    ) {
      solvedDelayYears = extra;
      break;
    }
  }

  options.push({
    id: 'delay',
    title: 'Extend Working Horizon',
    description:
      solvedDelayYears !== null
        ? `Retire at age ${inputs.retirementAge + solvedDelayYears} to add compounding years and shorten drawdown.`
        : 'Retiring later reduces gap, but needs higher SIP or step-up too.',
    deltaLabel:
      solvedDelayYears !== null
        ? `+ ${solvedDelayYears} ${solvedDelayYears === 1 ? 'Year' : 'Years'}`
        : 'Combine fixes',
    achievable: solvedDelayYears !== null,
    newRetirementAge:
      solvedDelayYears !== null
        ? inputs.retirementAge + solvedDelayYears
        : undefined,
  });

  return options;
}

export function runRetirementPlanner(inputs: RetirementInputs): SimulationResult {
  const baseline = runSingleSimulation(inputs, false);
  const stress = inputs.enableStressTest
    ? runSingleSimulation(inputs, true)
    : null;

  const activeSim = stress ?? baseline;
  const currentAge = Math.max(18, Math.round(inputs.currentAge));
  const retirementAge = Math.max(currentAge + 1, Math.round(inputs.retirementAge));
  const lifeExpectancy = Math.max(retirementAge + 1, Math.round(inputs.lifeExpectancy));
  const yearsToRetire = retirementAge - currentAge;
  const retirementYears = lifeExpectancy - retirementAge + 1;

  const blendedInfDecimal = baseline.blendedInflationRate / 100;
  const requiredTargetCorpusTodayValue =
    baseline.requiredTargetCorpus / Math.pow(1 + blendedInfDecimal, yearsToRetire);

  // Equivalent monthly tax drag burden during retirement
  const futureMonthlyTaxImpact = inputs.applyTaxDrag
    ? Math.max(
        0,
        (baseline.requiredTargetCorpus - baseline.requiredTargetCorpusPreTax) /
          (retirementYears * 12)
      )
    : 0;

  const shortfallOrSurplus =
    activeSim.projectedCorpusAtRetirement - baseline.requiredTargetCorpus;

  const isOnTrack =
    shortfallOrSurplus >= 0 && activeSim.depletionAge === null;

  const bridgeOptions = !isOnTrack
    ? solveBridgeOptions(inputs, inputs.enableStressTest)
    : [];

  return {
    summary: {
      requiredTargetCorpus: baseline.requiredTargetCorpus,
      requiredTargetCorpusTodayValue,
      projectedCorpusAtRetirement: activeSim.projectedCorpusAtRetirement,
      shortfallOrSurplus,
      isOnTrack,
      depletionAge: activeSim.depletionAge,
      legacySurplus: activeSim.legacySurplus,
      futureMonthlyLifestyle: baseline.futureMonthlyLifestyle,
      futureMonthlyMedical: baseline.futureMonthlyMedical,
      futureMonthlyTaxImpact,
      futureMonthlyTotal:
        baseline.futureMonthlyLifestyle + baseline.futureMonthlyMedical,
      blendedInflationRate: baseline.blendedInflationRate,
      effectivePreReturn: baseline.effectivePreReturn,
      effectivePostReturn: baseline.effectivePostReturn,
      totalMilestonesInflated: baseline.totalMilestonesInflated,
    },
    baselineRows: baseline.rows,
    stressRows: stress ? stress.rows : null,
    stressDepletionAge: stress ? stress.depletionAge : null,
    stressProjectedAtRetirement: stress
      ? stress.projectedCorpusAtRetirement
      : baseline.projectedCorpusAtRetirement,
    stressLegacySurplus: stress ? stress.legacySurplus : baseline.legacySurplus,
    bridgeOptions,
  };
}
