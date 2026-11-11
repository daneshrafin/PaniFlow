import type {Action, Plan, Scenario} from './types';
import {optimize, repairOnly, deliveryOnly, noAction} from './optimizer';

export type ProblemType = 'pump' | 'shortage' | 'quality' | 'sanitation' | 'other';
export type ModuleId = 'A' | 'B' | 'C' | 'D';

export interface ModuleItem {
  id: string;
  communityId: string;
  communityName: string;
  module: 'B' | 'C' | 'D';
  actionLabel: string;
  actionLabelBn: string;
  cost: number;
  peopleAffected: number;
  effectivenessPct: number; // 0 - 100 (default 80)
  startDay: number; // 1-indexed (default 2)
}

export interface MultiProblemScenario {
  baseScenario: Scenario;
  activeProblemTypes: Record<ProblemType, boolean>;
  weights: Record<ModuleId, number>; // 0.5 to 3.0, default 1.0
  allocationMode: 'auto' | 'manual';
  manualSplitPct: Record<ModuleId, number>; // must sum to 100
  items: {
    B: ModuleItem[];
    C: ModuleItem[];
    D: ModuleItem[];
  };
}

export interface FundedModuleItem extends ModuleItem {
  funded: boolean;
  benefit: number;
  unfundedReason?: string;
}

export interface ModulePlanResult {
  moduleId: ModuleId;
  name: string;
  nameBn: string;
  active: boolean;
  allocatedBudget: number;
  actualSpend: number;
  benefit: number; // person-days of need met
  planA?: Plan;
  fundedItems?: FundedModuleItem[];
  unfundedItems?: FundedModuleItem[];
}

export interface WholeBudgetPlan {
  totalBudget: number;
  totalSpend: number;
  remainingBudget: number;
  totalBenefit: number;
  moduleResults: Record<ModuleId, ModulePlanResult>;
  waterSupplyOnlyBenefit: number;
  waterSupplyOnlySpend: number;
  isOnlyModuleA: boolean;
}

/**
 * Default items generator for modules B, C, D based on scenario communities
 */
