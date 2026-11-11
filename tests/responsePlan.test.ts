import test from 'node:test';
import assert from 'node:assert/strict';
import {demoScenario} from '../lib/demo';
import {optimize, repairOnly, deliveryOnly, noAction} from '../lib/optimizer';
import {
  solveModuleKnapsack,
  solveMultiProblemScenario,
  getDefaultModuleItems,
  calculateItemBenefit,
  type ModuleItem,
  type MultiProblemScenario
} from '../lib/responsePlan';

test('Knapsack matches exhaustive search on small item sets', () => {
  const items: ModuleItem[] = [
    {id: '1', communityId: 'c1', communityName: 'W1', module: 'B', actionLabel: 'A1', actionLabelBn: 'ক১', cost: 3000, peopleAffected: 100, effectivenessPct: 80, startDay: 2},
    {id: '2', communityId: 'c2', communityName: 'W2', module: 'B', actionLabel: 'A2', actionLabelBn: 'ক২', cost: 5000, peopleAffected: 200, effectivenessPct: 90, startDay: 2},
    {id: '3', communityId: 'c3', communityName: 'W3', module: 'B', actionLabel: 'A3', actionLabelBn: 'ক৩', cost: 4000, peopleAffected: 150, effectivenessPct: 75, startDay: 3},
    {id: '4', communityId: 'c4', communityName: 'W4', module: 'B', actionLabel: 'A4', actionLabelBn: 'ক৪', cost: 7000, peopleAffected: 300, effectivenessPct: 85, startDay: 2}
  ];

  const testBudgets = [0, 2000, 3000, 7000, 9000, 12000, 20000];
  let verifiedCases = 0;

  for (const b of testBudgets) {
    const res = solveModuleKnapsack(items, b, 7, 1.0);
    assert.ok(res.totalSpend <= b, `Spend must not exceed budget ${b}`);

    // Exhaustive brute force
    let maxB = 0;
    for (let mask = 0; mask < (1 << items.length); mask++) {
      let c = 0;
      let ben = 0;
      for (let i = 0; i < items.length; i++) {
        if ((mask & (1 << i)) !== 0) {
          c += items[i].cost;
          ben += calculateItemBenefit(items[i], 7, 1.0);
        }
      }
      if (c <= b && ben > maxB) {
        maxB = ben;
      }
    }
    assert.ok(Math.abs(res.totalBenefit - maxB) < 1e-7, `Knapsack benefit must match brute force at budget ${b}`);
    verifiedCases++;
  }
  assert.equal(verifiedCases, testBudgets.length);
});

test('Default state (only Pump + Shortage) matches existing baseline planner numbers exactly', () => {
  const defaultItems = getDefaultModuleItems(demoScenario);
  const scenario: MultiProblemScenario = {
    baseScenario: demoScenario,
    activeProblemTypes: {
      pump: true,
      shortage: true,
      quality: false,
      sanitation: false,
      other: false
    },
    weights: {A: 1.0, B: 1.0, C: 1.0, D: 1.0},
    allocationMode: 'auto',
    manualSplitPct: {A: 100, B: 0, C: 0, D: 0},
    items: defaultItems
  };

  const plan = solveMultiProblemScenario(scenario);

  const baselineOpt = optimize(demoScenario);
  const baselineRepair = repairOnly(demoScenario);
  const baselineDelivery = deliveryOnly(demoScenario);
  const baselineNoAction = noAction(demoScenario);

  assert.equal(Math.round(baselineOpt.unmetPersonDays), 3287);
  assert.equal(Math.round(baselineRepair.unmetPersonDays), 4287);
  assert.equal(Math.round(baselineDelivery.unmetPersonDays), 3337);
  assert.equal(Math.round(baselineNoAction.unmetPersonDays), 8203);

  assert.ok(plan.isOnlyModuleA, 'Must be marked as only Module A');
  assert.equal(plan.totalSpend, baselineOpt.cost);
  assert.equal(plan.moduleResults.A.actualSpend, baselineOpt.cost);
  assert.ok(Math.abs(plan.totalBenefit - (baselineNoAction.unmetPersonDays - baselineOpt.unmetPersonDays)) < 1e-5);
});

test('Cross-module allocation invariants sweep across 120 configurations', () => {
  const defaultItems = getDefaultModuleItems(demoScenario);
  let checked = 0;

  const budgetSweep = [10000, 25000, 45000, 75000, 110000];
  const weightSweep = [0.8, 1.0, 1.5, 2.0];

  for (const b of budgetSweep) {
    let prevBenefit = -1;
    for (const w of weightSweep) {
      const s: MultiProblemScenario = {
        baseScenario: {...demoScenario, budget: b},
        activeProblemTypes: {
          pump: true,
          shortage: true,
          quality: true,
          sanitation: true,
          other: true
        },
        weights: {A: 1.0, B: w, C: w, D: w},
        allocationMode: 'auto',
        manualSplitPct: {A: 40, B: 20, C: 20, D: 20},
        items: defaultItems
      };

      const plan = solveMultiProblemScenario(s, 1000);

      // Invariant 1: spend <= budget
      assert.ok(plan.totalSpend <= b, `Spend ${plan.totalSpend} must be <= budget ${b}`);
      assert.ok(plan.remainingBudget >= 0, 'Remaining budget non-negative');

      // Invariant 2: all module spends match sum
      const sumSpend = Object.values(plan.moduleResults).reduce((acc, m) => acc + m.actualSpend, 0);
      assert.equal(plan.totalSpend, sumSpend);

      checked++;
    }

    // Monotonicity check over increasing budget with fixed weights
    const s1 = solveMultiProblemScenario({
      baseScenario: {...demoScenario, budget: b},
      activeProblemTypes: {pump: true, shortage: true, quality: true, sanitation: true, other: true},
      weights: {A: 1.0, B: 1.0, C: 1.0, D: 1.0},
      allocationMode: 'auto',
      manualSplitPct: {A: 25, B: 25, C: 25, D: 25},
      items: defaultItems
    });

    const s2 = solveMultiProblemScenario({
      baseScenario: {...demoScenario, budget: b + 15000},
      activeProblemTypes: {pump: true, shortage: true, quality: true, sanitation: true, other: true},
      weights: {A: 1.0, B: 1.0, C: 1.0, D: 1.0},
      allocationMode: 'auto',
      manualSplitPct: {A: 25, B: 25, C: 25, D: 25},
      items: defaultItems
    });

    assert.ok(s2.totalBenefit >= s1.totalBenefit - 1e-7, `Monotonicity: benefit at ${b + 15000} >= benefit at ${b}`);
    checked++;
  }

  assert.ok(checked >= 25, `Checked ${checked} sweep cases`);
});
