'use client';

import {useState, useEffect, useMemo, useRef} from 'react';
import Link from 'next/link';
import UiText from '@/components/UiText';
import WaterMeter from '@/components/WaterMeter';
import {Eyebrow} from '@/components/Widgets';
import {usePreferences, t} from '@/lib/preferences';
import {useDemo} from '@/lib/store';
import {demoScenario} from '@/lib/demo';
import type {Plan, Scenario, Community} from '@/lib/types';
import {evaluate, optimize, repairOnly, cheapestFirstRepair, deliveryOnly, noAction} from '@/lib/optimizer';
import {robustAnalysis, parseCommunitiesCSV, communityColumns} from '@/lib/robust';
import {validateScenario} from '@/lib/scenarioValidation';
import {isCostProposal} from '@/lib/costBridge';
import {dispatch, durationSweep, communityUnmet} from '@/lib/research';
import PlannerModules, {WholeBudgetPlanCard} from '@/components/PlannerModules';
import {
  type ProblemType,
  type ModuleId,
  type ModuleItem,
  type MultiProblemScenario,
  type WholeBudgetPlan,
  getDefaultModuleItems,
  solveMultiProblemScenario
} from '@/lib/responsePlan';

import {
  ChartNoAxesCombined,
  Play,
  Wallet,
  CalendarDays,
  ArrowRight,
  Download,
  TrendingDown,
  Info,
  SlidersHorizontal,
  Droplets,
  CheckCircle2,
  Printer,
  Copy,
  Layers,
  FileSpreadsheet
} from 'lucide-react';

/**
 * Enhanced Graph with explicit X/Y axis labels, ticks, and legend (Item B7)
 */
function Graph({joint, baseline}: {joint: Plan; baseline: Plan}) {
  const {lang} = usePreferences();
  const tr = (en: string, bn: string) => t(lang, en, bn);

  const max = Math.max(1, ...joint.dailyUnmetLiters, ...baseline.dailyUnmetLiters);
  const w = 720;
  const h = 250;
  const pLeft = 54;
  const pRight = 24;
  const pTop = 30;
  const pBottom = 44;
  const plotW = w - pLeft - pRight;
  const plotH = h - pTop - pBottom;
  const numDays = joint.dailyUnmetLiters.length;

  const points = (arr: number[]) =>
    arr.map((v, i) => `${pLeft + (i * plotW) / Math.max(1, arr.length - 1)},${pTop + plotH - (v / max) * plotH}`).join(' ');

  return (
    <div className="graph-wrap">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Line chart comparing unmet daily water demand over time">
        {/* Y Axis line */}
        <line x1={pLeft} y1={pTop} x2={pLeft} y2={pTop + plotH} stroke="var(--line)" strokeWidth="1.5" />
        {/* X Axis line */}
        <line x1={pLeft} y1={pTop + plotH} x2={w - pRight} y2={pTop + plotH} stroke="var(--line)" strokeWidth="1.5" />

        {/* Y-axis label */}
        <text
          x={14}
          y={pTop - 12}
          fontSize="11"
          fontWeight="600"
          fill="var(--muted)"
        >
          {tr('Liters unmet / day', 'দৈনিক অপূর্ণ পানি (লিটার)')}
        </text>

        {/* Y-axis gridlines & ticks */}
        {[0, 0.25, 0.5, 0.75, 1].map(frac => {
          const y = pTop + frac * plotH;
          const val = Math.round((max * (1 - frac)) / 1000);
          return (
            <g key={frac}>
              <line x1={pLeft} y1={y} x2={w - pRight} y2={y} stroke="var(--line-soft)" strokeDasharray="4 6" />
              <text x={pLeft - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
                {val}k
              </text>
            </g>
          );
        })}

        {/* X-axis tick marks & day numbers */}
        {joint.dailyUnmetLiters.map((_, i) => {
          const x = pLeft + (i * plotW) / Math.max(1, numDays - 1);
          return (
            <g key={i}>
              <line x1={x} y1={pTop + plotH} x2={x} y2={pTop + plotH + 5} stroke="var(--line)" />
              <text x={x} y={pTop + plotH + 18} textAnchor="middle" fontSize="11" fill="var(--muted)">
                {i + 1}
              </text>
            </g>
          );
        })}

        {/* X-axis label */}
        <text
          x={pLeft + plotW / 2}
          y={h - 6}
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          fill="var(--muted)"
        >
          {tr(`Day 1 to ${numDays}`, `দিন ১ থেকে ${numDays}`)}
        </text>

        {/* Baseline curve */}
        <polyline
          fill="none"
          stroke="var(--tide-5)"
          strokeDasharray="8 6"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points(baseline.dailyUnmetLiters)}
        />

        {/* Joint plan curve */}
        <polyline
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points(joint.dailyUnmetLiters)}
        />

        {/* Joint plan point markers */}
        {joint.dailyUnmetLiters.map((v, i) => (
          <circle
            key={i}
            cx={pLeft + (i * plotW) / Math.max(1, numDays - 1)}
            cy={pTop + plotH - (v / max) * plotH}
            r="4"
            fill="var(--accent)"
          />
        ))}
      </svg>

      {/* Legend below graph */}
      <div className="chart-legend" style={{marginTop: '10px', display: 'flex', gap: '20px', flexWrap: 'wrap'}}>
        <span>
          <i style={{background: 'var(--accent)', display: 'inline-block', width: '12px', height: '4px', marginRight: '6px'}} />
          <UiText en={'Joint planning curve'} />
        </span>
        <span>
          <i style={{background: 'var(--tide-5)', display: 'inline-block', width: '12px', height: '4px', marginRight: '6px'}} />
          <UiText en={'Repair-only baseline curve'} />
        </span>
        <span style={{color: 'var(--muted)', fontSize: '11px', marginLeft: 'auto'}}>
          {tr('Lower line indicates fewer unmet liters', 'নিচের রেখা কম ঘাটতি নির্দেশ করে')}
        </span>
      </div>
    </div>
  );
}