export function getDefaultModuleItems(scenario: Scenario): {B: ModuleItem[]; C: ModuleItem[]; D: ModuleItem[]} {
  const B: ModuleItem[] = [];
  const C: ModuleItem[] = [];
  const D: ModuleItem[] = [];

  const bDefaults = [
    {cost: 8500, label: 'Well source testing & chlorination', labelBn: 'কূপের পানি পরীক্ষা ও ক্লোরিনেশন', pct: 85, day: 2, peopleFrac: 0.8},
    {cost: 10000, label: 'Water purification tablets & testing', labelBn: 'পানি বিশুদ্ধকরণ ট্যাবলেট ও পরীক্ষা', pct: 80, day: 2, peopleFrac: 0.85},
    {cost: 6000, label: 'Bleaching powder well treatment', labelBn: 'ব্লিচিং পাউডার দিয়ে কূপ শোধন', pct: 90, day: 2, peopleFrac: 0.8},
    {cost: 7500, label: 'Disinfection & mobile water quality kit', labelBn: 'জীবাণুমুক্তকরণ ও মোবাইল টেস্ট কিট', pct: 85, day: 3, peopleFrac: 0.75},
    {cost: 9000, label: 'Point-of-use chlorine dosing', labelBn: 'পয়েন্ট-অব-ইউজ ক্লোরিন সরবরাহ', pct: 80, day: 2, peopleFrac: 0.8},
    {cost: 8000, label: 'Emergency tube well sanitization', labelBn: 'জরুরি নলকূপ শোধন', pct: 85, day: 2, peopleFrac: 0.8}
  ];

  const cDefaults = [
    {cost: 12000, label: 'Emergency latrine repair', labelBn: 'জরুরি ল্যাট্রিন সংস্কার', pct: 80, day: 2, peopleFrac: 0.7},
    {cost: 15000, label: 'Temporary handwashing station setup', labelBn: 'অস্থায়ী হাত ধোয়ার কেন্দ্র স্থাপন', pct: 85, day: 2, peopleFrac: 0.75},
    {cost: 9000, label: 'Latrine pit desludging & lime treatment', labelBn: 'ল্যাট্রিন পিট পরিষ্কার ও চুন শোধন', pct: 80, day: 2, peopleFrac: 0.7},
    {cost: 14000, label: 'Elevated platform latrine installation', labelBn: 'উঁচু প্ল্যাটফর্ম ল্যাট্রিন নির্মাণ', pct: 85, day: 3, peopleFrac: 0.7},
    {cost: 11000, label: 'Sanitary barrier and drainage clearing', labelBn: 'নিরাপদ ড্রেনেজ ও বর্জ্য অপসারণ', pct: 75, day: 2, peopleFrac: 0.65},
    {cost: 13000, label: 'Communal hygiene station repair', labelBn: 'যৌথ স্বাস্থ্যবিধি কেন্দ্র মেরামত', pct: 80, day: 2, peopleFrac: 0.7}
  ];

  const dDefaults = [
    {cost: 5000, label: 'Hygiene & water storage kit distribution', labelBn: 'হাইজিন ও নিরাপদ পাত্র বিতরণ', pct: 75, day: 3, peopleFrac: 0.4},
    {cost: 6500, label: 'Safe water jerrycans & container support', labelBn: 'নিরাপদ পানির জেরিক্যান ও পাত্র প্রদান', pct: 80, day: 3, peopleFrac: 0.35},
    {cost: 4000, label: 'Community water safety awareness campaign', labelBn: 'পানি সুরক্ষা সচেতনতা ও পরামর্শ', pct: 70, day: 4, peopleFrac: 0.45},
    {cost: 5500, label: 'Elderly & vulnerable household distribution', labelBn: 'প্রবীণ ও বিশেষ চাহিদাসম্পন্ন পরিবারে সহায়তা', pct: 75, day: 3, peopleFrac: 0.3},
    {cost: 6000, label: 'Emergency water transport fuel subsidy', labelBn: 'জরুরি পানি পরিবহনে জ্বালানি সহায়তা', pct: 80, day: 3, peopleFrac: 0.4},
    {cost: 4500, label: 'Field assessment & safety monitoring', labelBn: 'মাঠপর্যায়ের ঝুঁকি নিরূপণ ও পর্যবেক্ষণ', pct: 70, day: 4, peopleFrac: 0.35}
  ];

  scenario.communities.forEach((c, i) => {
    const bDef = bDefaults[i % bDefaults.length];
    const cDef = cDefaults[i % cDefaults.length];
    const dDef = dDefaults[i % dDefaults.length];

    B.push({
      id: `b-${c.id}`,
      communityId: c.id,
      communityName: c.name,
      module: 'B',
      actionLabel: bDef.label,
      actionLabelBn: bDef.labelBn,
      cost: bDef.cost,
      peopleAffected: Math.max(10, Math.round(c.people * bDef.peopleFrac)),
      effectivenessPct: bDef.pct,
      startDay: bDef.day
    });

    C.push({
      id: `c-${c.id}`,
      communityId: c.id,
      communityName: c.name,
      module: 'C',
      actionLabel: cDef.label,
      actionLabelBn: cDef.labelBn,
      cost: cDef.cost,
      peopleAffected: Math.max(10, Math.round(c.people * cDef.peopleFrac)),
      effectivenessPct: cDef.pct,
      startDay: cDef.day
    });

    D.push({
      id: `d-${c.id}`,
      communityId: c.id,
      communityName: c.name,
      module: 'D',
      actionLabel: dDef.label,
      actionLabelBn: dDef.labelBn,
      cost: dDef.cost,
      peopleAffected: Math.max(10, Math.round(c.people * dDef.peopleFrac)),
      effectivenessPct: dDef.pct,
      startDay: dDef.day
    });
  });

  return {B, C, D};
}

/**
 * Calculates item benefit in person-days of need met
 */
export function calculateItemBenefit(item: ModuleItem, horizonDays: number, weight: number): number {
  const duration = Math.max(0, horizonDays - item.startDay + 1);
  return weight * item.peopleAffected * (item.effectivenessPct / 100) * duration;
}

/**
 * Solves 0/1 Knapsack exactly for a set of module items under a budget limit
 */
