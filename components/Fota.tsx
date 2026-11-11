'use client';

import UiText from '@/components/UiText';
import {useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {X, RotateCcw, ArrowUp, Bot} from 'lucide-react';
import {usePreferences, t} from '@/lib/preferences';
import {useDemo} from '@/lib/store';
import {useDemoCoordination} from '@/lib/useDemoCoordination';
import {answerFota, type FotaAnswer} from '@/lib/fota';

type Message = {who: 'user' | 'bot'; text: string; answer?: FotaAnswer};

export default function Fota() {
  const {lang} = usePreferences();
  const tr = (en: string, bn: string) => t(lang, en, bn);
  const route = usePathname();
  const {reports} = useDemo();
  const {cases} = useDemoCoordination();

  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [reference, setReference] = useState<string>();
  const [shrunk, setShrunk] = useState(false);

  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const launch = useRef<HTMLButtonElement>(null);

  // Shrink button while scrolling, when inputs are focused, or when overlapping primary controls
  useEffect(() => {
    function checkOverlapAndScroll() {
      // Always shrink when user has scrolled down
      if (window.scrollY > 15) {
        setShrunk(true);
        return;
      }

      // Check if button overlaps hero meter card, inputs or primary controls
      if (launch.current) {
        const rect = launch.current.getBoundingClientRect();

        // 1. Check Hero Meter Card specifically
        const meterCard = document.querySelector('.hero-meter-card');
        if (meterCard) {
          const mRect = meterCard.getBoundingClientRect();
          const overlaps = !(
            rect.right < mRect.left ||
            rect.left > mRect.right ||
            rect.bottom < mRect.top ||
            rect.top > mRect.bottom
          );
          if (overlaps) {
            setShrunk(true);
            return;
          }
        }

        // 2. Check form controls and buttons
        const controls = Array.from(document.querySelectorAll('input, select, textarea, button.btn-primary, .action-table'));
        for (const el of controls) {
          if (el === launch.current) continue;
          const cRect = el.getBoundingClientRect();
          if (
            cRect.width > 0 && cRect.height > 0 &&
            !(rect.right < cRect.left || rect.left > cRect.right || rect.bottom < cRect.top || rect.top > cRect.bottom)
          ) {
            setShrunk(true);
            return;
          }
        }
      }

      setShrunk(false);
    }

    function handleFocusIn(e: FocusEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        if (!dialog.current?.contains(target)) {
          setShrunk(true);
        }
      }
    }

    function handleFocusOut() {
      checkOverlapAndScroll();
    }

    window.addEventListener('scroll', checkOverlapAndScroll, {passive: true});
    window.addEventListener('resize', checkOverlapAndScroll, {passive: true});
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    const timer = setTimeout(checkOverlapAndScroll, 200);

    return () => {
      window.removeEventListener('scroll', checkOverlapAndScroll);
      window.removeEventListener('resize', checkOverlapAndScroll);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      clearTimeout(timer);
    };
  }, [route]);

  useEffect(() => {
    if (open) {
      if (!dialog.current?.open) dialog.current?.show();
      input.current?.focus();
      body.current?.scrollTo({top: body.current.scrollHeight});
    } else {
      if (dialog.current?.open) dialog.current?.close();
    }
  }, [open, messages]);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        launch.current?.focus();
      }
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);

  useEffect(() => {
    setMessages([]);
    setReference(undefined);
  }, [lang]);

  function ask(question: string) {
    const q = question.trim().slice(0, 250);
    if (!q) return;
    const answer = answerFota(q, {lang, route, reports, cases, reference});
    if (answer.reference) setReference(answer.reference);
    setMessages(old => [
      ...old.slice(-16),
      {who: 'user', text: q},
      {who: 'bot', text: answer.text, answer}
    ]);
    setValue('');
  }

  const topics = [
    tr('Help on this page', 'এখানে কী করব'),
    tr('Track a report', 'রিপোর্টের অবস্থা'),
    tr('Claim a case', 'দায়িত্ব গ্রহণ'),
    tr('Task progress', 'কাজের অগ্রগতি'),
    tr('Estimate costs', 'খরচের হিসাব')
  ];

  return (
    <>
      <button
        ref={launch}
        type="button"
        className={'fota-launch ' + (shrunk && !open ? 'fota-shrunk' : '')}
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        aria-controls="fota-panel"
        aria-label={tr('FOTA Assistant', 'FOTA সহকারী')}
        title={tr('FOTA Assistant', 'FOTA সহকারী')}
      >
        <Bot size={19} className="fota-bot-icon" />
        <span className="fota-label">
          {open ? tr('Close assistant', 'সহকারী বন্ধ করুন') : tr('FOTA Assistant', 'FOTA সহকারী')}
        </span>
      </button>

      {open && (
        <dialog
          ref={dialog}
          onCancel={() => {
            setOpen(false);
            launch.current?.focus();
          }}
          id="fota-panel"
          className="fota-panel"
          aria-label={tr('FOTA guided assistant', 'FOTA সহকারী')}
        >
          <header className="fota-head">
            <div>
              <strong>
                <UiText en="FOTA Assistant" />
              </strong>
              <small>
                <UiText en={tr('Works offline · guided answers', 'অফলাইনে কাজ করে · নির্দেশিত উত্তর')} />
              </small>
            </div>
            <div>
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setReference(undefined);
                  input.current?.focus();
                }}
                aria-label={tr('Clear conversation', 'কথোপকথন মুছুন')}
                title={tr('Start again', 'আবার শুরু')}
              >
                <RotateCcw size={17} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  launch.current?.focus();
                }}
                aria-label={tr('Close FOTA', 'FOTA বন্ধ করুন')}
              >
                <X size={19} />
              </button>
            </div>
          </header>

          <div className="fota-body" ref={body}>
            <div className="fota-msg">
              <UiText
                en={tr(
                  'Hi, I’m FOTA. Tell me what you want to do, or paste an AQ report ID. I can explain the next step using your records.',
                  'আমি FOTA। কী করতে চান বলুন অথবা AQ রিপোর্ট নম্বর দিন। আপনার রিপোর্ট দেখে পরবর্তী ধাপ বুঝিয়ে দিতে পারি।'
                )}
              />
            </div>

            <div role="log" aria-live="polite" aria-relevant="additions">
              {messages.map((m, i) => (
                <div className={'fota-msg ' + (m.who === 'user' ? 'user' : '')} key={i}>
                  <p>
                    <UiText en={m.text} />
                  </p>
                  {m.answer?.steps && (
                    <ol>
                      {m.answer.steps.map(step => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  )}
                  {m.answer?.links.map(l => (
                    <Link
                      className="fota-link"
                      key={l.href}
                      href={l.href}
                      onClick={() => setOpen(false)}
                    >
                      <UiText en={l.label} />
                      <UiText en=" →" />
                    </Link>
                  ))}
                </div>
              ))}
            </div>

            <div className="fota-quick">
              {topics.map(label => (
                <button type="button" key={label} onClick={() => ask(label)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <form
            className="fota-controls"
            onSubmit={e => {
              e.preventDefault();
              ask(value);
            }}
          >
            <input
              ref={input}
              value={value}
              onChange={e => setValue(e.target.value)}
              maxLength={250}
              aria-label={tr('Ask FOTA', 'FOTA-কে জিজ্ঞেস করুন')}
              placeholder={tr('Ask here, or try AQ-101…', 'প্রশ্ন বা AQ-101 লিখুন…')}
            />
            <button
              type="submit"
              disabled={!value.trim()}
              aria-label={tr('Send question', 'প্রশ্ন পাঠান')}
            >
              <ArrowUp size={20} />
            </button>
          </form>
        </dialog>
      )}
    </>
  );
}
