import { MilestoneExpense, RetirementInputs } from '../types/retirement';

export const DEFAULT_INPUTS: RetirementInputs = {
  currentAge: 28,
  retirementAge: 60,
  lifeExpectancy: 85,
  monthlyLifestyleExpense: 50000,
  lifestyleInflation: 6.0,
  monthlyMedicalExpense: 8000,
  medicalInflation: 12.0,
  existingCorpus: 1200000,
  useCorpusBreakdown: false,
  corpusBreakdown: {
    epf: 450000,
    ppf: 200000,
    nps: 150000,
    mutualFunds: 300000,
    fdOthers: 100000,
  },
  preRetirementReturn: 12.0,
  postRetirementReturn: 7.5,
  monthlySip: 25000,
  stepUpSipRate: 10.0,
  milestones: [
    {
      id: 'm1',
      label: "Child's Higher Education",
      targetAge: 48,
      todayCost: 1500000,
    },
  ],
  applyTaxDrag: true,
  preTaxDrag: 12.5,
  postTaxDrag: 15.0,
  enableStressTest: false,
  stressCrashRate: -15,
};

export interface StarterPreset {
  id: string;
  label: string;
  inputs: RetirementInputs;
}

export const STARTER_PRESETS: StarterPreset[] = [
  {
    id: 'age25',
    label: 'Age 25 Starter',
    inputs: {
      ...DEFAULT_INPUTS,
      currentAge: 25,
      retirementAge: 60,
      lifeExpectancy: 85,
      monthlyLifestyleExpense: 35000,
      monthlyMedicalExpense: 5000,
      existingCorpus: 300000,
      useCorpusBreakdown: false,
      corpusBreakdown: {
        epf: 150000,
        ppf: 50000,
        nps: 0,
        mutualFunds: 100000,
        fdOthers: 0,
      },
      monthlySip: 15000,
      stepUpSipRate: 10,
      milestones: [
        { id: 'p25-1', label: 'House Downpayment', targetAge: 33, todayCost: 1500000 },
      ],
    },
  },
  {
    id: 'age35',
    label: 'Age 35 Family',
    inputs: {
      ...DEFAULT_INPUTS,
      currentAge: 35,
      retirementAge: 60,
      lifeExpectancy: 85,
      monthlyLifestyleExpense: 70000,
      monthlyMedicalExpense: 10000,
      existingCorpus: 2800000,
      useCorpusBreakdown: false,
      corpusBreakdown: {
        epf: 1000000,
        ppf: 400000,
        nps: 300000,
        mutualFunds: 900000,
        fdOthers: 200000,
      },
      monthlySip: 45000,
      stepUpSipRate: 10,
      milestones: [
        { id: 'p35-1', label: 'Child College', targetAge: 50, todayCost: 2000000 },
      ],
    },
  },
  {
    id: 'age45',
    label: 'Age 45 Catch-Up',
    inputs: {
      ...DEFAULT_INPUTS,
      currentAge: 45,
      retirementAge: 62,
      lifeExpectancy: 85,
      monthlyLifestyleExpense: 85000,
      monthlyMedicalExpense: 15000,
      existingCorpus: 6500000,
      useCorpusBreakdown: false,
      corpusBreakdown: {
        epf: 2500000,
        ppf: 1000000,
        nps: 500000,
        mutualFunds: 2000000,
        fdOthers: 500000,
      },
      monthlySip: 75000,
      stepUpSipRate: 8,
      milestones: [
        { id: 'p45-1', label: 'Child Marriage', targetAge: 54, todayCost: 2500000 },
      ],
    },
  },
];

/**
 * Formats a number in full Indian comma style: e.g. 12,50,000 -> "₹ 12,50,000"
 */
export function formatINR(amount: number, showDecimals = false): string {
  if (!Number.isFinite(amount)) return '₹ 0';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: showDecimals ? 2 : 0,
    minimumFractionDigits: showDecimals ? 2 : 0,
  }).format(showDecimals ? abs : Math.round(abs));
  return `${sign}₹ ${formatted}`;
}

