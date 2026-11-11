'use client';

import {useState} from 'react';
import Link from 'next/link';
import UiText from '@/components/UiText';
import SmsInbox, {parseIncomingSms} from '@/components/SmsInbox';
import {encodeSms, parseSms, validPhone, smsReportKinds, type SmsIssue} from '@/lib/sms';
import {useDemo} from '@/lib/store';
import {usePreferences, t} from '@/lib/preferences';
import {ChevronDown, ChevronUp, AlertTriangle, ShieldCheck} from 'lucide-react';

const issues: {value: SmsIssue; en: string; bn: string}[] = [
  {value: 'SHORTAGE', en: 'Water shortage', bn: 'পানির সংকট'},
  {value: 'PUMP', en: 'Broken pump', bn: 'নষ্ট পাম্প'},
  {value: 'QUALITY', en: 'Water quality concern', bn: 'পানির মান নিয়ে উদ্বেগ'},
  {value: 'SANITATION', en: 'Sanitation / hygiene problem', bn: 'স্যানিটেশন / স্বাস্থ্যবিধির সমস্যা'},
  {value: 'OTHER', en: 'Other', bn: 'অন্যান্য'}
];

export default function SmsPage() {
  const {lang, mode} = usePreferences();
  const bn = lang === 'bn';
  const tr = (en: string, bnStr: string) => t(lang, en, bnStr);
  const isResponder = mode === 'responder';
  const {add, update} = useDemo();

  const [area, setArea] = useState('');
  const [phone, setPhone] = useState('');
  const [issue, setIssue] = useState<SmsIssue>('SHORTAGE');
  const [people, setPeople] = useState(100);
  const [details, setDetails] = useState('');
  const [incoming, setIncoming] = useState('');
  const [result, setResult] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);

  const valid = area.trim().length >= 2 && Number.isSafeInteger(people) && people >= 0 && people <= 1000000 && validPhone(phone);
  const sms = valid ? encodeSms({area, issue, people, details, contactPhone: phone}) : '';

  function importMessage() {
    try {
      const r = parseSms(incoming);
      // Mask contact phone
      const rawPhone = r.contactPhone || '';
      const maskedPhone = rawPhone.length >= 7 
        ? rawPhone.slice(0, 4) + 'XX-XXX' + rawPhone.slice(-3)
        : '017XX-XXXXXX';

      // Append to officer SMS localStorage queue ONLY (do NOT create incident report yet)
      const stored = localStorage.getItem('aquarescue_officer_sms_v1');
      const existing = stored ? JSON.parse(stored) : [];
      const newMsg = parseIncomingSms(incoming, maskedPhone);
      const updated = [newMsg, ...existing];
      localStorage.setItem('aquarescue_officer_sms_v1', JSON.stringify(updated));

      // Notify mounted inbox component via events
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sms_inbox_updated', {detail: updated}));
        window.dispatchEvent(new Event('storage'));
      }

      setResult(`Message added to offline SMS triage queue (ID: ${newMsg.id}). Review and verify it in the desk below.`);
      setIncoming('');
    } catch (e) {
      setResult(e instanceof Error ? e.message : 'Invalid SMS');
    }
  }

  return (
    <main className="container" style={{padding: '42px 18px', maxWidth: 1050, margin: 'auto'}}>
      <p className="eyebrow"><UiText en={'LOW-CONNECTIVITY REPORTING'} /></p>
      <h1 className="page-title">
        <UiText en={bn ? 'SMS দিয়ে পানি ও স্যানিটেশনের সমস্যা জানান' : 'SMS Water & Sanitation Desk'} />
      </h1>
      <p className="page-subtitle">
        <UiText
          en={
            bn
              ? 'ইন্টারনেট না থাকলেও সাধারণ ফোনে SMS ফরম্যাট লিখে পাঠানো যায়। এই ওয়েবসাইট নিজে সরাসরি SMS পাঠায় বা গ্রহণ করে না।'
              : 'Prepare and review compact text messages for ordinary mobile phones. This website does not send or receive SMS automatically.'
          }
        />
      </p>

      {/* Protocol clarity notice */}
      <div className="notice" style={{marginTop: '16px', marginBottom: '24px'}}>
        <AlertTriangle size={18} />
        <span>
          <b><UiText en={bn ? 'অফলাইন নির্দেশিকা:' : 'Offline protocol:'} /></b>{' '}
          <UiText
            en={
              bn
                ? 'অফলাইন ব্যবহারকারীরা এই ওয়েবসাইট খোলেন না। তারা যেকোনো ফোন থেকে এসএমএস পাঠান; একজন কর্মকর্তা এখানে তা যাচাই করেন।'
                : 'Offline reporters do not open this site. They send the SMS format from any phone; an officer verifies it here.'
            }
          />
        </span>
      </div>

      {/* A2.a: In Help others (responder) mode, TOP of /sms shows Officer SMS Inbox */}
      {isResponder && <SmsInbox />}

      {/* A2.e: NGO SMS Intake box (for responders to paste raw SMS text) */}
      {isResponder && (
        <div className="surface" style={{padding: 24, marginTop: 24}}>
          <h2><UiText en={bn ? 'ম্যানুয়াল SMS ইনটেক' : 'Manual SMS Intake Paste'} /></h2>
          <p>
            <UiText
              en={
                bn
                  ? 'কোনো কর্মকর্তা ফোনে প্রাপ্ত SMS এখানে পেস্ট করে সরাসরি ইনবক্সে ও রিপোর্টে রূপান্তর করতে পারেন।'
                  : 'A responder can paste a received SMS here to add it to the officer inbox and create an unverified local report.'
              }
            />
          </p>
          <label className="field">
            <UiText en={bn ? 'প্রাপ্ত SMS পেস্ট করুন' : 'Paste received SMS'} />
            <textarea
              rows={3}
              value={incoming}
              onChange={e => setIncoming(e.target.value)}
              placeholder="AQ2|SANITATION|Koyra, Khulna|80|01XXXXXXXXX|Handwashing tap broken"
            />
          </label>
          <button type="button" className="btn btn-primary" onClick={importMessage}>
            <UiText en={bn ? 'রিপোর্টে যোগ করুন' : 'Import to reports'} />
          </button>
          {result && <p role="status" style={{marginTop: 12}}>{result}</p>}
          <p className="field-hint">
            <UiText
              en={
                'Imported SMS has no verified GPS. A placeholder map point is used for the local prototype; never dispatch based on it. Treat all SMS reports as unverified.'
              }
            />
          </p>
        </div>
      )}

      {/* Community Compose SMS Section (Always visible in Community mode; Collapsible in Responder mode) */}
      <div className="surface" style={{padding: 24, marginTop: 24}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px'}}>
          <div>
            <h2 style={{margin: 0}}><UiText en={bn ? 'SMS তৈরি করুন' : 'Compose SMS'} /></h2>
            <p style={{fontSize: '13px', color: 'var(--muted)', marginTop: '4px', marginBottom: 0}}>
              <UiText en={'Format: AQ2|ISSUE|AREA|PEOPLE|PHONE|DETAILS'} />
            </p>
          </div>
          {isResponder && (
            <button
              type="button"
              className="small-btn"
              onClick={() => setComposeOpen(p => !p)}
              style={{display: 'inline-flex', alignItems: 'center', gap: '6px'}}
            >
              <span>{composeOpen ? tr('Hide composer', 'কম্পোজার লুকান') : tr('Show composer', 'কম্পোজার খুলুন')}</span>
              {composeOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
        </div>

        {(!isResponder || composeOpen) && (
          <div style={{marginTop: '20px'}}>
            <div className="field-grid">
              <label className="field">
                <UiText en={bn ? 'গ্রাম / ওয়ার্ড' : 'Village / ward'} />
                <input value={area} maxLength={70} onChange={e => setArea(e.target.value)} placeholder="Koyra, Khulna" />
              </label>
              <label className="field">
                <UiText en={bn ? 'সমস্যা' : 'Issue'} />
                <select value={issue} onChange={e => setIssue(e.target.value as SmsIssue)}>
                  {issues.map(i => (
                    <option key={i.value} value={i.value}>
                      {bn ? i.bn : i.en}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <UiText en={bn ? 'আক্রান্ত মানুষের সংখ্যা' : 'People affected'} />
                <input type="number" min="0" max="1000000" value={people} onChange={e => setPeople(Number(e.target.value))} />
              </label>
              <label className="field">
                <UiText en={bn ? 'যোগাযোগের মোবাইল নম্বর *' : 'Contact mobile number *'} />
                <input
                  type="tel"
                  required
                  inputMode="tel"
                  placeholder="01XXXXXXXXX"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                />
                <small><UiText en={bn ? 'SMS পাঠানোর জন্য নম্বর বাধ্যতামূলক' : 'Required to compose SMS; not public'} /></small>
              </label>
              <label className="field">
                <UiText en={bn ? 'সংক্ষিপ্ত বিবরণ' : 'Short details'} />
                <input maxLength={180} value={details} onChange={e => setDetails(e.target.value)} placeholder="No drinking water for 2 days" />
              </label>
            </div>

            <label className="field">
              <UiText en={bn ? 'SMS বার্তা' : 'SMS text'} />
              <textarea readOnly rows={3} value={sms} placeholder="Fill in the area first" />
            </label>
            <p className="field-hint">
              <UiText en={'SMS length: '} />
              {sms.length}
              <UiText en={' characters. Bengali text or long messages may require multiple SMS segments.'} />
            </p>

            <div className="button-row">
              <button className="btn btn-primary" type="button" disabled={!sms} onClick={() => navigator.clipboard.writeText(sms)}>
                <UiText en={bn ? 'SMS কপি করুন' : 'Copy SMS'} />
              </button>
              <a
                className="btn btn-outline"
                href={sms ? 'sms:?body=' + encodeURIComponent(sms) : '#'}
                aria-disabled={!sms}
                onClick={e => {
                  if (!sms) e.preventDefault();
                }}
              >
                <UiText en={bn ? 'ফোনের SMS অ্যাপ খুলুন' : 'Open SMS app'} />
              </a>
            </div>

            <p className="field-hint" style={{marginTop: '16px'}}>
              <UiText
                en={
                  'No receiving phone number is configured. The sender contact number in the SMS is not a destination. Opening the SMS app does not deliver a report to Pani Flow. An authorized NGO must provide a real intake number.'
                }
              />
            </p>
          </div>
        )}
      </div>

      <div className="notice" style={{marginTop: 20}}>
        <UiText
          en={
            '⚠️ This is a prototype system, not an active emergency service. Do not send reports to an unverified number. For urgent help, use official emergency channels. '
          }
        />
        <Link href="/emergency"><UiText en={'Emergency contacts'} /></Link>
      </div>
    </main>
  );
}
