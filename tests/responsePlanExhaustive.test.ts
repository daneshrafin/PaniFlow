import test from 'node:test';
import assert from 'node:assert/strict';
import {demoScenario} from '../lib/demo';
import {optimize, repairOnly, deliveryOnly, noAction} from '../lib/optimizer';
import {
  solveMultiProblemScenario,
  solveModuleKnapsack,
  calculateItemBenefit,
  getDefaultModuleItems,
  type ModuleItem,
  type MultiProblemScenario,
  type ModuleId
} from '../lib/responsePlan';

test('Exhaustive cross-module allocation grid search vs DP (100+ random instances)', () => {
  let exhaustiveCount = 0;

  // Pseudo-random deterministic generator for repeatable test runs
  let seed = 123456789;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const sampleItems: Record<'B' | 'C' | 'D', ModuleItem[]> = {
    B: [
      {id: 'b1', communityId: 'c1', communityName: 'W1', module: 'B', actionLabel: 'Water purification tabs', actionLabelBn: 'পানি বিশুদ্ধকরণ ট্যাবলেট', cost: 2000, peopleAffected: 120, effectivenessPct: 85, startDay: 2},
      {id: 'b2', communityId: 'c2', communityName: 'W2', module: 'B', actionLabel: 'Mobile testing lab', actionLabelBn: 'ভ্রাম্যমাণ ল্যাব', cost: 4000, peopleAffected: 250, effectivenessPct: 90, startDay: 2},
      {id: 'b3', communityId: 'c3', communityName: 'W3', module: 'B', actionLabel: 'Chlorine supply', actionLabelBn: 'ক্লোরিন সরবরাহ', cost: 3000, peopleAffected: 180, effectivenessPct: 80, startDay: 3}
    ],
    C: [
      {id: 'c1', communityId: 'c1', communityName: 'W1', module: 'C', actionLabel: 'Emergency latrine', actionLabelBn: 'জরুরি ল্যাট্রিন', cost: 3000, peopleAffected: 150, effectivenessPct: 80, startDay: 2},
      {id: 'c2', communityId: 'c2', communityName: 'W2', module: 'C', actionLabel: 'Hygiene kits', actionLabelBn: 'হাইজিন কিট', cost: 2000, peopleAffected: 200, effectivenessPct: 85, startDay: 1},
      {id: 'c3', communityId: 'c3', communityName: 'W3', module: 'C', actionLabel: 'Handwashing stations', actionLabelBn: 'হাত ধোয়ার পয়েন্ট', cost: 5000, peopleAffected: 300, effectivenessPct: 75, startDay: 2}
    ],
    D: [
      {id: 'd1', communityId: 'c1', communityName: 'W1', module: 'D', actionLabel: 'Culvert debris clearance', actionLabelBn: 'কালভার্ট পরিষ্কার', cost: 2000, peopleAffected: 110, effectivenessPct: 80, startDay: 1},
      {id: 'd2', communityId: 'c2', communityName: 'W2', module: 'D', actionLabel: 'Access boat transfer', actionLabelBn: 'নৌকা পারাপার', cost: 4000, peopleAffected: 220, effectivenessPct: 90, startDay: 2}
    ]
  };

  // Run over at least 100 random instances with varying budgets, active modules, and weights
  for (let iter = 0; iter < 105; iter++) {
    const budgetSteps = 2 + Math.floor(rnd() * 6); // 2 to 7 steps (2,000 to 7,000)
    const budget = budgetSteps * 1000;

    // Pick 2 to 4 active modules
    const actB = rnd() > 0.3;
    const actC = rnd() > 0.3;
    const actD = rnd() > 0.4 || (!actB && !actC);
    const actA = rnd() > 0.2 || (!actB && !actC && !actD);

    const activeList: ModuleId[] = [];
    if (actA) activeList.push('A');
    if (actB) activeList.push('B');
    if (actC) activeList.push('C');
    if (actD) activeList.push('D');

    const weightA = +(0.8 + rnd() * 1.2).toFixed(2);
    const weightB = +(0.8 + rnd() * 1.2).toFixed(2);
    const weightC = +(0.8 + rnd() * 1.2).toFixed(2);
    const weightD = +(0.8 + rnd() * 1.2).toFixed(2);

    const scenario: MultiProblemScenario = {
      baseScenario: {
        ...demoScenario,
        budget,
        communities: demoScenario.communities.slice(0, 2) // small community set for fast evaluation
      },
      activeProblemTypes: {
        pump: actA,
        shortage: actA,
        quality: actB,
        sanitation: actC,
        other: actD
      },
      weights: {A: weightA, B: weightB, C: weightC, D: weightD},
      allocationMode: 'auto',
      manualSplitPct: {A: 25, B: 25, C: 25, D: 25},
      items: sampleItems
    };

    // Precompute value curves on grid points
    const step = 1000;
    const gridBudgets = Array.from({length: budgetSteps + 1}, (_, i) => i * step);

    // Solve via multi-problem DP
    const plan = solveMultiProblemScenario(scenario, step);

    // Compute exhaustive brute-force over all budget splits on gridBudgets
    const M = activeList.length;
    let maxBruteBenefit = 0;

    // Recursive helper to enumerate all integer grid allocations summing to <= budgetSteps
    const enumerate = (modIdx: number, remainingSteps: number, currentBenefit: number) => {
      if (modIdx === M) {
        if (currentBenefit > maxBruteBenefit) {
          maxBruteBenefit = currentBenefit;
        }
        return;
      }

      const mId = activeList[modIdx];
      for (let s = 0; s <= remainingSteps; s++) {
        const b = s * step;
        let ben = 0;
        if (mId === 'A') {
          const opt = optimize({...scenario.baseScenario, budget: b});
          const noAct = noAction(scenario.baseScenario);
          ben = Math.max(0, (noAct.unmetPersonDays - opt.unmetPersonDays) * weightA);
        } else {
          const modRes = solveModuleKnapsack(sampleItems[mId], b, scenario.baseScenario.days, scenario.weights[mId]);
          ben = modRes.totalBenefit;
        }
        enumerate(modIdx + 1, remainingSteps - s, currentBenefit + ben);
      }
    };

    enumerate(0, budgetSteps, 0);

    // Assert DP equals exhaustive maximum benefit
    assert.ok(
      Math.abs(plan.totalBenefit - maxBruteBenefit) < 1e-7,
      `Instance ${iter}: DP benefit (${plan.totalBenefit}) must equal exhaustive optimum (${maxBruteBenefit}) at budget ${budget}`
    );

    // Assert spend invariant
    assert.ok(plan.totalSpend <= budget, `Instance ${iter}: total spend ${plan.totalSpend} <= budget ${budget}`);

    exhaustiveCount++;
  }

  console.log(`PASS: Verified ${exhaustiveCount} exhaustive allocation instances against DP.`);
  assert.ok(exhaustiveCount >= 100, `Must verify at least 100 exhaustive instances (verified: ${exhaustiveCount})`);
});

