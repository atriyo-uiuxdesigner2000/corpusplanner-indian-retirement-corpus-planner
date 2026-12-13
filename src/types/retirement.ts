export interface CorpusBreakdown {
  epf: number;
  ppf: number;
  nps: number;
  mutualFunds: number;
  fdOthers: number;
}

export interface MilestoneExpense {
  id: string;
  label: string;
  targetAge: number;
  todayCost: number;
}

export interface RetirementInputs {
  // A. Personal & Timeline
  currentAge: number;
  retirementAge: number;
  lifeExpectancy: number;

  // B. Expense & Dual-Inflation Modeling
  monthlyLifestyleExpense: number;
  lifestyleInflation: number; // % p.a.
  monthlyMedicalExpense: number;
  medicalInflation: number; // % p.a.

  // C. Existing Savings & Instruments
  existingCorpus: number;
  useCorpusBreakdown: boolean;
  corpusBreakdown: CorpusBreakdown;
  preRetirementReturn: number; // % p.a.
  postRetirementReturn: number; // % p.a.

  // D. Step-Up SIP & Milestones
  monthlySip: number;
  stepUpSipRate: number; // % p.a.
  milestones: MilestoneExpense[];

  // E. Tax Reality & Stress-Test Controls
  applyTaxDrag: boolean;
  preTaxDrag: number; // % of return lost to tax (e.g. 12.5% LTCG)
  postTaxDrag: number; // % of return lost to tax (e.g. 15% slab/SWP)
  enableStressTest: boolean;
  stressCrashRate: number; // % return in first 2 retirement years (e.g. -15 or 0)
}

export interface YearlyCashflowRow {
  age: number;
  year: number;
  phase: 'accumulation' | 'retirement';
  openingBalance: number;
  annualContribution: number;
  annualLifestyleExpense: number;
  annualMedicalExpense: number;
  annualExpense: number;
  milestoneOutflow: number;
  milestoneLabels: string[];
  effectiveReturnRate: number;
  investmentReturn: number;
  closingBalance: number;
  isRetirementYear: boolean;
  isDepletionYear: boolean;
}

export interface BridgeOption {
  id: 'sip' | 'stepup' | 'delay';
  title: string;
  description: string;
  deltaLabel: string;
  achievable: boolean;
  newMonthlySip?: number;
  newStepUpRate?: number;
  newRetirementAge?: number;
}

export interface SimulationSummary {
  requiredTargetCorpus: number;
  requiredTargetCorpusTodayValue: number;
  projectedCorpusAtRetirement: number;
  shortfallOrSurplus: number; // positive = surplus, negative = shortfall
  isOnTrack: boolean;
  depletionAge: number | null; // null means lasts through lifeExpectancy+
  legacySurplus: number;
  futureMonthlyLifestyle: number;
  futureMonthlyMedical: number;
  futureMonthlyTaxImpact: number;
  futureMonthlyTotal: number;
  blendedInflationRate: number;
  effectivePreReturn: number;
  effectivePostReturn: number;
  totalMilestonesInflated: number;
}

export interface SimulationResult {
  summary: SimulationSummary;
  baselineRows: YearlyCashflowRow[];
  stressRows: YearlyCashflowRow[] | null;
  stressDepletionAge: number | null;
  stressProjectedAtRetirement: number;
  stressLegacySurplus: number;
  bridgeOptions: BridgeOption[];
}