/**
 * Extended Dispatch Worksheet (Repair + Tanker + Modules B/C/D actions)
 */
function ExtendedDispatchWorksheet({
  scenario,
  plan,
  wholePlan,
  onView
}: {
  scenario: Scenario;
  plan: Plan;
  wholePlan: WholeBudgetPlan;
  onView: () => void;
}) {
  const {lang} = usePreferences();
  const tr = (en: string, bn: string) => t(lang, en, bn);
  const [capacity, setCapacity] = useState(5000);
  const [showAll, setShowAll] = useState(false);
  const [copied, setCopied] = useState(false);

  const waterRows = dispatch(scenario, plan);
  const activeWaterRows = waterRows.filter(r => r.repairCrew || r.deliveryLiters > 0);

  // Gather all funded actions from B, C, D
  const extraFundedActions = useMemo(() => {
    const actions: {day: number; community: string; module: string; action: string; cost: number; people: number}[] = [];
    (['B', 'C', 'D'] as const).forEach(modId => {
      const modRes = wholePlan.moduleResults[modId];
      if (modRes.active && modRes.fundedItems) {
        modRes.fundedItems.forEach(it => {
          actions.push({
            day: it.startDay,
            community: it.communityName,
            module: modId === 'B' ? 'Quality (B)' : modId === 'C' ? 'Sanitation (C)' : 'Other (D)',
            action: it.actionLabel,
            cost: it.cost,
            people: it.peopleAffected
          });
        });
      }
    });
    return actions.sort((a, b) => a.day - b.day);
  }, [wholePlan]);

  // Construct Bangla dispatch summary text
  const banglaText = useMemo(() => {
    const lines: string[] = [];
    lines.push('=== পানি ফ্লো সমন্বিত কাজ বণ্টনের তালিকা ===');
    lines.push(`বাজেট: ৳${scenario.budget.toLocaleString()} · সময়কাল: ${scenario.days} দিন`);
    lines.push('\n[পানি সরবরাহ (মেরামত ও ট্রিপ)]:');
    if (activeWaterRows.length) {
      activeWaterRows.forEach(r => {
        lines.push(
          `দিন ${r.day} · ${r.community}: ${r.repairCrew ? 'মেরামত দল কাজ করবে; ' : ''}${
            r.deliveryLiters ? `${r.deliveryLiters.toLocaleString('bn-BD')} লিটার পানি, ${Math.ceil(r.deliveryLiters / Math.max(1, capacity))} ট্রিপ` : ''
          }`
        );
      });
    } else {
      lines.push('পানি সরবরাহে কোনো নতুন কাজ নির্ধারিত হয়নি।');
    }

    if (extraFundedActions.length) {
      lines.push('\n[অন্যান্য খাতের অনুমোদিত পদক্ষেপ]:');
      extraFundedActions.forEach(a => {
        lines.push(`দিন ${a.day} · ${a.community} [${a.module}]: ${a.action} (ব্যয় ৳${a.cost.toLocaleString()}, সুবিধাভোগী ${a.people})`);
      });
    }
    return lines.join('\n');
  }, [activeWaterRows, extraFundedActions, scenario, capacity]);

  return (
    <details className="surface dispatch-section" onToggle={e => { if (e.currentTarget.open) onView(); }}>
      <summary style={{cursor: 'pointer', fontWeight: 600, fontSize: '15px'}}>
        {tr('Open extended dispatch worksheet', 'সমন্বিত কাজ বণ্টনের খসড়া খুলুন')}
      </summary>

      <div className="panel-head" style={{marginTop: '16px'}}>
        <div>
          <h2>{tr('Multi-Sector Daily Dispatch Sheet', 'বহুমুখী খাতভিত্তিক দৈনিক কাজ বণ্টনের খসড়া')}</h2>
          <p>{tr('Combines repair crews, water tanker routing, and funded hygiene/quality field actions.', 'মেরামত দল, পানির ট্যাংকার ও অনুমোদিত স্যানিটেশন/গুণগত ফিল্ড কাজের সমন্বিত সূচি।')}</p>
        </div>
        <div style={{display: 'flex', gap: '8px'}}>
          <button type="button" className="btn btn-outline" onClick={() => window.print()}>
            <Printer size={15} />
            <span>{tr('Print worksheet', 'প্রিন্ট করুন')}</span>
          </button>
        </div>
      </div>

      <div className="button-row" style={{marginBottom: 20}}>
        <label className="field">
          {tr('Tanker capacity (L / trip)', 'ট্যাংকারের ধারণক্ষমতা (লিটার / যাত্রা)')}
          <input type="number" min={1} value={capacity} onChange={e => setCapacity(Math.max(1, +e.target.value || 1))} />
        </label>
        <label style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
          <input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} />
          <span>{tr('Show all water communities and days', 'সব ওয়াটার কমিউনিটি ও দিন দেখুন')}</span>
        </label>
      </div>

      {/* Water Supply Dispatch Table */}
      <h3 style={{fontSize: '14px', marginBottom: '8px'}}>{tr('1. Water supply operations (repair & delivery)', '১. পানি সরবরাহ কার্যক্রম (মেরামত ও সরবরাহ)')}</h3>
      <div className="table-scroll" style={{marginBottom: '20px'}}>
        <table className="action-table">
          <thead>
            <tr>
              {[
                ['Day', 'দিন'],
                ['Community', 'কমিউনিটি'],
                ['Allocation', 'বরাদ্দ'],
                ['Water (L)', 'পানি (লিটার)'],
                ['Trips', 'যাত্রা']
              ].map(([en, bn]) => (
                <th scope="col" key={en}>
                  {tr(en, bn)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(showAll ? waterRows : activeWaterRows).map((r, i) => (
              <tr key={i}>
                <td>{r.day}</td>
                <td>{r.community}</td>
                <td>
                  <span className="soft-pill">
                    {r.repairCrew && r.deliveryLiters ? tr('Both', 'উভয়') : r.repairCrew ? tr('Repair', 'মেরামত') : r.deliveryLiters ? tr('Deliver', 'সরবরাহ') : tr('None', 'নেই')}
                  </span>
                </td>
                <td>{r.deliveryLiters.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US')}</td>
                <td>{Math.ceil(r.deliveryLiters / Math.max(1, capacity))}</td>
              </tr>
            ))}
            {!activeWaterRows.length && !showAll && (
              <tr>
                <td colSpan={5}>{tr('No active allocations fit the current budget.', 'বর্তমান বাজেটে কোনো সক্রিয় বরাদ্দ সম্ভব হয়নি।')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modules B, C, D Dispatch Table */}
      {extraFundedActions.length > 0 && (
        <>
          <h3 style={{fontSize: '14px', marginBottom: '8px'}}>{tr('2. Quality, sanitation & community actions', '২. পানির মান, স্যানিটেশন ও কমিউনিটি পদক্ষেপ')}</h3>
          <div className="table-scroll" style={{marginBottom: '20px'}}>
            <table className="action-table">
              <thead>
                <tr>
                  <th scope="col">{tr('Starts', 'শুরু')}</th>
                  <th scope="col">{tr('Sector', 'খাত')}</th>
                  <th scope="col">{tr('Community', 'কমিউনিটি')}</th>
                  <th scope="col">{tr('Action details', 'পদক্ষেপের বিবরণ')}</th>
                  <th scope="col">{tr('Cost', 'খরচ')}</th>
                  <th scope="col">{tr('People', 'সুবিধাভোগী')}</th>
                </tr>
              </thead>
              <tbody>
                {extraFundedActions.map((a, i) => (
                  <tr key={i}>
                    <td>Day {a.day}</td>
                    <td><span className="soft-pill">{a.module}</span></td>
                    <td>{a.community}</td>
                    <td>{a.action}</td>
                    <td>৳{a.cost.toLocaleString()}</td>
                    <td>{a.people.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div style={{display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center'}}>
        <button
          type="button"
          className="small-btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(banglaText);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
        >
          <Copy size={13} />
          <span>{copied ? tr('Copied ✓', 'কপি হয়েছে ✓') : tr('Copy Bangla dispatch summary', 'বাংলা কাজের সারাংশ কপি করুন')}</span>
        </button>
      </div>

      <p className="field-hint" style={{marginTop: '16px'}}>
        {tr(
          'This worksheet does not check vehicles, routes, crew availability or water safety. Human verification required before operational deployment.',
          'এই খসড়া যানবাহন, পথ, কর্মীদের প্রাপ্যতা বা পানির নিরাপত্তা যাচাই করে না। বাস্তবায়নের আগে মানবীয় যাচাই আবশ্যক।'
        )}
      </p>
    </details>
  );
}

function Dashboard() {
  const {lang} = usePreferences();
  const tr = (en: string, bn: string) => t(lang, en, bn);
  const {reports} = useDemo();

  const [dispatchViewed, setDispatchViewed] = useState(false);
  const [costMessage, setCostMessage] = useState('');
  const [costWard, setCostWard] = useState('a');

  // Baseline Scenario Inputs
  const [budget, setBudget] = useState(45000);
  const [days, setDays] = useState(7);
  const [demand, setDemand] = useState(15);
  const [communities, setCommunities] = useState<Community[]>(demoScenario.communities);
  const [robust, setRobust] = useState(false);
  const [repairRange, setRepairRange] = useState(30);
  const [costRange, setCostRange] = useState(20);
  const [deliveryRange, setDeliveryRange] = useState(20);

  // A3 Multi-Problem Planning State
  const [activeProblemTypes, setActiveProblemTypes] = useState<Record<ProblemType, boolean>>({
    pump: true,
    shortage: true,
    quality: false,
    sanitation: false,
    other: false
  });

  const [weights, setWeights] = useState<Record<ModuleId, number>>({
    A: 1.0,
    B: 1.0,
    C: 1.0,
    D: 1.0
  });

  const [allocationMode, setAllocationMode] = useState<'auto' | 'manual'>('auto');
  const [manualSplitPct, setManualSplitPct] = useState<Record<ModuleId, number>>({
    A: 40,
    B: 20,
    C: 20,
    D: 20
  });

  const [moduleItems, setModuleItems] = useState<{B: ModuleItem[]; C: ModuleItem[]; D: ModuleItem[]}>(() =>
    getDefaultModuleItems(demoScenario)
  );

  // Solution and Status
  const [result, setResult] = useState<{joint: Plan; baseline: Plan; scenario: Scenario} | null>(null);
  const [wholePlan, setWholePlan] = useState<WholeBudgetPlan | null>(null);
  const [robustResult, setRobustResult] = useState<ReturnType<typeof robustAnalysis> | null>(null);
  const [error, setError] = useState('');
  const [planStatus, setPlanStatus] = useState<'idle' | 'loading' | 'ready'>('idle');
  const [isUpdating, setIsUpdating] = useState(false);

  const hasFirstGenerated = useRef(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scenario = useMemo(
    () => ({
      ...demoScenario,
      budget,
      days,
      litersPerPersonPerDay: demand,
      communities
    }),
    [budget, days, demand, communities]
  );

  const multiScenario = useMemo<MultiProblemScenario>(
    () => ({
      baseScenario: scenario,
      activeProblemTypes,
      weights,
      allocationMode,
      manualSplitPct,
      items: moduleItems
    }),
    [scenario, activeProblemTypes, weights, allocationMode, manualSplitPct, moduleItems]
  );

  // Core execution function
  const computePlan = (sc: Scenario, mSc: MultiProblemScenario, runRobust = false) => {
    validateScenario(sc);
    const joint = optimize(sc);
    const baseline = repairOnly(sc);
    const multi = solveMultiProblemScenario(mSc, 1000);
    const uncertainty = runRobust
      ? robustAnalysis(sc, {
          repairDaysPct: repairRange,
          repairCostPct: costRange,
          deliveryCostPct: deliveryRange,
          seed: 2026,
          samples: 200
        })
      : null;

    return {joint, baseline, multi, uncertainty};
  };

  // Explicit user click run
  function run() {
    if (debounceTimer.current !== null) {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    }
    setError('');

    try {
      validateScenario(scenario);
    } catch (e) {
      setPlanStatus('idle');
      setError(e instanceof Error ? e.message : 'Check the planning inputs');
      return;
    }

    setPlanStatus('loading');
    setTimeout(() => {
      try {
        const {joint, baseline, multi, uncertainty} = computePlan(scenario, multiScenario, robust);
        setResult({joint, baseline, scenario});
        setWholePlan(multi);
        setRobustResult(uncertainty);
        setPlanStatus('ready');
        hasFirstGenerated.current = true;
        setIsUpdating(false);
      } catch (e) {
        setPlanStatus('idle');
        setError(e instanceof Error ? e.message : 'Unable to run scenario');
      }
    }, 300);
  }

  // B7: Live update with 300ms debounce AFTER first generation
  const inputsSignature = JSON.stringify([
    scenario,
    activeProblemTypes,
    weights,
    allocationMode,
    manualSplitPct,
    moduleItems,
    robust,
    repairRange,
    costRange,
    deliveryRange
  ]);

  useEffect(() => {
    if (!hasFirstGenerated.current) {
      // Before first generation, keep results idle without blanking
      return;
    }

    if (debounceTimer.current !== null) {
      clearTimeout(debounceTimer.current);
    }

    setIsUpdating(true);

    debounceTimer.current = setTimeout(() => {
      debounceTimer.current = null;
      try {
        const {joint, baseline, multi, uncertainty} = computePlan(scenario, multiScenario, robust);
        setResult({joint, baseline, scenario});
        setWholePlan(multi);
        setRobustResult(uncertainty);
        setIsUpdating(false);
        setError('');
      } catch (e) {
        setIsUpdating(false);
        // Retain previous result if invalid input is temporarily typed
      }
    }, 300);

    return () => {
      if (debounceTimer.current !== null) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [inputsSignature]);

  // "Start from verified reports" action
  const handleImportVerifiedReports = () => {
    const verifiedReports = reports.filter(r => r.status === 'verified' || r.status === 'assigned');
    if (!verifiedReports.length) {
      alert(tr('No verified or assigned reports found in system.', 'কোনো যাচাইকৃত বা নিযুক্ত রিপোর্ট পাওয়া যায়নি।'));
      return;
    }

    const confirmMsg = tr(
      'Pre-fill wards and problem quantities from verified community reports? Unsaved custom community values will be replaced.',
      'যাচাইকৃত রিপোর্ট থেকে ওয়ার্ড ও সমস্যার পরিমাণ প্রি-ফিল করবেন? কাস্টম ওয়ার্ডের তথ্য প্রতিস্থাপিত হবে।'
    );
    if (!window.confirm(confirmMsg)) return;

    // Group by area
    const byArea = new Map<string, {people: number; pump: number; shortage: number; quality: number; sanitation: number; other: number}>();

    verifiedReports.forEach(r => {
      const area = r.area || 'Unknown area';
      const cur = byArea.get(area) || {people: 0, pump: 0, shortage: 0, quality: 0, sanitation: 0, other: 0};
      const p = r.peopleAffected || 100;
      cur.people += p;
      if (r.kind === 'broken_pump') cur.pump += p;
      else if (r.kind === 'shortage') cur.shortage += p;
      else if (r.kind === 'suspected_contamination') cur.quality += p;
      else if (r.kind === 'sanitation_hygiene') cur.sanitation += p;
      else cur.other += p;
      byArea.set(area, cur);
    });

    const topAreas = [...byArea.entries()].sort((a, b) => b[1].people - a[1].people).slice(0, 6);

    const newCommunities: Community[] = topAreas.map(([areaName, counts], i) => ({
      id: `rep-${i + 1}`,
      name: areaName,
      people: counts.people,
      dailySupplyLiters: Math.round(counts.people * 5),
      storageLiters: Math.round(counts.people * 8),
      repairCost: 12000 + (i % 3) * 4000,
      repairDays: 3 + (i % 3),
      restoredLitersPerDay: Math.round(counts.people * 10),
      deliveryCostPerDay: 3000 + (i % 2) * 1500,
      deliveryLitersPerDay: Math.round(counts.people * 8)
    }));

    setCommunities(newCommunities);
    // Populate module items with module-specific reported counts, preserving 0 when not reported
    const importedItems: {B: ModuleItem[]; C: ModuleItem[]; D: ModuleItem[]} = {
      B: topAreas.map(([areaName, counts], i) => ({
        id: `mod-b-${i + 1}`,
        communityId: `rep-${i + 1}`,
        communityName: areaName,
        module: 'B',
        actionLabel: 'Water purification & testing',
        actionLabelBn: 'পানি বিশুদ্ধকরণ ও পরীক্ষা',
        cost: 8500 + (i % 2) * 1500,
        peopleAffected: counts.quality,
        effectivenessPct: 80,
        startDay: 2
      })),
      C: topAreas.map(([areaName, counts], i) => ({
        id: `mod-c-${i + 1}`,
        communityId: `rep-${i + 1}`,
        communityName: areaName,
        module: 'C',
        actionLabel: 'Emergency latrine & hygiene support',
        actionLabelBn: 'জরুরি ল্যাট্রিন ও স্বাস্থ্যবিধি সহায়তা',
        cost: 11000 + (i % 2) * 2000,
        peopleAffected: counts.sanitation,
        effectivenessPct: 80,
        startDay: 2
      })),
      D: topAreas.map(([areaName, counts], i) => ({
        id: `mod-d-${i + 1}`,
        communityId: `rep-${i + 1}`,
        communityName: areaName,
        module: 'D',
        actionLabel: 'Culvert & route logistics assistance',
        actionLabelBn: 'কালভার্ট ও পারাপার লজিস্টিক সহায়তা',
        cost: 6500 + (i % 2) * 1500,
        peopleAffected: counts.other,
        effectivenessPct: 80,
        startDay: 2
      }))
    };
    setModuleItems(importedItems);
    alert(
      tr(
        `Imported ${newCommunities.length} top areas from verified reports. Repair and delivery parameters kept at standard assumptions.`,
        `যাচাইকৃত রিপোর্ট থেকে শীর্ষ ${newCommunities.length}টি এলাকা যুক্ত করা হয়েছে।`
      )
    );
  };

  const handleResetDefaults = () => {
    setBudget(45000);
    setDays(7);
    setDemand(15);
    setCommunities(demoScenario.communities);
    setActiveProblemTypes({
      pump: true,
      shortage: true,
      quality: false,
      sanitation: false,
      other: false
    });
    setWeights({A: 1.0, B: 1.0, C: 1.0, D: 1.0});
    setAllocationMode('auto');
    setManualSplitPct({A: 40, B: 20, C: 20, D: 20});
    setModuleItems(getDefaultModuleItems(demoScenario));
  };

  function download() {
    if (!result) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            ...result,
            wholePlan,
            notice: 'Synthetic assumptions; exact within modelled option space, not an operational recommendation'
          },
          null,
          2
        )
      ],
      {type: 'application/json'}
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pani-flow-plan.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  const validInputs = (() => {
    try {
      validateScenario(scenario);
      return true;
    } catch {
      return false;
    }
  })();

  return (
    <>
      <div className="page-header">
        <div>
          <Eyebrow><UiText en={'RESEARCH & DECISION SUPPORT'} /></Eyebrow>
          <h1 className="page-title"><UiText en={'Recovery planner'} /></h1>
          <p className="page-subtitle">
            <UiText
              en={
                'Test how limited budgets can be allocated across water infrastructure repair, emergency delivery, water quality, and sanitation needs.'
              }
            />
          </p>
        </div>
        <span className="soft-pill">
          <SlidersHorizontal size={15} />
          <UiText en={' Adjustable multi-sector scenario'} />
        </span>
      </div>

      <div className="notice">
        <Info size={18} />
        <span>
          <b><UiText en={'Scientific honesty:'} /></b>{' '}
          <UiText
            en={
              ' The model uses assumed costs, capacity and demand parameters. The solver is exact within the modelled option space, not a real-world operational optimum. Results are illustrative only.'
            }
          />
        </span>
      </div>

      <ol className="step-indicator" aria-label={tr('Planning progress', 'পরিকল্পনার অগ্রগতি')}>
        {[
          ['Scenario', 'পরিস্থিতি', validInputs],
          ['Options', 'বিকল্প', planStatus !== 'idle'],
          ['Compare', 'তুলনা', !!result],
          ['Dispatch', 'কাজ বণ্টন', dispatchViewed]
        ].map(([en, bn, done], i) => (
          <li key={String(en)} className={done ? 'complete' : ''} aria-current={!done ? 'step' : undefined}>
            <b>{done ? '✓' : i + 1}</b>
            {tr(String(en), String(bn))}
          </li>
        ))}
      </ol>

      {/* Scope notice updated for multi-module coverage */}
      <div className="notice planner-scope">
        <Info size={18} />
        <span>
          {tr(
            'Planning covers water-point repair, emergency delivery, water quality testing, latrine rehabilitation, and hygiene assistance using exact mathematical optimization under stated assumptions.',
            'পরিকল্পনায় পানির উৎস মেরামত, জরুরি সরবরাহ, পানির মান পরীক্ষা, ল্যাট্রিন সংস্কার ও স্বাস্থ্যবিধি সহায়তা অন্তর্ভুক্ত।'
          )}{' '}
          <Link href="/operations">{tr('Response desk', 'সাড়া দেওয়ার ডেস্ক')}</Link> · <Link href="/market-prices">{tr('Price guide', 'দামের গাইড')}</Link>
        </span>
      </div>

      <div className="planner-layout">
        {/* Left Column: Controls & Assumptions */}
        <section className="surface planner-controls">
          <div className="panel-head">
            <div>
              <h2><UiText en={'Scenario settings'} /></h2>
              <p><UiText en={'Adjust the parameters and generate the plan.'} /></p>
            </div>
            <span className="setting-icon"><SlidersHorizontal /></span>
          </div>

          <div className="slider-field">
            <div>
              <label htmlFor="budget"><Wallet size={16} /><UiText en={' Available budget'} /></label>
              <strong><UiText en={'৳'} />{budget.toLocaleString('en-US')}</strong>
            </div>
            <input id="budget" type="range" min="0" max="120000" step="1000" value={budget} onChange={e => setBudget(+e.target.value)} />
            <div className="range-labels"><span><UiText en={'৳0'} /></span><span><UiText en={'৳120,000'} /></span></div>
          </div>

          <div className="slider-field">
            <div>
              <label htmlFor="days"><CalendarDays size={16} /><UiText en={' Planning horizon'} /></label>
              <strong>{days}<UiText en={' days'} /></strong>
            </div>
            <input id="days" type="range" min="2" max="14" step="1" value={days} onChange={e => setDays(+e.target.value)} />
            <div className="range-labels"><span><UiText en={'2 days'} /></span><span><UiText en={'14 days'} /></span></div>
          </div>

          <div className="slider-field">
            <div>
              <label htmlFor="demand"><Droplets size={16} /><UiText en={' Daily water assumption'} /></label>
              <strong>{demand}<UiText en={' L / person'} /></strong>
            </div>
            <input id="demand" type="range" min="10" max="25" step="1" value={demand} onChange={e => setDemand(+e.target.value)} />
            <div className="range-labels"><span><UiText en={'10 L'} /></span><span><UiText en={'25 L'} /></span></div>
          </div>

          {/* Communities List */}
          <div className="planner-assumptions">
            <h4><UiText en={'Editable communities (1–6)'} /></h4>
            <p style={{fontSize: 12}}>
              <UiText en={'Edit inputs or import a simple CSV with the required column headers. Data remains in this browser session.'} />
            </p>
            {communities.map((c, i) => (
              <details key={c.id} style={{padding: '8px 0'}}>
                <summary>
                  {c.name}<UiText en={' · '} />{Number.isFinite(c.people) ? c.people : '—'}<UiText en={' people'} />
                </summary>
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(125px,1fr))', gap: 8, marginTop: 10}}>
                  {communityColumns
                    .filter(k => k !== 'id')
                    .map(k => (
                      <label key={k} style={{fontSize: 11}}>
                        {k}
                        <input
                          style={{width: '100%', padding: 6}}
                          type={k === 'name' ? 'text' : 'number'}
                          min={k === 'repairDays' ? 1 : 0}
                          step={1}
                          value={typeof c[k] === 'number' && !Number.isFinite(c[k]) ? '' : c[k]}
                          onChange={e => {
                            const next = [...communities];
                            next[i] = {
                              ...c,
                              [k]: k === 'name' ? e.target.value : e.target.value.trim() === '' ? NaN : Number(e.target.value)
                            };
                            setCommunities(next);
                          }}
                        />
                      </label>
                    ))}
                </div>
                <button
                  type="button"
                  className="small-btn"
                  disabled={communities.length === 1}
                  onClick={() => setCommunities(communities.filter((_, j) => i !== j))}
                >
                  <UiText en={'Remove community'} />
                </button>
              </details>
            ))}

            <div style={{display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10}}>
              <button
                type="button"
                className="small-btn"
                disabled={communities.length >= 6}
                onClick={() =>
                  setCommunities([
                    ...communities,
                    {...demoScenario.communities[0], id: 'custom-' + Date.now(), name: 'New ward', people: 200}
                  ])
                }
              >
                <UiText en={'+ Add community'} />
              </button>
              <button type="button" className="small-btn" onClick={() => setCommunities(demoScenario.communities)}>
                <UiText en={'Reset wards'} />
              </button>
            </div>
          </div>

          {/* Feature A3: Multi-Problem Module Controls */}
          <PlannerModules
            scenario={scenario}
            wholePlan={
              wholePlan || {
                totalBudget: budget,
                totalSpend: 0,
                remainingBudget: budget,
                totalBenefit: 0,
                isOnlyModuleA: true,
                waterSupplyOnlyBenefit: 0,
                waterSupplyOnlySpend: 0,
                moduleResults: {
                  A: {moduleId: 'A', name: 'Water supply', nameBn: 'পানি সরবরাহ', active: true, allocatedBudget: budget, actualSpend: 0, benefit: 0},
                  B: {moduleId: 'B', name: 'Quality', nameBn: 'পানির মান', active: false, allocatedBudget: 0, actualSpend: 0, benefit: 0},
                  C: {moduleId: 'C', name: 'Sanitation', nameBn: 'স্যানিটেশন', active: false, allocatedBudget: 0, actualSpend: 0, benefit: 0},
                  D: {moduleId: 'D', name: 'Other', nameBn: 'অন্যান্য', active: false, allocatedBudget: 0, actualSpend: 0, benefit: 0}
                }
              }
            }
            activeProblemTypes={activeProblemTypes}
            setActiveProblemTypes={setActiveProblemTypes}
            weights={weights}
            setWeights={setWeights}
            allocationMode={allocationMode}
            setAllocationMode={setAllocationMode}
            manualSplitPct={manualSplitPct}
            setManualSplitPct={setManualSplitPct}
            items={moduleItems}
            setItems={setModuleItems}
            onImportReports={handleImportVerifiedReports}
            onResetDefaults={handleResetDefaults}
          />

          {/* Uncertainty Analysis */}
          <div className="planner-assumptions" style={{borderTop: '1px solid var(--line)', paddingTop: '16px'}}>
            <h4><UiText en={'Uncertainty analysis / অনিশ্চয়তা বিশ্লেষণ'} /></h4>
            <label>
              <input type="checkbox" checked={robust} onChange={e => setRobust(e.target.checked)} />
              <UiText en={' Compare 200 seeded scenarios (seed 2026)'} />
            </label>
            {robust && (
              <div style={{display: 'grid', gap: 8, marginTop: 10}}>
                {([
                  ['Repair days ±%', repairRange, setRepairRange],
                  ['Repair cost ±%', costRange, setCostRange],
                  ['Delivery cost ±%', deliveryRange, setDeliveryRange]
                ] as const).map(([label, val, set]) => (
                  <label key={label}>
                    {label}<UiText en={': '} />{val}<UiText en={'%'} />
                    <input type="range" min="0" max="60" step="5" value={val} onChange={e => set(+e.target.value)} />
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary run-btn"
            onClick={run}
            disabled={planStatus === 'loading'}
            aria-busy={planStatus === 'loading'}
            style={planStatus === 'ready' ? {background: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--text-on-accent)'} : undefined}
          >
            {planStatus === 'loading' ? (
              <span className="plan-wave" aria-hidden="true"><i /><i /><i /></span>
            ) : planStatus === 'ready' ? (
              <CheckCircle2 size={18} />
            ) : (
              <Play size={17} fill="currentColor" />
            )}
            <UiText en={planStatus === 'loading' ? 'Generating plan…' : planStatus === 'ready' ? 'Plan ready ✓ · Generate again' : 'Generate recovery plan'} />
            {planStatus === 'idle' && <ArrowRight size={17} />}
          </button>

          <p role="status" aria-live="polite" className="plan-status-text">
            <UiText
              en={
                planStatus === 'loading'
                  ? 'Preparing your recovery plan…'
                  : isUpdating
                  ? '⟳ Recomputing plan live with updated parameters…'
                  : planStatus === 'ready'
                  ? '✓ Plan generated. Parameter changes update live below.'
                  : 'Change inputs and generate a new plan.'
              }
            />
          </p>
          {error && <p role="alert" className="form-error"><UiText en={error} /></p>}
        </section>

        {/* Right Column: Simulation Outputs */}
        <section
          className="planner-results"
          style={{
            opacity: isUpdating ? 0.7 : 1,
            transition: 'opacity 0.25s ease'
          }}
        >
          {/* Module A Water Supply Plan Card */}
          <div className={'surface planner-intro ' + (result ? 'has-results' : '')}>
            <div className="result-heading">
              <div>
                <Eyebrow><UiText en={'PLANNER OUTPUT'} /></Eyebrow>
                <h2><UiText en={result ? 'Water supply scenario' : 'Ready to plan'} /></h2>
              </div>
              {result && (
                <button type="button" className="small-btn" onClick={download}>
                  <Download size={15} />
                  <UiText en={' Export JSON'} />
                </button>
              )}
            </div>

            {result ? (
              <>
                <p className="planner-result-headline">
                  {tr('Joint planning leaves ', 'যৌথ পরিকল্পনায় ')}
                  <strong>
                    {Math.round(result.baseline.unmetPersonDays - result.joint.unmetPersonDays).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US')}
                  </strong>
                  {tr(' fewer unmet person-days than repair alone.', ' কম অপূর্ণ ব্যক্তি-দিন থাকে শুধু মেরামতের তুলনায়।')}
                </p>

                <WaterMeter
                  demand={result.scenario.communities.reduce((sum, c) => sum + c.people, 0) * result.scenario.days}
                  plans={[
                    {label: 'Joint', bn: 'যৌথ', unmet: result.joint.unmetPersonDays},
                    {label: 'Repair only', bn: 'শুধু মেরামত', unmet: result.baseline.unmetPersonDays},
                    {label: 'Delivery only', bn: 'শুধু সরবরাহ', unmet: deliveryOnly(result.scenario).unmetPersonDays},
                    {label: 'No action', bn: 'কোনো পদক্ষেপ নয়', unmet: noAction(result.scenario).unmetPersonDays}
                  ]}
                />

                <p className="field-hint">
                  {tr('Cheapest-first repair baseline', 'কম খরচ আগে মেরামতের ভিত্তি-পদ্ধতি')}:{' '}
                  {Math.round(cheapestFirstRepair(result.scenario).unmetPersonDays).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US')} ·{' '}
                  {tr('unmet person-days', 'অপূর্ণ ব্যক্তি-দিন')}
                </p>

                <div className="result-spend">
                  <span>
                    <UiText en={'Proposed spending '} />
                    <b><UiText en={'৳'} />{result.joint.cost.toLocaleString('en-US')}</b>
                  </span>
                  <span>
                    <UiText en={'Remaining '} />
                    <b><UiText en={'৳'} />{(budget - result.joint.cost).toLocaleString('en-US')}</b>
                  </span>
                </div>
                <div className="spend-track">
                  <span style={{width: `${budget > 0 ? (result.joint.cost / budget) * 100 : 0}%`}} />
                </div>
              </>
            ) : (
              <div className="placeholder-result">
                <span><ChartNoAxesCombined size={50} /></span>
                <h3><UiText en={'Your plan will appear here'} /></h3>
                <p><UiText en={'Choose a budget, planning period and daily water assumption. Run the planner to compare strategies.'} /></p>
              </div>
            )}
          </div>

          {/* Water shortage over time Graph with labelled axes */}
          {result && (
            <div className="surface">
              <div className="panel-head">
                <div>
                  <h2><UiText en={'Water shortage over time'} /></h2>
                  <p><UiText en={'Lower is better · Estimated liters of unmet demand per day'} /></p>
                </div>
                <TrendingDown color="var(--accent)" />
              </div>
              <Graph joint={result.joint} baseline={result.baseline} />
            </div>
          )}

          {/* Feature A3: Whole-Budget Multi-Sector Plan */}
          {wholePlan && (
            <WholeBudgetPlanCard wholePlan={wholePlan} horizonDays={scenario.days} />
          )}
        </section>
      </div>

      {/* Water Action Table */}
      {result && (
        <section className="surface action-section">
          <div className="panel-head">
            <div>
              <Eyebrow><UiText en={'PROPOSED ACTIONS'} /></Eyebrow>
              <h2><UiText en={'Recommended water supply sequence'} /></h2>
              <p><UiText en={'These are modeled options, not real dispatch instructions.'} /></p>
            </div>
            <span className="soft-pill">
              {result.joint.actions.length}
              <UiText en={' actions'} />
            </span>
          </div>

          <div className="action-table-wrap">
            <table className="action-table">
              <thead>
                <tr>
                  <th scope="col"><UiText en={'Community'} /></th>
                  <th scope="col"><UiText en={'Action'} /></th>
                  <th scope="col"><UiText en={'Starts'} /></th>
                  <th scope="col"><UiText en={'Duration'} /></th>
                  <th scope="col"><UiText en={'Estimated cost'} /></th>
                </tr>
              </thead>
              <tbody>
                {result.joint.actions.map((a, i) => (
                  <tr key={i}>
                    <td>{result.scenario.communities.find(c => c.id === a.communityId)?.name}</td>
                    <td>
                      <span className={'action-kind ' + a.type}>
                        <UiText en={a.type === 'repair' ? '🔧 Repair' : '💧 Emergency delivery'} />
                      </span>
                    </td>
                    <td><UiText en={'Day '} />{a.startDay + 1}</td>
                    <td>{a.durationDays}<UiText en={' day(s)'} /></td>
                    <td><UiText en={'৳'} />{a.cost.toLocaleString('en-US')}</td>
                  </tr>
                ))}
                {result.joint.actions.length === 0 && (
                  <tr>
                    <td colSpan={5}><UiText en={'No actions fit the current budget.'} /></td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Uncertainty Comparison Table */}
      {robustResult && (
        <section className="surface" style={{padding: 20, marginTop: 18}}>
          <h2><UiText en={'Uncertainty / Robust comparison'} /></h2>
          <p>
            <UiText en={'200 reproducible scenario samples (seed 2026). Repair duration ±'} />
            {repairRange}
            <UiText en={'%, repair cost ±'} />
            {costRange}
            <UiText en={'%, delivery cost ±'} />
            {deliveryRange}
            <UiText en={'%. Lower unmet person-days is better. Budget exceedance is assessed using sampled costs.'} />
          </p>
          <div style={{overflowX: 'auto'}}>
            <table className="action-table">
              <thead>
                <tr>
                  <th scope="col"><UiText en={'Candidate plan'} /></th>
                  <th scope="col"><UiText en={'Median unmet person-days'} /></th>
                  <th scope="col"><UiText en={'P90 unmet'} /></th>
                  <th scope="col"><UiText en={'Budget exceeded'} /></th>
                </tr>
              </thead>
              <tbody>
                {robustResult.rows.map(r => (
                  <tr key={r.name}>
                    <td>
                      {r.name}
                      <UiText en={r.name === robustResult.winner.name ? ' · robust choice' : ''} />
                    </td>
                    <td>{r.median.toFixed(1)}</td>
                    <td>{r.p90.toFixed(1)}</td>
                    <td>{r.overBudgetPct.toFixed(1)}<UiText en={'%'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            <b><UiText en={'Robust choice:'} /></b> {robustResult.winner.name}
            <UiText en={'. Selection prioritizes lower budget-overrun frequency, then lower P90 unmet demand; it does not guarantee feasibility in every scenario.'} />
          </p>
        </section>
      )}

      {/* Extended Multi-Sector Dispatch Worksheet */}
      {result && wholePlan && (
        <ExtendedDispatchWorksheet
          scenario={result.scenario}
          plan={wholePlan.moduleResults.A.active ? (wholePlan.moduleResults.A.planA ?? result.joint) : noAction(result.scenario)}
          wholePlan={wholePlan}
          onView={() => setDispatchViewed(true)}
        />
      )}

      <div className="surface" style={{padding: 20, marginTop: 18}}>
        <h2><UiText en={'Reproducible research evidence'} /></h2>
        <p><UiText en={'Compare this planning method against four baselines across seeded scenarios.'} /></p>
        <Link className="btn btn-primary" href="/evidence">
          <UiText en={'Open Evidence Lab →'} />
        </Link>
      </div>
    </>
  );
}

export default function RolePage() {
  const {mode, setMode} = usePreferences();
  const [demoRequested, setDemoRequested] = useState(false);

  useEffect(() => {
    setDemoRequested(new URLSearchParams(window.location.search).get('demo') === '1');
  }, []);

  if (mode !== 'responder' && !demoRequested) {
    return (
      <section className="surface role-gate">
        <h1><UiText en={'Responder workspace'} /></h1>
        <p>
          <UiText
            en={
              'This area is for people coordinating help. You can explore it without an account in responder mode; no real organization or dispatch is connected.'
            }
          />
        </p>
        <button type="button" className="btn btn-primary" onClick={() => setMode('responder')}>
          <UiText en={'Enter responder mode'} />
        </button>
      </section>
    );
  }

  return <Dashboard />;
}