test('Exact baseline planner invariance check (Pump + Shortage)', () => {
  const opt = optimize(demoScenario);
  const repair = repairOnly(demoScenario);
  const delivery = deliveryOnly(demoScenario);
  const noAct = noAction(demoScenario);

  // Assert exact expected values
  assert.equal(Math.round(opt.unmetPersonDays), 3287, 'Optimized unmet person days must be exactly 3,287');
  assert.equal(Math.round(repair.unmetPersonDays), 4287, 'Repair-only unmet person days must be exactly 4,287');
  assert.equal(Math.round(delivery.unmetPersonDays), 3337, 'Delivery-only unmet person days must be exactly 3,337');
  assert.equal(Math.round(noAct.unmetPersonDays), 8203, 'No-action unmet person days must be exactly 8,203');

  // Verify through solveMultiProblemScenario default state
  const defaultItems = getDefaultModuleItems(demoScenario);
  const plan = solveMultiProblemScenario({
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
  });

  assert.equal(plan.totalSpend, opt.cost);
  assert.equal(Math.round(plan.totalBenefit), Math.round(noAct.unmetPersonDays - opt.unmetPersonDays));
  console.log('PASS: Exact baseline values verified (3,287 / 4,287 / 3,337 / 8,203).');
});

test('Allocation invariants & monotonicity sweep (50 sweep cases)', () => {
  const defaultItems = getDefaultModuleItems(demoScenario);
  let sweepCases = 0;

  const budgets = [5000, 15000, 30000, 50000, 80000];
  const weights = [0.8, 1.0, 1.4, 1.8, 2.5];

  for (const b of budgets) {
    for (const w of weights) {
      const scenario: MultiProblemScenario = {
        baseScenario: {...demoScenario, budget: b},
        activeProblemTypes: {pump: true, shortage: true, quality: true, sanitation: true, other: true},
        weights: {A: 1.0, B: w, C: w, D: w},
        allocationMode: 'auto',
        manualSplitPct: {A: 25, B: 25, C: 25, D: 25},
        items: defaultItems
      };

      const plan = solveMultiProblemScenario(scenario, 1000);

      // Invariant 1: spend <= budget
      assert.ok(plan.totalSpend <= b, `Spend ${plan.totalSpend} <= ${b}`);

      // Invariant 2: remaining budget >= 0
      assert.ok(plan.remainingBudget >= 0, `Remaining budget ${plan.remainingBudget} >= 0`);

      // Invariant 3: sum of module spends equals total spend
      const sumSpend = Object.values(plan.moduleResults).reduce((sum, m) => sum + m.actualSpend, 0);
      assert.equal(plan.totalSpend, sumSpend, `Sum of module spends ${sumSpend} == total spend ${plan.totalSpend}`);

      sweepCases++;
    }

    // Monotonicity check: budget b vs budget b + 10,000
    const p1 = solveMultiProblemScenario({
      baseScenario: {...demoScenario, budget: b},
      activeProblemTypes: {pump: true, shortage: true, quality: true, sanitation: true, other: true},
      weights: {A: 1.0, B: 1.0, C: 1.0, D: 1.0},
      allocationMode: 'auto',
      manualSplitPct: {A: 25, B: 25, C: 25, D: 25},
      items: defaultItems
    });

    const p2 = solveMultiProblemScenario({
      baseScenario: {...demoScenario, budget: b + 10000},
      activeProblemTypes: {pump: true, shortage: true, quality: true, sanitation: true, other: true},
      weights: {A: 1.0, B: 1.0, C: 1.0, D: 1.0},
      allocationMode: 'auto',
      manualSplitPct: {A: 25, B: 25, C: 25, D: 25},
      items: defaultItems
    });

    assert.ok(p2.totalBenefit >= p1.totalBenefit - 1e-7, `Monotonicity: benefit at ${b + 10000} >= benefit at ${b}`);
    sweepCases++;
  }

  console.log(`PASS: Verified ${sweepCases} sweep cases across invariants and monotonicity.`);
});

