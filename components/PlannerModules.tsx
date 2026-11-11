'use client';

import {useState, useEffect, useMemo} from 'react';
import {
  SlidersHorizontal,
  Check,
  RotateCcw,
  Save,
  FolderOpen,
  Info,
  Layers,
  ChevronDown,
  ChevronUp,
  Download,
  Printer,
  Copy,
  AlertCircle,
  FileSpreadsheet
} from 'lucide-react';
import {useDemo} from '@/lib/store';
import {usePreferences, t} from '@/lib/preferences';
import type {Scenario} from '@/lib/types';
import type {
  ProblemType,
  ModuleId,
  ModuleItem,
  MultiProblemScenario,
  WholeBudgetPlan,
  FundedModuleItem
} from '@/lib/responsePlan';

export interface PlannerModulesProps {
  scenario: Scenario;
  wholePlan: WholeBudgetPlan;
  activeProblemTypes: Record<ProblemType, boolean>;
  setActiveProblemTypes: (val: Record<ProblemType, boolean>) => void;
  weights: Record<ModuleId, number>;
  setWeights: (val: Record<ModuleId, number>) => void;
  allocationMode: 'auto' | 'manual';
  setAllocationMode: (mode: 'auto' | 'manual') => void;
  manualSplitPct: Record<ModuleId, number>;
  setManualSplitPct: (val: Record<ModuleId, number>) => void;
  items: {B: ModuleItem[]; C: ModuleItem[]; D: ModuleItem[]};
  setItems: (val: {B: ModuleItem[]; C: ModuleItem[]; D: ModuleItem[]}) => void;
  onImportReports: () => void;
  onResetDefaults: () => void;
  onUpdateScenario?: (sc: Scenario) => void;
}

