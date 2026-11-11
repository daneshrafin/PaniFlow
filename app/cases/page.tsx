'use client';

import {useState, useEffect, useMemo, useRef} from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import UiText from '@/components/UiText';
import {Badge} from '@/components/Widgets';
import {useDemo} from '@/lib/store';
import {REPORT_KINDS, reportKindLabel, type ReportKind} from '@/lib/reportKinds';
import {publicDb} from '@/lib/db';
import {sampleOrgs, resetDemoCases} from '@/lib/orgDemo';
import {useDemoCoordination} from '@/lib/useDemoCoordination';
import {claimDemoCase} from '@/lib/demoCoordination';
import {usePreferences, t} from '@/lib/preferences';

const MapView = dynamic(() => import('@/components/MapView'), {ssr: false});

type Case = {
  kind?: ReportKind;
  report_id: string;
  title: string;
  area: string;
  status: string;
  organization_name: string | null;
};

type Member = {
  organization_id: string;
  role: string;
  active: boolean;
  organizations: {name: string; verified: boolean} | null;
};

export default function Cases() {
  const {reports} = useDemo();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const detailDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (selectedId && !detailDialog.current?.open) detailDialog.current?.showModal();
    else if (!selectedId) detailDialog.current?.close();
  }, [selectedId]);

  const {lang} = usePreferences();
  const tr = (a: string, b: string) => t(lang, a, b);

  const [cases, setCases] = useState<Case[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [org, setOrg] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const {cases: demoRecords, save: saveCoordination} = useDemoCoordination();
  const [demoOrg, setDemoOrg] = useState(sampleOrgs[0].id);

  // Initialize query directly from URL if present (Item B6)
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [kindFilter, setKindFilter] = useState('all');

  async function refresh() {
    const db = publicDb();
    if (!db) {
      setDemoMode(true);
      setMsg(
        tr(
          'PARTNER WORKFLOW: You may test a claim and progress update below. These are modelled partner examples, not verified reports.',
          'পার্টনার কর্মপ্রবাহ: নিচে দায়িত্ব নেওয়া ও অগ্রগতি পরীক্ষা করা যায়। এগুলো মডেলকৃত নমুনা রিপোর্ট।'
        )
      );
      return;
    }
    const {data, error} = await db.rpc('public_case_progress');
    if (error) {
      setMsg(tr('Case service unavailable. Check backend migrations and permissions.', 'রিপোর্ট সেবা পাওয়া যাচ্ছে না। ব্যাকএন্ড ও অনুমতি পরীক্ষা করুন।'));
      return;
    }
    setCases((data ?? []) as Case[]);
    const {data: auth} = await db.auth.getUser();
    if (!auth.user) {
      setMembers([]);
      return;
    }
    const {data: ms} = await db
      .from('memberships')
      .select('organization_id,role,active,organizations(name,verified)')
      .eq('user_id', auth.user.id);
    const eligible = ((ms ?? []) as unknown as Member[]).filter(
      m => m.active && m.organizations?.verified && ['officer', 'org_admin'].includes(m.role)
    );
    setMembers(eligible);
    if (eligible.length && !org) setOrg(eligible[0].organization_id);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const kind = params.get('kind');
    if (kind && REPORT_KINDS.includes(kind as ReportKind)) setKindFilter(kind);
    const q = params.get('q');
    if (q) setQuery(q);
    void refresh();
  }, []);

  async function claim(id: string) {
    const db = publicDb();
    if (!db || !org) return;
    setBusy(true);
    const {error} = await db.rpc('claim_verified_case', {p_report_id: id, p_organization_id: org});
    setBusy(false);
    setMsg(
      error
        ? error.message
        : tr('Case claimed. The public record now shows your organization.', 'রিপোর্ট গ্রহণ করা হয়েছে। এখন দায়িত্বপ্রাপ্ত প্রতিষ্ঠান দেখাবে।')
    );
    await refresh();
  }

  function demoUpdate(id: string, next: 'assigned' | 'resolved') {
    try {
      const updated =
        next === 'assigned'
          ? claimDemoCase(demoRecords, id, demoOrg)
          : demoRecords.map(c => (c.id === id && c.orgId && c.status === 'assigned' ? {...c, status: 'resolved' as const} : c));
      saveCoordination(updated, id);
      setMsg(
        tr(
          'Progress saved. Open Responder workspace to assign a team, record costs and add notes.',
          'অগ্রগতি সংরক্ষিত। দল, খরচ ও নোটের জন্য Responder workspace খুলুন।'
        )
      );
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not update case');
    }
  }

  // Fix (b): Merge store reports so every map report (e.g. AQ-237) resolves in /cases
  const allRecords = useMemo(() => {
    if (demoMode) {
      const base = demoRecords.map(c => ({
        id: c.id,
        title: c.title,
        kind: c.kind,
        area: c.area,
        status: c.status,
        organization_name: sampleOrgs.find(o => o.id === c.orgId)?.name ?? null
      }));

      // Merge verified store reports not already in demoRecords
      const existingIds = new Set(base.map(x => x.id.toLowerCase()));
      const fromStore = reports
        .filter(r => !existingIds.has(r.id.toLowerCase()))
        .map(r => ({
          id: r.id,
          title: r.title,
          kind: r.kind,
          area: r.area,
          status: r.status,
          organization_name: r.assignedTo || null
        }));

      return [...base, ...fromStore];
    } else {
      return cases.map(c => ({
        id: c.report_id,
        title: c.title,
        kind: c.kind,
        area: c.area,
        status: c.status,
        organization_name: c.organization_name
      }));
    }
  }, [demoMode, demoRecords, reports, cases]);

  const selectedCase = allRecords.find(c => c.id === selectedId);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return allRecords.filter(
      c =>
        (kindFilter === 'all' || c.kind === kindFilter) &&
        (statusFilter === 'all' || (statusFilter === 'open' ? c.status !== 'resolved' : c.status === statusFilter)) &&
        (!qLower ||
          [c.id, c.title, c.area, c.organization_name ?? '', reportKindLabel(c.kind, lang)].some(v =>
            v.toLowerCase().includes(qLower)
          ))
    );
  }, [allRecords, kindFilter, statusFilter, query, lang]);

  const pageSize = 12;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((Math.min(page, pages) - 1) * pageSize, Math.min(page, pages) * pageSize);
  const visibleIds = new Set(visible.map(c => c.id));

  return (
    <main className="guide-page">
      <h1><UiText en={tr('Verified cases · claim and progress', 'যাচাইকৃত রিপোর্ট · দায়িত্ব ও অগ্রগতি')} /></h1>
      <p>
        <UiText
          en={tr(
            'Only platform-verified reports can be claimed. Only an approved organization officer can claim a case. Claiming is not completing.',
            'শুধু প্ল্যাটফর্ম যাচাইকৃত রিপোর্ট গ্রহণ করা যাবে। শুধু অনুমোদিত প্রতিষ্ঠানের কর্মকর্তা গ্রহণ করতে পারবেন। গ্রহণ মানেই সমাধান নয়।'
          )}
        />
      </p>

      {msg && <div role="status" className="notice"><UiText en={msg} /></div>}

      {demoMode && (
        <p className="field-hint">
          <UiText
            en={tr(
              'Verified browser reports appear here alongside partner examples. Claim a case, update its task in Responder workspace, then track the same report code.',
              'ব্রাউজারের যাচাইকৃত রিপোর্ট ও partner নমুনা এখানে আছে। দায়িত্ব নিন, Responder workspace-এ কাজের অগ্রগতি দিন এবং একই কোড দিয়ে রিপোর্ট দেখুন।'
            )}
          />
        </p>
      )}

      <div className="workflow-strip" aria-label={tr('Case workflow', 'রিপোর্টের ধাপ')}>
        <span><b><UiText en={'01'} /></b><UiText en={tr('Verify the report', 'রিপোর্ট যাচাই')} /></span>
        <span><b><UiText en={'02'} /></b><UiText en={tr('Claim for a team', 'দায়িত্ব গ্রহণ')} /></span>
        <span><b><UiText en={'03'} /></b><UiText en={tr('Record progress & resolve', 'অগ্রগতি ও সমাধান')} /></span>
      </div>

      <section className="surface guide-card">
        <h2><UiText en={tr('Find and filter cases', 'রিপোর্ট খুঁজুন ও বাছাই করুন')} /></h2>
        <div className="filters" style={{display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end'}}>
          <label>
            <UiText en={tr('Search ID, area, title or team', 'আইডি, এলাকা, সমস্যা বা দল খুঁজুন')} />
            <input
              name="case-search"
              type="search"
              value={query}
              placeholder="AQ-237 / Khulna / CASE-001"
              onChange={e => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            <UiText en={tr('Case status', 'রিপোর্টের অবস্থা')} />
            <select
              name="case-status"
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all"><UiText en={tr('All cases', 'সব রিপোর্ট')} /></option>
              <option value="open"><UiText en={tr('Not resolved', 'অসমাধানকৃত')} /></option>
              <option value="verified"><UiText en={tr('Unclaimed / verified', 'অবণ্টিত / যাচাইকৃত')} /></option>
              <option value="assigned"><UiText en={tr('Ongoing / assigned', 'চলমান / দায়িত্বপ্রাপ্ত')} /></option>
              <option value="resolved"><UiText en={tr('Resolved', 'সমাধানকৃত')} /></option>
            </select>
          </label>
          <label>
            <UiText en={tr('Issue category', 'সমস্যার ধরন')} />
            <select
              aria-label={tr('Issue category', 'সমস্যার ধরন')}
              value={kindFilter}
              onChange={e => {
                setKindFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all"><UiText en={tr('All categories', 'সব ধরন')} /></option>
              {REPORT_KINDS.map(k => (
                <option key={k} value={k}>
                  {reportKindLabel(k, lang)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setQuery('');
              setStatusFilter('all');
              setKindFilter('all');
              setPage(1);
            }}
          >
            <UiText en={tr('Clear filters', 'ফিল্টার মুছুন')} />
          </button>
        </div>

        <p role="status">
          <UiText en={tr('Showing', 'দেখাচ্ছে')} /> {visible.length}
          <UiText en={' / '} />
          {filtered.length} <UiText en={tr('matching cases', 'মিলেছে এমন রিপোর্ট')} />
          <UiText en={' · '} />
          <UiText en={tr('Page', 'পৃষ্ঠা')} /> {Math.min(page, pages)}
          <UiText en={' / '} />
          {pages}
        </p>
      </section>

      {/* Cases Cards Grid */}
      <div className="guide-grid">
        {visible.map(c => (
          <section className="surface guide-card case-card" key={c.id}>
            <small><UiText en={c.id} /></small>
            <h3><UiText en={c.title} /></h3>
            <p className="case-category">{reportKindLabel(c.kind, lang)}</p>
            <p>{c.area}</p>
            <span className={'task-status status-' + c.status}>{c.status}</span>{(c.title?.startsWith('SMS · ') || (c as any).description?.includes('Location is approximate')) && (
  <p className="case-sms-note" style={{fontSize: '11px', color: 'var(--muted)', margin: '4px 0'}}>
    <strong><UiText en="SMS · " /></strong>
    <UiText en={tr('Location is approximate (area centre). No verified GPS.', 'অবস্থানটি আনুমানিক (এলাকার কেন্দ্র)। কোনো যাচাইকৃত জিপিএস নেই।')} />
  </p>
)}
            <p>
              <UiText en={tr('Handled by', 'দায়িত্বে')} />
              <UiText en={': '} />
              {c.organization_name ?? tr('Unclaimed', 'অবণ্টিত')}
            </p>
            <div className="button-row">
              <button type="button" className="btn btn-outline" onClick={() => setSelectedId(c.id)}>
                {tr('View case', 'রিপোর্ট দেখুন')}
              </button>
              {c.status === 'verified' && !c.organization_name && (
                <button type="button" className="btn btn-primary" onClick={() => demoUpdate(c.id, 'assigned')}>
                  <UiText en={tr('Claim case', 'দায়িত্ব নিন')} />
                </button>
              )}
              {c.organization_name && (
                <Link className="btn btn-outline" href={'/ngo/tasks?case=' + encodeURIComponent(c.id)}>
                  <UiText en={tr('Open response task', 'কাজের অগ্রগতি দেখুন')} />
                </Link>
              )}
              {c.status === 'assigned' && (
                <button type="button" className="small-btn" onClick={() => demoUpdate(c.id, 'resolved')}>
                  <UiText en={tr('Mark resolved', 'সমাধান সম্পন্ন')} />
                </button>
              )}
              {c.id.startsWith('AQ-') && (
                <Link className="text-link" href={'/track?id=' + encodeURIComponent(c.id)}>
                  <UiText en={tr('Track report', 'রিপোর্ট দেখুন')} />
                </Link>
              )}
            </div>
          </section>
        ))}
      </div>

      {filtered.length === 0 && (
        <p role="status">
          <UiText en={tr('No matching cases. Try clearing the filters.', 'কোনো রিপোর্ট মেলেনি। ফিল্টার মুছে আবার দেখুন।')} />
        </p>
      )}

      {pages > 1 && (
        <nav aria-label="Case pages" style={{display: 'flex', gap: 12, alignItems: 'center', margin: '20px 0'}}>
          <button type="button" className="btn btn-outline" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
            <UiText en={tr('Previous', 'আগের')} />
          </button>
          <span>
            {Math.min(page, pages)}
            <UiText en={' / '} />
            {pages}
          </span>
          <button type="button" className="btn btn-outline" disabled={page >= pages} onClick={() => setPage(p => Math.min(pages, p + 1))}>
            <UiText en={tr('Next', 'পরের')} />
          </button>
        </nav>
      )}

      {/* Case Detail Dialog */}
      <dialog ref={detailDialog} className="case-detail-dialog" onClose={() => setSelectedId(null)} onCancel={() => setSelectedId(null)}>
        {selectedCase && (
          <>
            <div className="panel-head">
              <span className="tiny-label"><UiText en={selectedCase.id} /></span>
              <button type="button" className="btn btn-outline" onClick={() => setSelectedId(null)}>
                {tr('Close', 'বন্ধ করুন')}
              </button>
            </div>
            <h2><UiText en={selectedCase.title} /></h2>
            <p>{selectedCase.area} · {reportKindLabel(selectedCase.kind, lang)}</p>
            <Badge status={selectedCase.status} />{(selectedCase.title?.startsWith('SMS · ') || (selectedCase as any).description?.includes('Location is approximate')) && (
  <div className="notice" style={{margin: '12px 0'}}>
    <b><UiText en="SMS · " /></b>
    <UiText en={tr('Location is approximate (area centre). No verified GPS.', 'অবস্থানটি আনুমানিক (এলাকার কেন্দ্র)। কোনো যাচাইকৃত জিপিএস নেই।')} />
  </div>
)}
            <p style={{marginTop: 20}}>
              {tr('Handled by', 'দায়িত্বে')}: {selectedCase.organization_name || tr('Unclaimed', 'অবণ্টিত')}
            </p>
            {reports.some(r => r.id === selectedId) ? (
              <MapView reports={reports.filter(r => r.id === selectedId)} />
            ) : (
              <p className="notice">{tr('This case has an area label, without a report map point.', 'এই রিপোর্টে এলাকার নাম আছে, মানচিত্রের নির্দিষ্ট স্থান নেই।')}</p>
            )}
            <div className="button-row">
              {selectedCase.id.startsWith('AQ-') && (
                <Link className="btn btn-primary" href={'/track?id=' + encodeURIComponent(selectedCase.id)}>
                  {tr('Track report', 'রিপোর্ট দেখুন')}
                </Link>
              )}
              <Link className="btn btn-outline" href={'/ngo/tasks?case=' + encodeURIComponent(selectedCase.id)}>
                {tr('Open response task', 'কাজের অগ্রগতি দেখুন')}
              </Link>
            </div>
          </>
        )}
      </dialog>
    </main>
  );
}