export function solveModuleKnapsack(
  items: ModuleItem[],
  budget: number,
  horizonDays: number,
  weight: number
): {funded: FundedModuleItem[]; unfunded: FundedModuleItem[]; totalSpend: number; totalBenefit: number} {
  const n = items.length;
  if (n === 0 || budget < 0) {
    const unfunded = items.map(it => ({
      ...it,
      funded: false,
      benefit: calculateItemBenefit(it, horizonDays, weight),
      unfundedReason: 'Insufficient module budget'
    }));
    return {funded: [], unfunded, totalSpend: 0, totalBenefit: 0};
  }

  // Exact 0/1 knapsack via power set or branch-and-bound for small N (N <= 10)
  let bestMask = 0;
  let bestBenefit = -1;
  let bestCost = Infinity;

  const totalSubsets = 1 << n;
  for (let mask = 0; mask < totalSubsets; mask++) {
    let cost = 0;
    let benefit = 0;
    for (let i = 0; i < n; i++) {
      if ((mask & (1 << i)) !== 0) {
        cost += items[i].cost;
        benefit += calculateItemBenefit(items[i], horizonDays, weight);
      }
    }
    if (cost <= budget) {
      if (benefit > bestBenefit + 1e-7 || (Math.abs(benefit - bestBenefit) <= 1e-7 && cost < bestCost)) {
        bestBenefit = benefit;
        bestCost = cost;
        bestMask = mask;
      }
    }
  }

  const funded: FundedModuleItem[] = [];
  const unfunded: FundedModuleItem[] = [];

  for (let i = 0; i < n; i++) {
    const b = calculateItemBenefit(items[i], horizonDays, weight);
    if ((bestMask & (1 << i)) !== 0) {
      funded.push({...items[i], funded: true, benefit: b});
    } else {
      unfunded.push({
        ...items[i],
        funded: false,
        benefit: b,
        unfundedReason: items[i].cost > budget ? 'Exceeds module budget ceiling' : 'Deprioritized within budget ceiling'
      });
    }
  }

  return {
    funded,
    unfunded,
    totalSpend: bestCost === Infinity ? 0 : bestCost,
    totalBenefit: Math.max(0, bestBenefit)
  };
}

/**
 * Solves Module A (Water supply) for a given budget
 */
export function solveModuleA(
  scenario: Scenario,
  budget: number,
  pumpActive: boolean,
  shortageActive: boolean,
  weightA: number
): {plan: Plan; benefit: number; actualSpend: number} {
  if (!pumpActive && !shortageActive) {
    const p = noAction(scenario);
    return {plan: p, benefit: 0, actualSpend: 0};
  }

  const sWithB: Scenario = {...scenario, budget: Math.max(0, budget)};
  const noActPlan = noAction(sWithB);

  let plan: Plan;
  if (pumpActive && shortageActive) {
    plan = optimize(sWithB);
  } else if (pumpActive) {
    plan = repairOnly(sWithB);
  } else {
    plan = deliveryOnly(sWithB);
  }

  const benefit = Math.max(0, (noActPlan.unmetPersonDays - plan.unmetPersonDays) * weightA);
  return {
    plan,
    benefit,
    actualSpend: plan.cost
  };
}

/**
 * Precomputes value curves and allocates total budget across active modules
 */