/**
 * Formats raw Indian commas without currency symbol for text inputs
 */
export function formatIndianCommas(amount: number): string {
  if (!Number.isFinite(amount)) return '0';
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(Math.max(0, amount)));
}

/**
 * Parses an Indian-formatted string back into a clean finite number
 */
export function parseIndianNumber(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Formats Indian compact currency: Crores (Cr), Lakhs (L), or Thousands/Full INR
 */
export function formatIndianCompact(amount: number): string {
  if (!Number.isFinite(amount)) return '₹ 0';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);

  if (abs >= 1e7) {
    const cr = abs / 1e7;
    return `${sign}₹ ${cr.toFixed(cr >= 100 ? 1 : 2)} Cr`;
  }
  if (abs >= 1e5) {
    const l = abs / 1e5;
    return `${sign}₹ ${l.toFixed(l >= 100 ? 1 : 2)} L`;
  }
  return formatINR(amount);
}

/**
 * Short axis tick label for Chart.js
 */
export function formatAxisINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  const abs = Math.abs(amount);
  if (abs >= 1e7) return `₹${(amount / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `₹${(amount / 1e5).toFixed(0)}L`;
  if (abs >= 1e3) return `₹${(amount / 1e3).toFixed(0)}k`;
  return `₹${Math.round(amount)}`;
}

/**
 * Serialize inputs to URL query string
 */
export function encodeInputsToQuery(inputs: RetirementInputs): string {
  const params = new URLSearchParams();
  params.set('ca', String(inputs.currentAge));
  params.set('ra', String(inputs.retirementAge));
  params.set('le', String(inputs.lifeExpectancy));
  params.set('ml', String(inputs.monthlyLifestyleExpense));
  params.set('li', String(inputs.lifestyleInflation));
  params.set('mm', String(inputs.monthlyMedicalExpense));
  params.set('mi', String(inputs.medicalInflation));
  params.set('ec', String(inputs.existingCorpus));
  params.set('ub', inputs.useCorpusBreakdown ? '1' : '0');
  if (inputs.useCorpusBreakdown) {
    params.set(
      'cb',
      [
        inputs.corpusBreakdown.epf,
        inputs.corpusBreakdown.ppf,
        inputs.corpusBreakdown.nps,
        inputs.corpusBreakdown.mutualFunds,
        inputs.corpusBreakdown.fdOthers,
      ].join(',')
    );
  }
  params.set('pr', String(inputs.preRetirementReturn));
  params.set('rr', String(inputs.postRetirementReturn));
  params.set('sip', String(inputs.monthlySip));
  params.set('su', String(inputs.stepUpSipRate));
  params.set('tx', inputs.applyTaxDrag ? '1' : '0');
  params.set('ptx', String(inputs.preTaxDrag));
  params.set('rtx', String(inputs.postTaxDrag));
  params.set('st', inputs.enableStressTest ? '1' : '0');
  params.set('scr', String(inputs.stressCrashRate));

  if (inputs.milestones.length > 0) {
    const serialized = inputs.milestones
      .map((m) => `${encodeURIComponent(m.label)}~${m.targetAge}~${m.todayCost}`)
      .join('|');
    params.set('ms', serialized);
  } else {
    params.set('ms', 'none');
  }

  return params.toString();
}

/**
 * Parse URL query string back into RetirementInputs (merging safely with defaults)
 */
export function decodeInputsFromQuery(search: string): RetirementInputs | null {
  const params = new URLSearchParams(search);
  if (!params.has('ca') && !params.has('sip') && !params.has('ml')) {
    return null;
  }

  const num = (key: string, fallback: number, min: number, max: number) => {
    const raw = params.get(key);
    if (raw === null) return fallback;
    const val = Number.parseFloat(raw);
    if (!Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, val));
  };

  const currentAge = Math.round(num('ca', DEFAULT_INPUTS.currentAge, 18, 70));
  const retirementAge = Math.round(
    num('ra', DEFAULT_INPUTS.retirementAge, currentAge + 1, 85)
  );
  const lifeExpectancy = Math.round(
    num('le', DEFAULT_INPUTS.lifeExpectancy, retirementAge + 1, 105)
  );

  let corpusBreakdown = { ...DEFAULT_INPUTS.corpusBreakdown };
  const cbRaw = params.get('cb');
  if (cbRaw) {
    const parts = cbRaw.split(',').map((p) => Math.max(0, Number.parseFloat(p) || 0));
    if (parts.length === 5) {
      corpusBreakdown = {
        epf: parts[0],
        ppf: parts[1],
        nps: parts[2],
        mutualFunds: parts[3],
        fdOthers: parts[4],
      };
    }
  }

  const useCorpusBreakdown = params.get('ub') === '1';
  const existingCorpus = useCorpusBreakdown
    ? corpusBreakdown.epf +
      corpusBreakdown.ppf +
      corpusBreakdown.nps +
      corpusBreakdown.mutualFunds +
      corpusBreakdown.fdOthers
    : num('ec', DEFAULT_INPUTS.existingCorpus, 0, 500000000);

  let milestones: MilestoneExpense[] = DEFAULT_INPUTS.milestones;
  const msRaw = params.get('ms');
  if (msRaw === 'none') {
    milestones = [];
  } else if (msRaw) {
    const parsed: MilestoneExpense[] = [];
    msRaw.split('|').forEach((item, idx) => {
      const [labelEnc, ageStr, costStr] = item.split('~');
      const targetAge = Math.round(Number.parseFloat(ageStr));
      const todayCost = Number.parseFloat(costStr);
      if (labelEnc && Number.isFinite(targetAge) && Number.isFinite(todayCost)) {
        parsed.push({
          id: `ms-${idx + 1}`,
          label: decodeURIComponent(labelEnc).slice(0, 60),
          targetAge: Math.min(100, Math.max(currentAge, targetAge)),
          todayCost: Math.max(0, todayCost),
        });
      }
    });
    milestones = parsed;
  }

  return {
    currentAge,
    retirementAge,
    lifeExpectancy,
    monthlyLifestyleExpense: num('ml', DEFAULT_INPUTS.monthlyLifestyleExpense, 5000, 5000000),
    lifestyleInflation: num('li', DEFAULT_INPUTS.lifestyleInflation, 1, 15),
    monthlyMedicalExpense: num('mm', DEFAULT_INPUTS.monthlyMedicalExpense, 0, 2000000),
    medicalInflation: num('mi', DEFAULT_INPUTS.medicalInflation, 2, 20),
    existingCorpus,
    useCorpusBreakdown,
    corpusBreakdown,
    preRetirementReturn: num('pr', DEFAULT_INPUTS.preRetirementReturn, 2, 22),
    postRetirementReturn: num('rr', DEFAULT_INPUTS.postRetirementReturn, 2, 16),
    monthlySip: num('sip', DEFAULT_INPUTS.monthlySip, 0, 5000000),
    stepUpSipRate: num('su', DEFAULT_INPUTS.stepUpSipRate, 0, 35),
    milestones,
    applyTaxDrag: params.has('tx') ? params.get('tx') === '1' : DEFAULT_INPUTS.applyTaxDrag,
    preTaxDrag: num('ptx', DEFAULT_INPUTS.preTaxDrag, 0, 40),
    postTaxDrag: num('rtx', DEFAULT_INPUTS.postTaxDrag, 0, 40),
    enableStressTest: params.get('st') === '1',
    stressCrashRate: num('scr', DEFAULT_INPUTS.stressCrashRate, -30, 5),
  };
}