export default function PlannerModules({
  scenario,
  wholePlan,
  activeProblemTypes,
  setActiveProblemTypes,
  weights,
  setWeights,
  allocationMode,
  setAllocationMode,
  manualSplitPct,
  setManualSplitPct,
  items,
  setItems,
  onImportReports,
  onResetDefaults,
  onUpdateScenario
}: PlannerModulesProps) {
  const {lang} = usePreferences();
  const tr = (en: string, bn: string) => t(lang, en, bn);

  const [savedScenarios, setSavedScenarios] = useState<Record<string, any>>({});
  const [newScenarioName, setNewScenarioName] = useState('');
  const [selectedScenarioName, setSelectedScenarioName] = useState('');
  const [saveStatus, setSaveStatus] = useState('');
  const [expandedModule, setExpandedModule] = useState<ModuleId | null>(null);

  // Load saved scenario names from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem('aquarescue_multi_scenarios_v1');
      if (raw) setSavedScenarios(JSON.parse(raw));
    } catch {}
  }, []);

  const handleSaveScenario = () => {
    if (!newScenarioName.trim()) return;
    try {
      const updated = {
        ...savedScenarios,
        [newScenarioName.trim()]: {
          activeProblemTypes,
          weights,
          allocationMode,
          manualSplitPct,
          items,
          scenario,
          savedAt: new Date().toISOString()
        }
      };
      setSavedScenarios(updated);
      localStorage.setItem('aquarescue_multi_scenarios_v1', JSON.stringify(updated));
      setSaveStatus(tr('Saved ✓', 'সংরক্ষিত ✓'));
      setTimeout(() => setSaveStatus(''), 2500);
      setNewScenarioName('');
    } catch {
      setSaveStatus(tr('Error saving', 'সংরক্ষণে ব্যর্থ'));
    }
  };

  const handleLoadScenario = (name: string) => {
    setSelectedScenarioName(name);
    const target = savedScenarios[name];
    if (!target) return;
    if (target.scenario && onUpdateScenario) {
      onUpdateScenario(target.scenario);
    }
    if (target.activeProblemTypes) setActiveProblemTypes(target.activeProblemTypes);
    if (target.weights) setWeights(target.weights);
    if (target.allocationMode) setAllocationMode(target.allocationMode);
    if (target.manualSplitPct) setManualSplitPct(target.manualSplitPct);
    if (target.items) setItems(target.items);
  };

  const manualSum = useMemo(() => {
    const isA = activeProblemTypes.pump || activeProblemTypes.shortage;
    const isB = activeProblemTypes.quality;
    const isC = activeProblemTypes.sanitation;
    const isD = activeProblemTypes.other;
    let sum = 0;
    if (isA) sum += manualSplitPct.A || 0;
    if (isB) sum += manualSplitPct.B || 0;
    if (isC) sum += manualSplitPct.C || 0;
    if (isD) sum += manualSplitPct.D || 0;
    return sum;
  }, [activeProblemTypes, manualSplitPct]);

  const updateItem = (module: 'B' | 'C' | 'D', index: number, field: keyof ModuleItem, value: any) => {
    const updated = {...items};
    const list = [...updated[module]];
    list[index] = {...list[index], [field]: value};
    updated[module] = list;
    setItems(updated);
  };

  return (
    <div className="planner-assumptions" style={{borderTop: '1px solid var(--line)', marginTop: '20px', paddingTop: '20px'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px'}}>
        <div>
          <h4 style={{fontSize: '15px', margin: 0}}>
            {tr('Problem types to include', 'পরিকল্পনায় অন্তর্ভুক্ত সমস্যার ধরন')}
          </h4>
          <p style={{fontSize: '12px', color: 'var(--muted)', margin: '4px 0 0'}}>
            {tr(
              'Select one or more problem types to allocate resources across multi-sector needs.',
              'বহুমুখী চাহিদা পূরণে এক বা একাধিক সমস্যা নির্বাচন করুন।'
            )}
          </p>
        </div>

        <button
          type="button"
          className="small-btn"
          onClick={onImportReports}
          style={{fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '6px'}}
        >
          <FileSpreadsheet size={13} color="var(--accent)" />
          <span>{tr('Start from verified reports', 'যাচাইকৃত রিপোর্ট থেকে নিন')}</span>
        </button>
      </div>

      {/* 5 Problem Type Checkboxes */}
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', marginBottom: '18px'}}>
        {[
          ['pump', tr('Broken pump', 'নষ্ট পাম্প'), 'Module A (Repair)'],
          ['shortage', tr('Water shortage', 'পানির সংকট'), 'Module A (Delivery)'],
          ['quality', tr('Water quality', 'পানির মান'), 'Module B'],
          ['sanitation', tr('Sanitation & hygiene', 'স্যানিটেশন ও স্বাস্থ্যবিধি'), 'Module C'],
          ['other', tr('Other assistance', 'অন্যান্য সহায়তা'), 'Module D']
        ].map(([key, label, sub]) => {
          const pKey = key as ProblemType;
          const checked = activeProblemTypes[pKey];
          return (
            <label
              key={key}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid var(--line)',
                background: checked ? 'var(--accent-soft)' : 'var(--surface-2)',
                borderColor: checked ? 'var(--accent)' : 'var(--line)',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              <div style={{display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600}}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={e =>
                    setActiveProblemTypes({
                      ...activeProblemTypes,
                      [pKey]: e.target.checked
                    })
                  }
                />
                <span>{label}</span>
              </div>
              <small style={{fontSize: '10px', color: 'var(--muted)', paddingLeft: '22px'}}>{sub}</small>
            </label>
          );
        })}
      </div>

      {/* Allocation Mode & Weights */}
      <div style={{background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: '10px', padding: '16px', marginBottom: '18px'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px'}}>
          <strong style={{fontSize: '13px'}}>{tr('Budget allocation mode', 'বাজেট বণ্টন পদ্ধতি')}</strong>
          <div style={{display: 'flex', gap: '8px'}}>
            <button
              type="button"
              className={'small-btn ' + (allocationMode === 'auto' ? 'good' : '')}
              style={{fontSize: '11px', background: allocationMode === 'auto' ? 'var(--accent)' : undefined, color: allocationMode === 'auto' ? 'var(--text-on-accent)' : undefined}}
              onClick={() => setAllocationMode('auto')}
            >
              {tr('Auto (Dynamic Programming)', 'স্বয়ংক্রিয় (ডাইনামিক প্রোগ্রামিং)')}
            </button>
            <button
              type="button"
              className={'small-btn ' + (allocationMode === 'manual' ? 'good' : '')}
              style={{fontSize: '11px', background: allocationMode === 'manual' ? 'var(--accent)' : undefined, color: allocationMode === 'manual' ? 'var(--text-on-accent)' : undefined}}
              onClick={() => setAllocationMode('manual')}
            >
              {tr('Manual Split (%)', 'ম্যানুয়াল ভাগ (%)')}
            </button>
          </div>
        </div>

        {allocationMode === 'auto' ? (
          <p style={{fontSize: '11.5px', color: 'var(--muted)', margin: 0, lineHeight: '1.6'}}>
            {tr(
              'Auto allocation searches exact budget grid intervals (৳1,000 steps) to maximize total person-days of need met across active problem types.',
              'স্বয়ংক্রিয় বণ্টন নির্দিষ্ট গ্রিড ধাপে (৳১,০০০) ডাইনামিক প্রোগ্রামিং প্রয়োগ করে মোট অপূর্ণ চাহিদা সর্বোচ্চ পূরণ করে।'
            )}
          </p>
        ) : (
          <div>
            <p style={{fontSize: '11.5px', color: 'var(--muted)', margin: '0 0 10px'}}>
              {tr('Enter percentage share for each active sector (must sum to exactly 100%):', 'প্রতিটি খাতের জন্য শতাংশ নির্ধারণ করুন (মোট যোগফল ১০০% হতে হবে):')}
            </p>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px'}}>
              {(activeProblemTypes.pump || activeProblemTypes.shortage) && (
                <label style={{fontSize: '11px'}}>
                  {tr('Water supply (A) %', 'পানি সরবরাহ (A) %')}:
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={manualSplitPct.A}
                    onChange={e => setManualSplitPct({...manualSplitPct, A: Math.max(0, Math.min(100, Number(e.target.value)))})}
                    style={{width: '100%', padding: '5px', marginTop: '4px'}}
                  />
                </label>
              )}
              {activeProblemTypes.quality && (
                <label style={{fontSize: '11px'}}>
                  {tr('Water quality (B) %', 'পানির মান (B) %')}:
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={manualSplitPct.B}
                    onChange={e => setManualSplitPct({...manualSplitPct, B: Math.max(0, Math.min(100, Number(e.target.value)))})}
                    style={{width: '100%', padding: '5px', marginTop: '4px'}}
                  />
                </label>
              )}
              {activeProblemTypes.sanitation && (
                <label style={{fontSize: '11px'}}>
                  {tr('Sanitation (C) %', 'স্যানিটেশন (C) %')}:
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={manualSplitPct.C}
                    onChange={e => setManualSplitPct({...manualSplitPct, C: Math.max(0, Math.min(100, Number(e.target.value)))})}
                    style={{width: '100%', padding: '5px', marginTop: '4px'}}
                  />
                </label>
              )}
              {activeProblemTypes.other && (
                <label style={{fontSize: '11px'}}>
                  {tr('Other support (D) %', 'অন্যান্য (D) %')}:
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={manualSplitPct.D}
                    onChange={e => setManualSplitPct({...manualSplitPct, D: Math.max(0, Math.min(100, Number(e.target.value)))})}
                    style={{width: '100%', padding: '5px', marginTop: '4px'}}
                  />
                </label>
              )}
            </div>
            {manualSum !== 100 && (
              <p style={{fontSize: '11px', color: 'var(--danger)', marginTop: '8px', marginBottom: 0}}>
                {tr(`Sum is currently ${manualSum}%. Please adjust inputs so they sum to 100%.`, `বর্তমান যোগফল ${manualSum}%। অনুগ্রহ করে ১০০% সমন্বয় করুন।`)}
              </p>
            )}
          </div>
        )}

        {/* Priority Weight Adjusters */}
        <div style={{borderTop: '1px solid var(--line)', marginTop: '14px', paddingTop: '12px'}}>
          <span style={{fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '8px'}}>
            {tr('Sector priority weights (0.5 to 3.0)', 'খাতভিত্তিক অগ্রাধিকার মান (০.৫ থেকে ৩.০)')}
          </span>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', fontSize: '11px'}}>
            {(activeProblemTypes.pump || activeProblemTypes.shortage) && (
              <label>
                {tr('Water supply (A)', 'পানি সরবরাহ (A)')}: {weights.A}x
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.1"
                  value={weights.A}
                  onChange={e => setWeights({...weights, A: Number(e.target.value)})}
                  style={{width: '100%'}}
                />
              </label>
            )}
            {activeProblemTypes.quality && (
              <label>
                {tr('Quality (B)', 'পানির মান (B)')}: {weights.B}x
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.1"
                  value={weights.B}
                  onChange={e => setWeights({...weights, B: Number(e.target.value)})}
                  style={{width: '100%'}}
                />
              </label>
            )}
            {activeProblemTypes.sanitation && (
              <label>
                {tr('Sanitation (C)', 'স্যানিটেশন (C)')}: {weights.C}x
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.1"
                  value={weights.C}
                  onChange={e => setWeights({...weights, C: Number(e.target.value)})}
                  style={{width: '100%'}}
                />
              </label>
            )}
            {activeProblemTypes.other && (
              <label>
                {tr('Other (D)', 'অন্যান্য (D)')}: {weights.D}x
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.1"
                  value={weights.D}
                  onChange={e => setWeights({...weights, D: Number(e.target.value)})}
                  style={{width: '100%'}}
                />
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Sector Item Customization Drawers */}
      {(['B', 'C', 'D'] as const).map(modId => {
        const isActive =
          (modId === 'B' && activeProblemTypes.quality) ||
          (modId === 'C' && activeProblemTypes.sanitation) ||
          (modId === 'D' && activeProblemTypes.other);

        if (!isActive) return null;

        const modName =
          modId === 'B'
            ? tr('Module B: Water quality options', 'মডিউল B: পানির মান বিকল্প')
            : modId === 'C'
            ? tr('Module C: Sanitation & hygiene options', 'মডিউল C: স্যানিটেশন বিকল্প')
            : tr('Module D: Other emergency actions', 'মডিউল D: অন্যান্য বিকল্প');

        const isExpanded = expandedModule === modId;

        return (
          <details key={modId} open={isExpanded} onToggle={e => setExpandedModule(e.currentTarget.open ? modId : null)} style={{padding: '8px 0', borderBottom: '1px solid var(--line)'}}>
            <summary style={{cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: 'var(--ink)'}}>
              {modName} ({items[modId].length} {tr('communities', 'কমিউনিটি')})
            </summary>
            <div style={{marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px'}}>
              {items[modId].map((it, idx) => (
                <div
                  key={it.id}
                  style={{
                    background: 'var(--surface-2)',
                    border: '1px solid var(--line)',
                    borderRadius: '6px',
                    padding: '8px 10px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                    gap: '8px',
                    fontSize: '11px'
                  }}
                >
                  <div>
                    <span style={{color: 'var(--muted)', display: 'block'}}>{it.communityName}</span>
                    <input
                      type="text"
                      value={it.actionLabel}
                      onChange={e => updateItem(modId, idx, 'actionLabel', e.target.value)}
                      style={{width: '100%', padding: '4px', marginTop: '2px'}}
                    />
                  </div>
                  <div>
                    <span style={{color: 'var(--muted)', display: 'block'}}>{tr('Cost (৳)', 'খরচ (৳)')}</span>
                    <input
                      type="number"
                      min={0}
                      value={it.cost}
                      onChange={e => updateItem(modId, idx, 'cost', Math.max(0, Number(e.target.value)))}
                      style={{width: '100%', padding: '4px', marginTop: '2px'}}
                    />
                  </div>
                  <div>
                    <span style={{color: 'var(--muted)', display: 'block'}}>{tr('People reached', 'সুবিধাভোগী')}</span>
                    <input
                      type="number"
                      min={0}
                      value={it.peopleAffected}
                      onChange={e => updateItem(modId, idx, 'peopleAffected', Math.max(0, Number(e.target.value)))}
                      style={{width: '100%', padding: '4px', marginTop: '2px'}}
                    />
                  </div>
                  <div>
                    <span style={{color: 'var(--muted)', display: 'block'}}>{tr('Effectiveness %', 'কার্যকারিতা %')}</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={it.effectivenessPct}
                      onChange={e => updateItem(modId, idx, 'effectivenessPct', Math.min(100, Math.max(0, Number(e.target.value))))}
                      style={{width: '100%', padding: '4px', marginTop: '2px'}}
                    />
                  </div>
                </div>
              ))}
            </div>
          </details>
        );
      })}

      {/* Save & Load Named Scenarios */}
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginTop: '16px'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap'}}>
          <input
            type="text"
            placeholder={tr('Scenario name...', 'পরিস্থিতির নাম...')}
            value={newScenarioName}
            onChange={e => setNewScenarioName(e.target.value)}
            style={{fontSize: '12px', padding: '5px 8px', borderRadius: '4px', border: '1px solid var(--line)', width: '150px'}}
          />
          <button type="button" className="small-btn" onClick={handleSaveScenario} disabled={!newScenarioName.trim()}>
            <Save size={13} />
            <span>{tr('Save scenario', 'সংরক্ষণ')}</span>
          </button>
          {saveStatus && <span style={{fontSize: '11px', color: 'var(--success)', fontWeight: 600}}>{saveStatus}</span>}
        </div>

        <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
          {Object.keys(savedScenarios).length > 0 && (
            <select
              value={selectedScenarioName}
              onChange={e => handleLoadScenario(e.target.value)}
              style={{fontSize: '12px', padding: '5px 8px', borderRadius: '4px', border: '1px solid var(--line)', background: 'var(--surface)'}}
              aria-label={tr('Load saved scenario', 'সংরক্ষিত পরিস্থিতি লোড করুন')}
            >
              <option value="">{tr('Load scenario...', 'লোড করুন...')}</option>
              {Object.keys(savedScenarios).map(name => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}

          <button type="button" className="small-btn" onClick={onResetDefaults}>
            <RotateCcw size={13} />
            <span>{tr('Reset to defaults', 'রিসেট')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Whole-Budget Plan Card (Stacked bar, comparison, and module breakdown tables)
 */
export function WholeBudgetPlanCard({
  wholePlan,
  horizonDays
}: {
  wholePlan: WholeBudgetPlan;
  horizonDays: number;
}) {
  const {lang} = usePreferences();
  const tr = (en: string, bn: string) => t(lang, en, bn);

  const {totalBudget, totalSpend, remainingBudget, totalBenefit, moduleResults, waterSupplyOnlyBenefit, isOnlyModuleA} = wholePlan;

  const spendA = moduleResults.A.active ? moduleResults.A.actualSpend : 0;
  const spendB = moduleResults.B.active ? moduleResults.B.actualSpend : 0;
  const spendC = moduleResults.C.active ? moduleResults.C.actualSpend : 0;
  const spendD = moduleResults.D.active ? moduleResults.D.actualSpend : 0;

  const pctA = totalBudget > 0 ? (spendA / totalBudget) * 100 : 0;
  const pctB = totalBudget > 0 ? (spendB / totalBudget) * 100 : 0;
  const pctC = totalBudget > 0 ? (spendC / totalBudget) * 100 : 0;
  const pctD = totalBudget > 0 ? (spendD / totalBudget) * 100 : 0;
  const pctRem = totalBudget > 0 ? (remainingBudget / totalBudget) * 100 : 0;

  return (
    <section className="surface" style={{padding: '24px', marginTop: '24px'}}>
      <div className="panel-head" style={{borderBottom: '1px solid var(--line)', paddingBottom: '16px', marginBottom: '20px'}}>
        <div>
          <span className="soft-pill" style={{background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: 600}}>
            <Layers size={14} />
            <span>{tr('Multi-Sector Recovery Plan', 'বহুমুখী খাতভিত্তিক পুনরুদ্ধার পরিকল্পনা')}</span>
          </span>
          <h2 style={{fontSize: '22px', marginTop: '8px', marginBottom: '4px'}}>
            {tr('Whole-Budget Resource Plan', 'সার্বিক বাজেট পরিকল্পনা')}
          </h2>
          <p style={{fontSize: '13px', color: 'var(--muted)', margin: 0}}>
            {tr(
              'Modelled allocation across water point repair, emergency water, quality intervention, sanitation, and community hygiene.',
              'পানির উৎস মেরামত, জরুরি সরবরাহ, মান উন্নয়ন, স্যানিটেশন ও স্বাস্থ্যবিধির সমন্বিত মডেলিং।'
            )}
          </p>
        </div>
      </div>

      {/* Stacked Spend Bar */}
      <div style={{marginBottom: '20px'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px'}}>
          <span>
            {tr('Total spent: ', 'মোট খরচ: ')}
            <b>৳{totalSpend.toLocaleString('en-US')}</b> ({Math.round((totalSpend / Math.max(1, totalBudget)) * 100)}%)
          </span>
          <span>
            {tr('Remaining: ', 'অবশিষ্ট: ')}
            <b>৳{remainingBudget.toLocaleString('en-US')}</b>
          </span>
        </div>

        <div style={{height: '14px', borderRadius: '4px', overflow: 'hidden', background: 'var(--line-soft)', display: 'flex', border: '1px solid var(--line)'}}>
          <span style={{width: `${pctA}%`, background: 'var(--accent)', transition: 'width 0.4s'}} title={`Water supply: ৳${spendA.toLocaleString()}`} />
          <span style={{width: `${pctB}%`, background: 'var(--tide-4)', transition: 'width 0.4s'}} title={`Quality: ৳${spendB.toLocaleString()}`} />
          <span style={{width: `${pctC}%`, background: 'var(--tide-5)', transition: 'width 0.4s'}} title={`Sanitation: ৳${spendC.toLocaleString()}`} />
          <span style={{width: `${pctD}%`, background: 'var(--tide-3)', transition: 'width 0.4s'}} title={`Other: ৳${spendD.toLocaleString()}`} />
        </div>

        {/* Legend */}
        <div style={{display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '11px', color: 'var(--muted)', marginTop: '8px'}}>
          <span><i style={{display: 'inline-block', width: '10px', height: '10px', background: 'var(--accent)', marginRight: '4px'}} />{tr('Water Supply', 'পানি সরবরাহ')} (৳{spendA.toLocaleString()})</span>
          <span><i style={{display: 'inline-block', width: '10px', height: '10px', background: 'var(--tide-4)', marginRight: '4px'}} />{tr('Quality', 'পানির মান')} (৳{spendB.toLocaleString()})</span>
          <span><i style={{display: 'inline-block', width: '10px', height: '10px', background: 'var(--tide-5)', marginRight: '4px'}} />{tr('Sanitation', 'স্যানিটেশন')} (৳{spendC.toLocaleString()})</span>
          <span><i style={{display: 'inline-block', width: '10px', height: '10px', background: 'var(--tide-3)', marginRight: '4px'}} />{tr('Other', 'অন্যান্য')} (৳{spendD.toLocaleString()})</span>
          <span><i style={{display: 'inline-block', width: '10px', height: '10px', background: 'var(--line-soft)', marginRight: '4px'}} />{tr('Unallocated', 'অব্যবহৃত')} (৳{remainingBudget.toLocaleString()})</span>
        </div>
      </div>

      {/* KPI Comparison Grid */}
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '24px'}}>
        <div className="surface" style={{padding: '16px', background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: '8px'}}>
          <small style={{fontSize: '11px', color: 'var(--muted)', display: 'block'}}>{tr('Total Need Met', 'মোট পূরণকৃত চাহিদা')}</small>
          <strong style={{fontSize: '24px', display: 'block', margin: '4px 0', color: 'var(--accent)'}}>
            {Math.round(totalBenefit).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US')}
          </strong>
          <span style={{fontSize: '11px', color: 'var(--muted)'}}>{tr('person-days of need met', 'ব্যক্তি-দিনের চাহিদা পূরণ')}</span>
        </div>

        <div className="surface" style={{padding: '16px', background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: '8px'}}>
          <small style={{fontSize: '11px', color: 'var(--muted)', display: 'block'}}>{tr('All budget to Water Supply', 'পুরো বাজেট পানি সরবরাহে দিলে')}</small>
          <strong style={{fontSize: '24px', display: 'block', margin: '4px 0', color: 'var(--ink)'}}>
            {Math.round(waterSupplyOnlyBenefit).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US')}
          </strong>
          <span style={{fontSize: '11px', color: 'var(--muted)'}}>{tr('water person-days met alone', 'শুধু পানি ব্যক্তি-দিন পূরণ')}</span>
        </div>

        <div className="surface" style={{padding: '16px', background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: '8px'}}>
          <small style={{fontSize: '11px', color: 'var(--muted)', display: 'block'}}>{tr('Multi-Sector Gain', 'বহুমুখী খাতের সমন্বিত প্রভাব')}</small>
          <strong style={{fontSize: '24px', display: 'block', margin: '4px 0', color: totalBenefit >= waterSupplyOnlyBenefit ? 'var(--accent)' : 'var(--muted)'}}>
            {totalBenefit >= waterSupplyOnlyBenefit ? '+' : ''}
            {Math.round(totalBenefit - waterSupplyOnlyBenefit).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US')}
          </strong>
          <span style={{fontSize: '11px', color: 'var(--muted)'}}>
            {isOnlyModuleA
              ? tr('Baseline single-sector plan', 'ভিত্তি-পরিকল্পনা (একক খাত)')
              : tr('Net cross-sector gain in person-days', 'ব্যক্তি-দিনে সার্বিক নিট সুবিধা')}
          </span>
        </div>
      </div>

      {/* Module Action Tables for B, C, D */}
      {(['B', 'C', 'D'] as const).map(modId => {
        const modRes = moduleResults[modId];
        if (!modRes.active) return null;

        return (
          <div key={modId} style={{marginBottom: '20px'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px'}}>
              <h3 style={{fontSize: '15px', margin: 0}}>
                {tr(modRes.name, modRes.nameBn)}
              </h3>
              <span style={{fontSize: '12px', color: 'var(--muted)'}}>
                {tr('Budget: ৳', 'বরাদ্দ: ৳')}{modRes.allocatedBudget.toLocaleString()} · {tr('Spent: ৳', 'খরচ: ৳')}{modRes.actualSpend.toLocaleString()} · {tr('Benefit: ', 'সুবিধা: ')}{Math.round(modRes.benefit).toLocaleString()}
              </span>
            </div>

            <div className="action-table-wrap">
              <table className="action-table">
                <thead>
                  <tr>
                    <th scope="col">{tr('Community', 'কমিউনিটি')}</th>
                    <th scope="col">{tr('Action', 'পদক্ষেপ')}</th>
                    <th scope="col">{tr('Cost', 'খরচ')}</th>
                    <th scope="col">{tr('People Reached', 'সুবিধাভোগী')}</th>
                    <th scope="col">{tr('Starts', 'শুরু')}</th>
                    <th scope="col">{tr('Status', 'অবস্থা')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(modRes.fundedItems || []).map(it => (
                    <tr key={it.id}>
                      <td>{it.communityName}</td>
                      <td>{it.actionLabel}</td>
                      <td>৳{it.cost.toLocaleString()}</td>
                      <td>{it.peopleAffected.toLocaleString()} ({it.effectivenessPct}%)</td>
                      <td>Day {it.startDay}</td>
                      <td>
                        <span className="soft-pill" style={{background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: 600}}>
                          ✓ {tr('Funded', 'অনুমোদিত')}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(modRes.unfundedItems || []).map(it => (
                    <tr key={it.id} style={{opacity: 0.6}}>
                      <td>{it.communityName}</td>
                      <td>{it.actionLabel}</td>
                      <td>৳{it.cost.toLocaleString()}</td>
                      <td>{it.peopleAffected.toLocaleString()} ({it.effectivenessPct}%)</td>
                      <td>Day {it.startDay}</td>
                      <td>
                        <span className="soft-pill" style={{background: 'var(--surface-2)', color: 'var(--muted)'}}>
                          ✕ {tr('Not funded this round (budget)', 'বাজেটের কারণে বাদ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </section>
  );
}
