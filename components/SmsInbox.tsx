'use client';

import {useState, useEffect, useMemo} from 'react';
import {
  Inbox,
  CheckCircle2,
  XCircle,
  Flag,
  AlertTriangle,
  Edit2,
  Clock,
  Phone,
  MapPin,
  Users,
  Copy,
  ChevronDown,
  Filter,
  Check
} from 'lucide-react';
import {useDemo} from '@/lib/store';
import {usePreferences, t} from '@/lib/preferences';
import {smsReportKinds, type SmsIssue, validPhone} from '@/lib/sms';
import type {Report} from '@/lib/types';

export type SmsStatus = 'new' | 'verified' | 'rejected' | 'flagged';
export type ParseBadge = 'valid' | 'needs_review' | 'invalid' | 'duplicate';

export interface SmsMessage {
  id: string;
  rawText: string;
  receivedAt: string;
  senderPhone: string;
  issueCode?: string;
  kind?: Report['kind'];
  area?: string;
  people?: number;
  details?: string;
  contactPhone?: string;
  parseBadge: ParseBadge;
  parseError?: string;
  status: SmsStatus;
  verifiedAqCode?: string;
  isDuplicateOf?: string;
}

const DISTRICT_COORDS: Record<string, [number, number]> = {
  'Koyra, Khulna': [22.34, 89.30],
  'Dacope, Khulna': [22.57, 89.52],
  'Paikgacha, Khulna': [22.59, 89.33],
  'Shyamnagar, Satkhira': [22.33, 89.10],
  'Assasuni, Satkhira': [22.55, 89.17],
  'Kalapara, Patuakhali': [21.99, 90.24],
  'Galachipa, Patuakhali': [22.16, 90.43],
  'Patharghata, Barguna': [22.08, 89.97],
  'Char Fasson, Bhola': [22.18, 90.76],
  'Manpura, Bhola': [22.28, 90.97],
  'Mehendiganj, Barishal': [22.82, 90.54],
  'Hatiya, Noakhali': [22.27, 91.10],
  'Teknaf, Cox’s Bazar': [20.86, 92.30],
  'Chilmari, Kurigram': [25.56, 89.67]
};

