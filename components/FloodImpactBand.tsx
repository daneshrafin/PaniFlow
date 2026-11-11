'use client';

import {useEffect, useRef, useState} from 'react';
import {Users, Home, Heart, Bath, Droplets, HeartHandshake} from 'lucide-react';
import {usePreferences, t} from '@/lib/preferences';
import {
  floodHeroFact,
  floodAssistanceFact,
  floodSubFacts,
  floodContextLine,
  floodSourceInfo,
  type FloodFactItem
} from '@/lib/floodFacts';

const iconMap = {
  Users,
  Home,
  Heart,
  Bath,
  Droplets,
  HeartHandshake
};

function formatBanglaNumber(n: number): string {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return n.toLocaleString('en-US').replace(/\d/g, d => bnDigits[Number(d)]);
}

export default function FloodImpactBand() {
  const {lang} = usePreferences();
  const tr = (en: string, bn: string) => t(lang, en, bn);

  const containerRef = useRef<HTMLDivElement>(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [progress, setProgress] = useState(1); // default 1 for static/SSR fallback
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);

    // Check prefers-reduced-motion
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setHasAnimated(true);
      setProgress(1);
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          setProgress(0);

          const startTime = performance.now();
          const duration = 1400; // ms

          const tick = (now: number) => {
            const elapsed = now - startTime;
            const p = Math.min(1, elapsed / duration);
            // Cubic ease-out
            const eased = 1 - Math.pow(1 - p, 3);
            setProgress(eased);

            if (p < 1) {
              requestAnimationFrame(tick);
            } else {
              setProgress(1);
            }
          };

          requestAnimationFrame(tick);
        }
      },
      {threshold: 0.15}
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [hasAnimated]);

  // Compute displayed numbers based on animation progress
  const renderValue = (fact: FloodFactItem, isHero = false) => {
    // If not client yet or completed, return final pre-rendered text
    if (!isClient || progress >= 1) {
      return lang === 'bn' ? fact.displayValueBn : fact.displayValueEn;
    }

    if (isHero) {
      // 1.28 million count up
      const cur = +(1.28 * progress).toFixed(2);
      if (lang === 'bn') {
        const curLakh = (12.8 * progress).toFixed(1);
        return `${formatBanglaNumber(Number(curLakh))} লাখ`;
      }
      return `${cur} million`;
    }

    // Integer count up
    const curVal = Math.round(fact.value * progress);
    return lang === 'bn' ? formatBanglaNumber(curVal) : curVal.toLocaleString('en-US');
  };

  const HeroIcon = iconMap[floodHeroFact.iconName || 'Users'];
  const AssistanceIcon = iconMap[floodAssistanceFact.iconName || 'HeartHandshake'];

  return (
    <div
      ref={containerRef}
      className={`flood-impact-band ${hasAnimated ? 'is-animated' : ''}`}
      aria-label={tr('Flood impact facts 2026', 'বন্যা পরিস্থিতি ২০২৬-এর তথ্য')}
    >
      {/* Background SVG Wave that draws slowly */}
      <div className="flood-wave-canvas" aria-hidden="true">
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="flood-wave-svg">
          <path
            d="M0,65 C250,110 500,20 750,75 C950,115 1100,35 1200,60"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.5"
            strokeOpacity="0.3"
            className="flood-wave-path"
          />
        </svg>
      </div>

      {/* Hero Card: 1.28 Million People Affected */}
      <article
        className="flood-hero-card"
        data-count={floodHeroFact.value}
        aria-label={`${floodHeroFact.displayValueEn} ${floodHeroFact.labelEn}`}
      >
        <div className="flood-hero-icon-wrap" aria-hidden="true">
          <HeroIcon size={26} />
        </div>
        <div className="flood-hero-body">
          <strong className="flood-hero-number" aria-label={lang === 'bn' ? floodHeroFact.displayValueBn : floodHeroFact.displayValueEn}>
            {renderValue(floodHeroFact, true)}
          </strong>
          <span className="flood-hero-label">
            {tr(floodHeroFact.labelEn, floodHeroFact.labelBn)}
          </span>
        </div>
      </article>

      {/* Wide Strip: 436,000 people estimated to need assistance */}
      <article
        className="flood-assistance-strip"
        data-count={floodAssistanceFact.value}
        aria-label={`${floodAssistanceFact.displayValueEn} ${floodAssistanceFact.labelEn}`}
      >
        <div className="flood-strip-left">
          <span className="flood-strip-icon" aria-hidden="true">
            <AssistanceIcon size={20} />
          </span>
          <strong
            className="flood-strip-number"
            aria-label={lang === 'bn' ? floodAssistanceFact.displayValueBn : floodAssistanceFact.displayValueEn}
          >
            {renderValue(floodAssistanceFact, false)}
          </strong>
          <span className="flood-strip-label">
            {tr(floodAssistanceFact.labelEn, floodAssistanceFact.labelBn)}
          </span>
        </div>
        <span className="flood-strip-source">
          ({tr(floodAssistanceFact.sourceEn || '', floodAssistanceFact.sourceBn || '')})
        </span>
      </article>

      {/* 4-Item Grid of Sub-Facts */}
      <div className="flood-subfacts-grid">
        {floodSubFacts.map((fact, idx) => {
          const Icon = iconMap[fact.iconName || 'Droplets'];
          return (
            <article
              key={fact.id}
              className="flood-subfact-card"
              style={{animationDelay: `${idx * 90}ms`}}
              data-count={fact.value}
              aria-label={`${fact.displayValueEn} ${fact.labelEn}`}
            >
              <div className="flood-subfact-top">
                <span className="flood-subfact-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <strong className="flood-subfact-number" aria-label={lang === 'bn' ? fact.displayValueBn : fact.displayValueEn}>
                  {renderValue(fact, false)}
                </strong>
              </div>
              <p className="flood-subfact-label" title={tr(fact.labelEn, fact.labelBn)}>
                {tr(fact.labelEn, fact.labelBn)}
              </p>
            </article>
          );
        })}
      </div>

      {/* Single source citation line beneath the band */}
      <footer className="flood-source-line">
        <a href={floodSourceInfo.url} target="_blank" rel="noreferrer">
          {tr(floodSourceInfo.textEn, floodSourceInfo.textBn)}: {tr(floodContextLine.en, floodContextLine.bn)} ↗
        </a>
      </footer>
    </div>
  );
}