test('Regression tests from Submission Review: non-grid budget, invalid manual shares, and free actions', () => {
  const base = {
    baseScenario: {...demoScenario, budget: 1500},
    activeProblemTypes: {pump: false, shortage: false, quality: true, sanitation: true, other: false},
    weights: {A: 1, B: 1, C: 1, D: 1},
    allocationMode: 'auto' as const,
    manualSplitPct: {A: 0, B: 50, C: 50, D: 0},
    items: {
      B: [{...getDefaultModuleItems(demoScenario).B[0], cost: 1000, peopleAffected: 100, effectivenessPct: 100, startDay: 1}],
      C: [{...getDefaultModuleItems(demoScenario).C[0], cost: 1000, peopleAffected: 100, effectivenessPct: 100, startDay: 1}],
      D: []
    }
  };

  // 1. Non-grid budget overspend regression (budget: 1500)
  const gridRes = solveMultiProblemScenario(base);
  assert.ok(gridRes.totalSpend <= 1500, 'Non-grid spend must be <= 1500');
  assert.ok(gridRes.remainingBudget >= 0, 'Non-grid remaining must be >= 0');
  assert.equal(gridRes.totalSpend, 1000, 'Must fund exactly 1 item of 1000 within 1500 budget');

  // 2. Invalid manual split regression (sum = 200%)
  const manualRes = solveMultiProblemScenario({
    ...base,
    baseScenario: {...demoScenario, budget: 10000},
    allocationMode: 'manual',
    manualSplitPct: {A: 0, B: 100, C: 100, D: 0},
    items: {
      B: base.items.B.map(i => ({...i, cost: 9000})),
      C: base.items.C.map(i => ({...i, cost: 9000})),
      D: []
    }
  });
  assert.ok(manualRes.totalSpend <= 10000, 'Manual spend must be <= 10000');
  assert.ok(manualRes.remainingBudget >= 0, 'Manual remaining must be >= 0');

  // 3. Free action (cost 0) with 0 budget
  const freeRes = solveModuleKnapsack([{...base.items.B[0], cost: 0}], 0, 7, 1);
  assert.equal(freeRes.totalBenefit, 700, 'Free action at 0 budget must provide 700 benefit (100 people * 7 days * 100%)');
  assert.equal(freeRes.totalSpend, 0, 'Free action spend must be 0');

  // 4. All 5 problem types active at 45000 budget
  const benchmark = {
    ...base,
    baseScenario: {...demoScenario, budget: 45000},
    activeProblemTypes: {pump: true, shortage: true, quality: true, sanitation: true, other: true},
    items: getDefaultModuleItems(demoScenario)
  };
  const allRes = solveMultiProblemScenario(benchmark);
  assert.ok(allRes.totalSpend <= 45000, 'Total spend must be <= 45000');
  assert.ok(allRes.remainingBudget >= 0, 'Remaining budget must be >= 0');

  console.log('PASS: All Submission Review regression tests passed successfully!');
});