const INITIAL_EXAMPLE_MESSAGES: SmsMessage[] = [
  {
    id: 'sms-001',
    rawText: 'AQ2|SHORTAGE|Koyra, Khulna|350|01711-XXXX01|Cyclone saline water entered freshwater pond. 2 days supply left.',
    receivedAt: '2026-11-10T10:45:00Z',
    senderPhone: '01711-XXXX01',
    issueCode: 'SHORTAGE',
    kind: 'shortage',
    area: 'Koyra, Khulna',
    people: 350,
    details: 'Cyclone saline water entered freshwater pond. 2 days supply left.',
    contactPhone: '01711-XXXX01',
    parseBadge: 'valid',
    status: 'new'
  },
  {
    id: 'sms-002',
    rawText: 'AQ2|PUMP|Shyamnagar, Satkhira|520|01822-XXXX02|Community deep tube well handle sheared and riser pipe cracked.',
    receivedAt: '2026-11-10T09:30:00Z',
    senderPhone: '01822-XXXX02',
    issueCode: 'PUMP',
    kind: 'broken_pump',
    area: 'Shyamnagar, Satkhira',
    people: 520,
    details: 'Community deep tube well handle sheared and riser pipe cracked.',
    contactPhone: '01822-XXXX02',
    parseBadge: 'valid',
    status: 'new'
  },
  {
    id: 'sms-003',
    rawText: 'AQ2|QUALITY|Dacope, Khulna|210|01933-XXXX03|Water smells sulfurous with red sediments; 14 children have diarrhea.',
    receivedAt: '2026-11-10T08:15:00Z',
    senderPhone: '01933-XXXX03',
    issueCode: 'QUALITY',
    kind: 'suspected_contamination',
    area: 'Dacope, Khulna',
    people: 210,
    details: 'Water smells sulfurous with red sediments; 14 children have diarrhea.',
    contactPhone: '01933-XXXX03',
    parseBadge: 'valid',
    status: 'new'
  },
  {
    id: 'sms-004',
    rawText: 'AQ2|SANITATION|Galachipa, Patuakhali|9500000|01644-XXXX04|Tidal surge flooded 8 latrines behind primary school.',
    receivedAt: '2026-11-10T07:50:00Z',
    senderPhone: '01644-XXXX04',
    issueCode: 'SANITATION',
    kind: 'sanitation_hygiene',
    area: 'Galachipa, Patuakhali',
    people: 9500000,
    details: 'Tidal surge flooded 8 latrines behind primary school.',
    contactPhone: '01644-XXXX04',
    parseBadge: 'needs_review',
    parseError: 'Extreme people count (9.5M exceeds local ward capacity). Requires manual correction.',
    status: 'new'
  },
  {
    id: 'sms-005',
    rawText: 'AQ2|OTHER|Patharghata, Barguna|430|01555-XXXX05|Culvert road washed out; water tanker unable to cross canal.',
    receivedAt: '2026-11-10T07:20:00Z',
    senderPhone: '01555-XXXX05',
    issueCode: 'OTHER',
    kind: 'other',
    area: 'Patharghata, Barguna',
    people: 430,
    details: 'Culvert road washed out; water tanker unable to cross canal.',
    contactPhone: '01555-XXXX05',
    parseBadge: 'valid',
    status: 'new'
  },
  {
    id: 'sms-006',
    rawText: 'HELP WATER PUMP BROKEN IN KOYRA VILLAGE NEAR RIVER EMBANKMENT URGENT',
    receivedAt: '2026-11-10T06:40:00Z',
    senderPhone: '01766-XXXX06',
    parseBadge: 'invalid',
    parseError: 'Malformed syntax: missing AQ2 pipe delimiters and structured fields.',
    status: 'new'
  },
  {
    id: 'sms-007',
    rawText: 'AQ2|SHORTAGE|Kalapara, Patuakhali||01877-XXXX07|Ward 4 shelter storage tank dry since morning.',
    receivedAt: '2026-11-10T06:10:00Z',
    senderPhone: '01877-XXXX07',
    issueCode: 'SHORTAGE',
    kind: 'shortage',
    area: 'Kalapara, Patuakhali',
    details: 'Ward 4 shelter storage tank dry since morning.',
    contactPhone: '01877-XXXX07',
    parseBadge: 'invalid',
    parseError: 'Missing mandatory field: people count is empty.',
    status: 'new'
  },
  {
    id: 'sms-008',
    rawText: 'AQ2|FLOODING|Char Fasson, Bhola|650|01988-XXXX08|High tide seawater overtopped embankment into water reservoir.',
    receivedAt: '2026-11-10T05:35:00Z',
    senderPhone: '01988-XXXX08',
    area: 'Char Fasson, Bhola',
    people: 650,
    details: 'High tide seawater overtopped embankment into water reservoir.',
    contactPhone: '01988-XXXX08',
    parseBadge: 'invalid',
    parseError: 'Unknown issue code "FLOODING". Must be PUMP, SHORTAGE, QUALITY, SANITATION, or OTHER.',
    status: 'new'
  },
  {
    id: 'sms-009',
    rawText: 'AQ2|PUMP|Shyamnagar, Satkhira|520|01822-XXXX02|Community deep tube well handle sheared and riser pipe cracked.',
    receivedAt: '2026-11-10T05:15:00Z',
    senderPhone: '01822-XXXX02',
    issueCode: 'PUMP',
    kind: 'broken_pump',
    area: 'Shyamnagar, Satkhira',
    people: 520,
    details: 'Community deep tube well handle sheared and riser pipe cracked.',
    contactPhone: '01822-XXXX02',
    parseBadge: 'duplicate',
    parseError: 'Duplicate report: identical raw text and phone number received earlier (sms-002).',
    isDuplicateOf: 'sms-002',
    status: 'new'
  },
  {
    id: 'sms-010',
    rawText: 'AQ2|SANITATION|Assasuni, Satkhira|180|01799-XXXX10|Community latrines overflowing into village pond.',
    receivedAt: '2026-11-10T04:50:00Z',
    senderPhone: '01799-XXXX10',
    issueCode: 'SANITATION',
    kind: 'sanitation_hygiene',
    area: 'Assasuni, Satkhira',
    people: 180,
    details: 'Community latrines overflowing into village pond.',
    contactPhone: '01799-XXXX10',
    parseBadge: 'valid',
    status: 'new'
  },
  {
    id: 'sms-011',
    rawText: 'AQ2|QUALITY|Hatiya, Noakhali|740|01311-XXXX11|Extreme salinity in solar desalination unit discharge.',
    receivedAt: '2026-11-10T04:10:00Z',
    senderPhone: '01311-XXXX11',
    issueCode: 'QUALITY',
    kind: 'suspected_contamination',
    area: 'Hatiya, Noakhali',
    people: 740,
    details: 'Extreme salinity in solar desalination unit discharge.',
    contactPhone: '01311-XXXX11',
    parseBadge: 'valid',
    status: 'new'
  },
  {
    id: 'sms-012',
    rawText: 'AQ2|PUMP|Mehendiganj, Barishal|290|01422-XXXX12|Handpump cylinder jammed by river silt after surge.',
    receivedAt: '2026-11-10T03:30:00Z',
    senderPhone: '01422-XXXX12',
    issueCode: 'PUMP',
    kind: 'broken_pump',
    area: 'Mehendiganj, Barishal',
    people: 290,
    details: 'Handpump cylinder jammed by river silt after surge.',
    contactPhone: '01422-XXXX12',
    parseBadge: 'valid',
    status: 'new'
  },
  {
    id: 'sms-013',
    rawText: 'AQ2|SHORTAGE|Teknaf, Cox’s Bazar|850|01833-XXXX13|Groundwater table dropped below suction limit; solar pump failing.',
    receivedAt: '2026-11-10T02:45:00Z',
    senderPhone: '01833-XXXX13',
    issueCode: 'SHORTAGE',
    kind: 'shortage',
    area: 'Teknaf, Cox’s Bazar',
    people: 850,
    details: 'Groundwater table dropped below suction limit; solar pump failing.',
    contactPhone: '01833-XXXX13',
    parseBadge: 'valid',
    status: 'new'
  },
  {
    id: 'sms-014',
    rawText: 'AQ2|OTHER|Chilmari, Kurigram|310|01944-XXXX14|River erosion reached community water platform perimeter.',
    receivedAt: '2026-11-10T01:15:00Z',
    senderPhone: '01944-XXXX14',
    issueCode: 'OTHER',
    kind: 'other',
    area: 'Chilmari, Kurigram',
    people: 310,
    details: 'River erosion reached community water platform perimeter.',
    contactPhone: '01944-XXXX14',
    parseBadge: 'valid',
    status: 'new'
  }
];