export function solveMultiProblemScenario(
  scenario: MultiProblemScenario,
  gridStep = 1000
): WholeBudgetPlan {
  const {baseScenario, activeProblemTypes, weights, allocationMode, manualSplitPct, items} = scenario;
  const totalBudget = baseScenario.budget;

  const isPump = activeProblemTypes.pump;
  const isShortage = activeProblemTypes.shortage;
  const isA = isPump || isShortage;
  const isB = activeProblemTypes.quality;
  const isC = activeProblemTypes.sanitation;
  const isD = activeProblemTypes.other;

  // Single module A shortcut (preserves exact baseline results)
  const isOnlyModuleA = isA && !isB && !isC && !isD;

  // Baseline water supply only for comparative reference
  const waterSupplyOnly = solveModuleA(baseScenario, totalBudget, true, true, 1.0);

  if (isOnlyModuleA && isPump && isShortage && allocationMode === 'auto') {
    const resA = solveModuleA(baseScenario, totalBudget, true, true, weights.A ?? 1.0);
    return {
      totalBudget,
      totalSpend: resA.actualSpend,
      remainingBudget: totalBudget - resA.actualSpend,
      totalBenefit: resA.benefit,
      waterSupplyOnlyBenefit: waterSupplyOnly.benefit,
      waterSupplyOnlySpend: waterSupplyOnly.actualSpend,
      isOnlyModuleA: true,
      moduleResults: {
        A: {
          moduleId: 'A',
          name: 'Water supply (pump + delivery)',
          nameBn: 'পানি সরবরাহ (মেরামত ও সরবরাহ)',
          active: true,
          allocatedBudget: totalBudget,
          actualSpend: resA.actualSpend,
          benefit: resA.benefit,
          planA: resA.plan
        },
        B: {moduleId: 'B', name: 'Water quality', nameBn: 'পানির মান ও বিশুদ্ধকরণ', active: false, allocatedBudget: 0, actualSpend: 0, benefit: 0},
        C: {moduleId: 'C', name: 'Sanitation & hygiene', nameBn: 'স্যানিটেশন ও স্বাস্থ্যবিধি', active: false, allocatedBudget: 0, actualSpend: 0, benefit: 0},
        D: {moduleId: 'D', name: 'Other emergency support', nameBn: 'অন্যান্য জরুরি সেবা', active: false, allocatedBudget: 0, actualSpend: 0, benefit: 0}
      }
    };
  }

  // Active modules list
  const activeModules: ModuleId[] = [];
  if (isA) activeModules.push('A');
  if (isB) activeModules.push('B');
  if (isC) activeModules.push('C');
  if (isD) activeModules.push('D');

  if (activeModules.length === 0) {
    return {
      totalBudget,
      totalSpend: 0,
      remainingBudget: totalBudget,
      totalBenefit: 0,
      waterSupplyOnlyBenefit: waterSupplyOnly.benefit,
      waterSupplyOnlySpend: waterSupplyOnly.actualSpend,
      isOnlyModuleA: false,
      moduleResults: {
        A: {moduleId: 'A', name: 'Water supply', nameBn: 'পানি সরবরাহ', active: false, allocatedBudget: 0, actualSpend: 0, benefit: 0},
        B: {moduleId: 'B', name: 'Water quality', nameBn: 'পানির মান', active: false, allocatedBudget: 0, actualSpend: 0, benefit: 0},
        C: {moduleId: 'C', name: 'Sanitation & hygiene', nameBn: 'স্যানিটেশন', active: false, allocatedBudget: 0, actualSpend: 0, benefit: 0},
        D: {moduleId: 'D', name: 'Other support', nameBn: 'অন্যান্য', active: false, allocatedBudget: 0, actualSpend: 0, benefit: 0}
      }
    };
  }

  let allocatedBudgets: Record<ModuleId, number> = {A: 0, B: 0, C: 0, D: 0};

  if (allocationMode === 'manual') {
    // Validate manual shares across active modules
    const totalRawPct = activeModules.reduce((sum, m) => sum + Math.max(0, manualSplitPct[m] ?? 0), 0);
    // If sum exceeds 100%, normalize proportionally so sum is <= 100%
    const scaleFactor = totalRawPct > 100 ? (100 / totalRawPct) : 1.0;

    let assigned = 0;
    activeModules.forEach(m => {
      const rawPct = Math.max(0, manualSplitPct[m] ?? 0);
      const effectivePct = totalRawPct <= 0 ? (100 / activeModules.length) : (rawPct * scaleFactor);
      const b = Math.floor((totalBudget * effectivePct) / 100);
      allocatedBudgets[m] = b;
      assigned += b;
    });

    const remainder = totalBudget - assigned;
    if (remainder > 0 && activeModules.length > 0 && totalRawPct <= 100) {
      allocatedBudgets[activeModules[0]] += remainder;
    }
  } else {
    // Exact Multiple-Choice Knapsack DP over budget grid with monetary tracking
    const step = Math.max(500, gridStep);
    const numPoints = Math.floor(totalBudget / step) + 1;
    const gridBudgets = Array.from({length: numPoints}, (_, i) => i * step);
    if (gridBudgets[gridBudgets.length - 1] < totalBudget) {
      gridBudgets.push(totalBudget);
    }

    // Precompute value curves for active modules
    const valueCurves: Record<ModuleId, {spend: number; benefit: number}[]> = {
      A: [],
      B: [],
      C: [],
      D: []
    };

    activeModules.forEach(m => {
      if (m === 'A') {
        valueCurves.A = gridBudgets.map(b => {
          const res = solveModuleA(baseScenario, b, isPump, isShortage, weights.A ?? 1.0);
          return {spend: res.actualSpend, benefit: res.benefit};
        });
      } else {
        const modItems = items[m] || [];
        valueCurves[m] = gridBudgets.map(b => {
          const res = solveModuleKnapsack(modItems, b, baseScenario.days, weights[m] ?? 1.0);
          return {spend: res.totalSpend, benefit: res.totalBenefit};
        });
      }
    });

    // DP table: dp[m_idx][b_idx] = max benefit
    const M = activeModules.length;
    const B_COUNT = gridBudgets.length;

    const dp: number[][] = Array.from({length: M}, () => Array(B_COUNT).fill(0));
    const choice: number[][] = Array.from({length: M}, () => Array(B_COUNT).fill(0));

    // First module base case
    const m0 = activeModules[0];
    for (let b = 0; b < B_COUNT; b++) {
      dp[0][b] = valueCurves[m0][b].benefit;
      choice[0][b] = b;
    }

    // Subsequent modules: track monetary budget bounds
    for (let i = 1; i < M; i++) {
      const mId = activeModules[i];
      for (let b = 0; b < B_COUNT; b++) {
        const bLimit = gridBudgets[b];
        let bestVal = -1;
        let bestAlloc = 0;
        for (let a = 0; a < B_COUNT; a++) {
          const aCost = gridBudgets[a];
          if (aCost > bLimit) break;
          const remBudget = bLimit - aCost;
          // Find largest grid index whose budget is <= remBudget
          let remIdx = 0;
          while (remIdx + 1 < B_COUNT && gridBudgets[remIdx + 1] <= remBudget) {
            remIdx++;
          }
          const curVal = dp[i - 1][remIdx] + valueCurves[mId][a].benefit;
          if (curVal > bestVal + 1e-7) {
            bestVal = curVal;
            bestAlloc = a;
          }
        }
        dp[i][b] = bestVal;
        choice[i][b] = bestAlloc;
      }
    }

    // Backtrack to find exact budget allocation per module
    let remBudget = totalBudget;
    for (let i = M - 1; i >= 1; i--) {
      const mId = activeModules[i];
      let bIdx = 0;
      while (bIdx + 1 < B_COUNT && gridBudgets[bIdx + 1] <= remBudget) {
        bIdx++;
      }
      const allocIdx = choice[i][bIdx];
      const alloc = Math.min(remBudget, gridBudgets[allocIdx]);
      allocatedBudgets[mId] = alloc;
      remBudget -= alloc;
    }
    allocatedBudgets[activeModules[0]] = Math.max(0, remBudget);
  }

  // Final evaluation of each module within its allocated budget
  const moduleResults: Record<ModuleId, ModulePlanResult> = {
    A: {
      moduleId: 'A',
      name: 'Water supply (pump + delivery)',
      nameBn: 'পানি সরবরাহ (মেরামত ও সরবরাহ)',
      active: isA,
      allocatedBudget: allocatedBudgets.A,
      actualSpend: 0,
      benefit: 0
    },
    B: {
      moduleId: 'B',
      name: 'Water quality',
      nameBn: 'পানির মান ও পরীক্ষা',
      active: isB,
      allocatedBudget: allocatedBudgets.B,
      actualSpend: 0,
      benefit: 0
    },
    C: {
      moduleId: 'C',
      name: 'Sanitation & hygiene',
      nameBn: 'স্যানিটেশন ও স্বাস্থ্যবিধি',
      active: isC,
      allocatedBudget: allocatedBudgets.C,
      actualSpend: 0,
      benefit: 0
    },
    D: {
      moduleId: 'D',
      name: 'Other emergency assistance',
      nameBn: 'অন্যান্য জরুরি সহায়তা',
      active: isD,
      allocatedBudget: allocatedBudgets.D,
      actualSpend: 0,
      benefit: 0
    }
  };

  if (isA) {
    const resA = solveModuleA(baseScenario, allocatedBudgets.A, isPump, isShortage, weights.A ?? 1.0);
    moduleResults.A.actualSpend = resA.actualSpend;
    moduleResults.A.benefit = resA.benefit;
    moduleResults.A.planA = resA.plan;
  }

  (['B', 'C', 'D'] as const).forEach(mId => {
    if (activeModules.includes(mId)) {
      const resK = solveModuleKnapsack(items[mId] || [], allocatedBudgets[mId], baseScenario.days, weights[mId] ?? 1.0);
      moduleResults[mId].actualSpend = resK.totalSpend;
      moduleResults[mId].benefit = resK.totalBenefit;
      moduleResults[mId].fundedItems = resK.funded;
      moduleResults[mId].unfundedItems = resK.unfunded;
    }
  });

  const totalSpend = Object.values(moduleResults).reduce((sum, m) => sum + m.actualSpend, 0);
  const totalBenefit = Object.values(moduleResults).reduce((sum, m) => sum + m.benefit, 0);

  return {
    totalBudget,
    totalSpend,
    remainingBudget: totalBudget - totalSpend,
    totalBenefit,
    moduleResults,
    waterSupplyOnlyBenefit: waterSupplyOnly.benefit,
    waterSupplyOnlySpend: waterSupplyOnly.actualSpend,
    isOnlyModuleA
  };
}