export function parseIncomingSms(raw: string, phone = '01700-XXXX99'): SmsMessage {
  const trimmed = raw.trim();
  const id = 'sms-' + Date.now();
  const receivedAt = new Date().toISOString();

  if (!trimmed.startsWith('AQ2|')) {
    return {
      id,
      rawText: trimmed,
      receivedAt,
      senderPhone: phone,
      parseBadge: 'invalid',
      parseError: 'Missing AQ2 protocol header. Format must be AQ2|ISSUE|AREA|PEOPLE|PHONE|DETAILS',
      status: 'new'
    };
  }

  const parts = trimmed.split('|');
  if (parts.length < 6) {
    return {
      id,
      rawText: trimmed,
      receivedAt,
      senderPhone: phone,
      parseBadge: 'invalid',
      parseError: 'Incomplete message: expected 6 pipe-delimited fields.',
      status: 'new'
    };
  }

  const [, issueRaw, area, peopleRaw, contactPhone, ...detailParts] = parts;
  const details = detailParts.join('|').trim();
  const issueCode = issueRaw.trim().toUpperCase() as SmsIssue;
  const people = Number(peopleRaw);

  const kind = smsReportKinds[issueCode];
  if (!kind) {
    return {
      id,
      rawText: trimmed,
      receivedAt,
      senderPhone: phone,
      area: area.trim(),
      people: isNaN(people) ? undefined : people,
      details,
      contactPhone: contactPhone.trim(),
      parseBadge: 'invalid',
      parseError: `Unknown issue code "${issueRaw}". Must be SHORTAGE, PUMP, QUALITY, SANITATION, or OTHER.`,
      status: 'new'
    };
  }

  if (!area.trim() || isNaN(people) || people <= 0) {
    return {
      id,
      rawText: trimmed,
      receivedAt,
      senderPhone: phone,
      issueCode,
      kind,
      area: area.trim(),
      people: isNaN(people) ? undefined : people,
      details,
      contactPhone: contactPhone.trim(),
      parseBadge: 'invalid',
      parseError: 'Missing mandatory area or invalid people count.',
      status: 'new'
    };
  }

  const isExcessive = people > 50000;
  return {
    id,
    rawText: trimmed,
    receivedAt,
    senderPhone: phone,
    issueCode,
    kind,
    area: area.trim(),
    people,
    details,
    contactPhone: contactPhone.trim(),
    parseBadge: isExcessive ? 'needs_review' : 'valid',
    parseError: isExcessive ? 'High people count. Confirm ward boundary before dispatch.' : undefined,
    status: 'new'
  };
}

export default function SmsInbox() {
  const {lang} = usePreferences();
  const tr = (en: string, bn: string) => t(lang, en, bn);
  const {add, update} = useDemo();

  const [messages, setMessages] = useState<SmsMessage[]>(INITIAL_EXAMPLE_MESSAGES);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{
    issueCode: SmsIssue;
    area: string;
    people: number;
    details: string;
    contactPhone: string;
  }>({
    issueCode: 'SHORTAGE',
    area: '',
    people: 100,
    details: '',
    contactPhone: ''
  });

  // Local storage persistence
  useEffect(() => {
    try {
      const stored = localStorage.getItem('aquarescue_officer_sms_v1');
      if (stored) {
        setMessages(JSON.parse(stored));
      }
    } catch {}
  }, []);

  const saveMessages = (updated: SmsMessage[]) => {
    setMessages(updated);
    try {
      localStorage.setItem('aquarescue_officer_sms_v1', JSON.stringify(updated));
    } catch {}
  };

  const handleVerify = (msg: SmsMessage) => {
    if (!msg.area || !msg.people || !msg.kind) return;

    const coords = DISTRICT_COORDS[msg.area] || [22.336, 89.103];
    const reportId = add({
      title: `SMS · ${msg.issueCode || 'Water emergency'}`,
      area: msg.area,
      kind: msg.kind,
      peopleAffected: msg.people,
      contactPhone: msg.contactPhone || msg.senderPhone,
      description: `[SOURCE: SMS] Location is approximate (area centre). No verified GPS. | অবস্থানটি আনুমানিক (এলাকার কেন্দ্র)। কোনো যাচাইকৃত জিপিএস নেই। | ${msg.details || ''}`,
      lat: coords[0],
      lng: coords[1]
    });

    update(reportId, 'verified');

    const updated = messages.map(m =>
      m.id === msg.id
        ? {
            ...m,
            status: 'verified' as SmsStatus,
            verifiedAqCode: reportId
          }
        : m
    );
    saveMessages(updated);
  };

  const handleReject = (id: string) => {
    const updated = messages.map(m => (m.id === id ? {...m, status: 'rejected' as SmsStatus} : m));
    saveMessages(updated);
  };

  const handleFlag = (id: string) => {
    const updated = messages.map(m => (m.id === id ? {...m, status: 'flagged' as SmsStatus} : m));
    saveMessages(updated);
  };

  const startEdit = (msg: SmsMessage) => {
    setEditingId(msg.id);
    setEditForm({
      issueCode: (msg.issueCode as SmsIssue) || 'SHORTAGE',
      area: msg.area || 'Koyra, Khulna',
      people: msg.people || 100,
      details: msg.details || '',
      contactPhone: msg.contactPhone || msg.senderPhone || '01711-XXXX00'
    });
  };

  const saveEdit = (id: string) => {
    const kind = smsReportKinds[editForm.issueCode] || 'other';
    const updated = messages.map(m => {
      if (m.id !== id) return m;
      return {
        ...m,
        issueCode: editForm.issueCode,
        kind,
        area: editForm.area,
        people: editForm.people,
        details: editForm.details,
        contactPhone: editForm.contactPhone,
        parseBadge: (editForm.people > 50000 ? 'needs_review' : 'valid') as ParseBadge,
        parseError: undefined
      };
    });
    saveMessages(updated);
    setEditingId(null);
  };

  const counts = useMemo(() => {
    const total = messages.length;
    const newCount = messages.filter(m => m.status === 'new').length;
    const verified = messages.filter(m => m.status === 'verified').length;
    const rejected = messages.filter(m => m.status === 'rejected').length;
    const flagged = messages.filter(m => m.status === 'flagged').length;
    return {total, newCount, verified, rejected, flagged};
  }, [messages]);

  const filtered = useMemo(() => {
    return messages.filter(m => {
      if (filterStatus !== 'all' && m.status !== filterStatus) return false;
      if (filterType !== 'all') {
        if (filterType === 'broken_pump' && m.kind !== 'broken_pump') return false;
        if (filterType === 'shortage' && m.kind !== 'shortage') return false;
        if (filterType === 'suspected_contamination' && m.kind !== 'suspected_contamination') return false;
        if (filterType === 'sanitation_hygiene' && m.kind !== 'sanitation_hygiene') return false;
        if (filterType === 'other' && m.kind !== 'other') return false;
      }
      return true;
    });
  }, [messages, filterStatus, filterType]);

  return (
    <section className="surface" style={{padding: '24px', marginBottom: '28px'}}>
      <div className="panel-head" style={{borderBottom: '1px solid var(--line)', paddingBottom: '16px', marginBottom: '20px'}}>
        <div>
          <div style={{display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap'}}>
            <span className="soft-pill" style={{background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: 600}}>
              <Inbox size={14} />
              <span>{tr('Incoming SMS Intake', 'ইনকামিং এসএমএস ইনটেক')}</span>
            </span>
            <span className="soft-pill" style={{background: 'var(--surface-2)', color: 'var(--muted)'}}>
              {tr('Example messages. No SMS gateway is connected.', 'নমুনা বার্তা। কোনো এসএমএস গেটওয়ে সংযুক্ত নেই।')}
            </span>
          </div>
          <h2 style={{fontSize: '22px', marginTop: '10px', marginBottom: '4px'}}>
            {tr('Officer SMS Verification Desk', 'কর্মকর্তা এসএমএস যাচাই ডেস্ক')}
          </h2>
          <p style={{fontSize: '13px', color: 'var(--muted)', margin: 0}}>
            {tr(
              'Offline community reporters send formatted SMS from standard phones. Review, verify and import them into active response records.',
              'অফলাইন কমিউনিটি সদস্যরা সাধারণ ফোন থেকে এসএমএস পাঠান। এখানে রিপোর্ট যাচাই করে সক্রিয় তালিকায় যুক্ত করুন।'
            )}
          </p>
        </div>
      </div>

      {/* Offline reporter note */}
      <div className="notice" style={{marginTop: '0', marginBottom: '20px'}}>
        <AlertTriangle size={18} />
        <span>
          <b>{tr('Field protocol:', 'মাঠপর্যায়ের প্রটোকল:')}</b>{' '}
          {tr(
            'Offline reporters do not open this site. They send the SMS format from any phone; an officer verifies it here.',
            'অফলাইন ব্যবহারকারীরা এই ওয়েবসাইট খোলেন না। তারা যেকোনো ফোন থেকে এসএমএস পাঠান; একজন কর্মকর্তা এখানে তা যাচাই করেন।'
          )}
        </span>
      </div>

      {/* Filter and Counter Strip */}
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '20px'}}>
        <div style={{display: 'flex', gap: '8px', flexWrap: 'wrap'}}>
          {[
            ['all', tr('All SMS', 'সব এসএমএস'), counts.total],
            ['new', tr('New', 'নতুন'), counts.newCount],
            ['verified', tr('Verified', 'যাচাইকৃত'), counts.verified],
            ['flagged', tr('Needs callback', 'কলব্যাক প্রয়োজন'), counts.flagged],
            ['rejected', tr('Rejected', 'বাতিল'), counts.rejected]
          ].map(([val, label, count]) => (
            <button
              key={String(val)}
              type="button"
              className={'small-btn ' + (filterStatus === val ? 'good' : '')}
              style={{
                borderRadius: '20px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: filterStatus === val ? 700 : 500,
                background: filterStatus === val ? 'var(--accent)' : 'var(--surface-2)',
                color: filterStatus === val ? 'var(--text-on-accent)' : 'var(--ink)',
                borderColor: filterStatus === val ? 'var(--accent)' : 'var(--line)'
              }}
              onClick={() => setFilterStatus(String(val))}
            >
              <span>{label}</span>
              <strong style={{marginLeft: '6px', opacity: 0.85}}>({count})</strong>
            </button>
          ))}
        </div>

        <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
          <Filter size={15} color="var(--muted)" />
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            style={{fontSize: '12px', padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--line)', background: 'var(--surface)'}}
            aria-label={tr('Filter by issue type', 'সমস্যার ধরন অনুযায়ী ফিল্টার')}
          >
            <option value="all">{tr('All issue types', 'সব ধরনের সমস্যা')}</option>
            <option value="broken_pump">{tr('Broken pump', 'নষ্ট পাম্প')}</option>
            <option value="shortage">{tr('Water shortage', 'পানির সংকট')}</option>
            <option value="suspected_contamination">{tr('Water quality', 'পানির মান')}</option>
            <option value="sanitation_hygiene">{tr('Sanitation', 'স্যানিটেশন')}</option>
            <option value="other">{tr('Other', 'অন্যান্য')}</option>
          </select>
        </div>
      </div>

      {/* Message Cards List */}
      <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
        {filtered.map(msg => {
          const isEditing = editingId === msg.id;

          let badgeColor = 'var(--accent)';
          let badgeBg = 'var(--accent-soft)';
          let badgeLabel = tr('Valid format', 'বৈধ ফরম্যাট');

          if (msg.parseBadge === 'invalid') {
            badgeColor = 'var(--danger)';
            badgeBg = 'var(--danger-bg)';
            badgeLabel = tr('Invalid format', 'অবৈধ ফরম্যাট');
          } else if (msg.parseBadge === 'needs_review') {
            badgeColor = 'var(--warning)';
            badgeBg = 'var(--warning-bg)';
            badgeLabel = tr('Needs review', 'পর্যালোচনা প্রয়োজন');
          } else if (msg.parseBadge === 'duplicate') {
            badgeColor = 'var(--muted)';
            badgeBg = 'var(--surface-2)';
            badgeLabel = tr('Possible duplicate', 'সম্ভাব্য ডুপ্লিকেট');
          }

          let statusTag = tr('Pending review', 'অপেক্ষমাণ');
          if (msg.status === 'verified') statusTag = tr('Verified ✓', 'যাচাইকৃত ✓');
          if (msg.status === 'rejected') statusTag = tr('Rejected ✕', 'বাতিল ✕');
          if (msg.status === 'flagged') statusTag = tr('Needs callback ⚑', 'কলব্যাক প্রয়োজন ⚑');

          return (
            <article
              key={msg.id}
              style={{
                border: '1px solid var(--line)',
                borderRadius: '10px',
                padding: '18px 20px',
                background: msg.status === 'verified' ? 'var(--surface-2)' : 'var(--surface)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}
            >
              {/* Card Header */}
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontWeight: 600,
                      background: badgeBg,
                      color: badgeColor
                    }}
                  >
                    {badgeLabel}
                  </span>
                  <span style={{fontSize: '11px', color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: '4px'}}>
                    <Clock size={13} />
                    <span>{new Date(msg.receivedAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</span>
                    <span>·</span>
                    <span>{new Date(msg.receivedAt).toLocaleDateString([], {month: 'short', day: 'numeric'})}</span>
                  </span>
                  <span style={{fontSize: '11px', color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: '4px'}}>
                    <Phone size={13} />
                    <span>{msg.senderPhone}</span>
                  </span>
                </div>

                <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                  <span
                    className={'status status-' + (msg.status === 'verified' ? 'verified' : msg.status === 'rejected' ? 'rejected' : 'pending')}
                    style={{fontSize: '11px'}}
                  >
                    {statusTag}
                  </span>
                  {msg.verifiedAqCode && (
                    <span style={{fontSize: '11px', fontWeight: 700, color: 'var(--accent)', background: 'var(--accent-soft)', padding: '2px 8px', borderRadius: '4px'}}>
                      {msg.verifiedAqCode}
                    </span>
                  )}
                </div>
              </div>

              {/* Raw SMS Text */}
              <div
                style={{
                  fontFamily: 'var(--font-mono), monospace',
                  fontSize: '12px',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--line)',
                  borderRadius: '6px',
                  padding: '10px 14px',
                  lineHeight: '1.5',
                  wordBreak: 'break-word',
                  color: 'var(--ink)'
                }}
              >
                {msg.rawText}
              </div>

              {msg.parseError && (
                <div style={{fontSize: '12px', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '6px'}}>
                  <AlertTriangle size={14} />
                  <span>{msg.parseError}</span>
                </div>
              )}

              {/* Parsed Fields Summary */}
              {!isEditing ? (
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', fontSize: '12px'}}>
                  <div>
                    <span style={{color: 'var(--muted)', fontSize: '10px', textTransform: 'uppercase'}}>{tr('Issue Type', 'সমস্যার ধরন')}:</span>
                    <strong style={{display: 'block', color: 'var(--ink)'}}>{msg.issueCode || '—'}</strong>
                  </div>
                  <div>
                    <span style={{color: 'var(--muted)', fontSize: '10px', textTransform: 'uppercase'}}>{tr('Location', 'এলাকা')}:</span>
                    <strong style={{display: 'block', color: 'var(--ink)'}}>{msg.area || '—'}</strong>
                  </div>
                  <div>
                    <span style={{color: 'var(--muted)', fontSize: '10px', textTransform: 'uppercase'}}>{tr('People Affected', 'আক্রান্ত জনসংখ্যা')}:</span>
                    <strong style={{display: 'block', color: 'var(--ink)'}}>{msg.people ? msg.people.toLocaleString() : '—'}</strong>
                  </div>
                  <div>
                    <span style={{color: 'var(--muted)', fontSize: '10px', textTransform: 'uppercase'}}>{tr('Details', 'বিবরণ')}:</span>
                    <span style={{display: 'block', color: 'var(--ink)'}}>{msg.details || '—'}</span>
                  </div>
                </div>
              ) : (
                /* Inline Editor */
                <div style={{background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: '8px', padding: '14px', display: 'grid', gap: '10px'}}>
                  <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px'}}>
                    <label style={{fontSize: '11px'}}>
                      {tr('Issue code', 'সমস্যার কোড')}:
                      <select
                        value={editForm.issueCode}
                        onChange={e => setEditForm({...editForm, issueCode: e.target.value as SmsIssue})}
                        style={{width: '100%', padding: '6px', fontSize: '12px', marginTop: '4px'}}
                      >
                        <option value="SHORTAGE">SHORTAGE</option>
                        <option value="PUMP">PUMP</option>
                        <option value="QUALITY">QUALITY</option>
                        <option value="SANITATION">SANITATION</option>
                        <option value="OTHER">OTHER</option>
                      </select>
                    </label>
                    <label style={{fontSize: '11px'}}>
                      {tr('Area / village', 'এলাকা / গ্রাম')}:
                      <input
                        type="text"
                        value={editForm.area}
                        onChange={e => setEditForm({...editForm, area: e.target.value})}
                        style={{width: '100%', padding: '6px', fontSize: '12px', marginTop: '4px'}}
                      />
                    </label>
                    <label style={{fontSize: '11px'}}>
                      {tr('People affected', 'আক্রান্ত মানুষ')}:
                      <input
                        type="number"
                        value={editForm.people}
                        onChange={e => setEditForm({...editForm, people: Number(e.target.value)})}
                        style={{width: '100%', padding: '6px', fontSize: '12px', marginTop: '4px'}}
                      />
                    </label>
                    <label style={{fontSize: '11px'}}>
                      {tr('Contact phone', 'মোবাইল নম্বর')}:
                      <input
                        type="tel"
                        value={editForm.contactPhone}
                        onChange={e => setEditForm({...editForm, contactPhone: e.target.value})}
                        style={{width: '100%', padding: '6px', fontSize: '12px', marginTop: '4px'}}
                      />
                    </label>
                  </div>
                  <label style={{fontSize: '11px'}}>
                    {tr('Details', 'বিবরণ')}:
                    <input
                      type="text"
                      value={editForm.details}
                      onChange={e => setEditForm({...editForm, details: e.target.value})}
                      style={{width: '100%', padding: '6px', fontSize: '12px', marginTop: '4px'}}
                    />
                  </label>
                  <div style={{display: 'flex', gap: '8px', justifyContent: 'flex-end'}}>
                    <button type="button" className="small-btn" onClick={() => setEditingId(null)}>
                      {tr('Cancel', 'বাতিল')}
                    </button>
                    <button type="button" className="small-btn good" onClick={() => saveEdit(msg.id)}>
                      <Check size={13} />
                      <span>{tr('Save parsed fields', 'তথ্য সংরক্ষণ করুন')}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Card Footer Note and Actions */}
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderTop: '1px solid var(--line)', paddingTop: '12px'}}>
                <span style={{fontSize: '11px', color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: '4px'}}>
                  <MapPin size={13} color="var(--accent)" />
                  <span>{tr('No verified GPS. Area centroid used on map.', 'কোনো যাচাইকৃত জিপিএস নেই। মানচিত্রে সেন্ট্রয়েড ব্যবহৃত।')}</span>
                </span>

                <div style={{display: 'flex', gap: '8px', flexWrap: 'wrap'}}>
                  {!isEditing && (msg.parseBadge === 'invalid' || msg.parseBadge === 'needs_review') && (
                    <button
                      type="button"
                      className="small-btn"
                      onClick={() => startEdit(msg)}
                      style={{fontSize: '11px'}}
                    >
                      <Edit2 size={13} />
                      <span>{tr('Edit fields', 'তথ্য সংশোধন')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="small-btn"
                    onClick={() => handleFlag(msg.id)}
                    style={{fontSize: '11px', color: msg.status === 'flagged' ? 'var(--warning)' : undefined}}
                  >
                    <Flag size={13} />
                    <span>{tr('Needs callback', 'কলব্যাক প্রয়োজন')}</span>
                  </button>

                  <button
                    type="button"
                    className="small-btn"
                    onClick={() => handleReject(msg.id)}
                    style={{fontSize: '11px', color: msg.status === 'rejected' ? 'var(--danger)' : undefined}}
                  >
                    <XCircle size={13} />
                    <span>{tr('Reject', 'বাতিল করুন')}</span>
                  </button>

                  <button
                    type="button"
                    className="small-btn good"
                    disabled={msg.parseBadge === 'invalid' || msg.status === 'verified'}
                    onClick={() => handleVerify(msg)}
                    style={{
                      fontSize: '11px',
                      background: msg.status === 'verified' ? 'var(--success-bg)' : undefined,
                      borderColor: msg.status === 'verified' ? 'var(--success)' : undefined
                    }}
                  >
                    <CheckCircle2 size={13} />
                    <span>{msg.status === 'verified' ? tr('Verified ✓', 'যাচাইকৃত ✓') : tr('Verify & Import', 'যাচাই ও যুক্ত করুন')}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
