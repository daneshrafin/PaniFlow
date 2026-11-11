'use client';

import {useEffect, useState, useRef} from 'react';
import {usePathname} from 'next/navigation';

export function WaterFlow() {
  const path = usePathname();
  const [reduceMotion, setReduceMotion] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const isFirstMount = useRef(true);
  const containerRef = useRef<HTMLDivElement>(null);

  // Read OS prefers-reduced-motion setting
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduceMotion(mq.matches);
    const on = () => setReduceMotion(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // Tab visibility pause management
  useEffect(() => {
    function handleVisibility() {
      if (!containerRef.current) return;
      if (document.hidden) {
        containerRef.current.setAttribute('data-flow-paused', 'true');
      } else {
        containerRef.current.removeAttribute('data-flow-paused');
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Water-line route transition (450ms, no flash on first mount)
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (reduceMotion) return;

    setTransitioning(true);
    const timer = setTimeout(() => {
      setTransitioning(false);
    }, 280);
    return () => clearTimeout(timer);
  }, [path, reduceMotion]);

  // Scroll reveal observer for cards, stats and surfaces
  useEffect(() => {
    if (reduceMotion) return;

    const elements = document.querySelectorAll(
      '.surface, .guide-card, .metric, .stat-band, .role-choice, .category-card, .result-metric'
    );
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('flow-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      {threshold: 0.08, rootMargin: '0px 0px -40px 0px'}
    );

    elements.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [path, reduceMotion]);

  return (
    <>
      {/* Route wipe transition overlay */}
      <div
        className={'route-water-wipe ' + (transitioning ? 'wiping transitioning' : '')}
        aria-hidden="true"
      />

      {/* Page-wide calm flowing background water layer (solid thin wave lines, z-index below content, pointer-events none) */}
      <div
        ref={containerRef}
        className="water-background-flow"
        aria-hidden="true"
      >
        <svg
          className="water-wave-layer layer-1"
          viewBox="0 0 1440 280"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M-1440,90 C-1320,55.0 -1200,55.0 -1080,90.0 C-960,125.0 -840,125.0 -720,90.0 C-600,55.0 -480,55.0 -360,90.0 C-240,125.0 -120,125.0 0,90.0 C120,55.0 240,55.0 360,90.0 C480,125.0 600,125.0 720,90.0 C840,55.0 960,55.0 1080,90.0 C1200,125.0 1320,125.0 1440,90.0 C1560,55.0 1680,55.0 1800,90.0 C1920,125.0 2040,125.0 2160,90.0 C2280,55.0 2400,55.0 2520,90.0 C2640,125.0 2760,125.0 2880,90.0"
            stroke="var(--tide-3)"
            strokeWidth="1.25"
          />
        </svg>

        <svg
          className="water-wave-layer layer-2"
          viewBox="0 0 1440 280"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M-1440,160 C-1360,117.5 -1280,117.5 -1200,160.0 C-1120,202.5 -1040,202.5 -960,160.0 C-880,117.5 -800,117.5 -720,160.0 C-640,202.5 -560,202.5 -480,160.0 C-400,117.5 -320,117.5 -240,160.0 C-160,202.5 -80,202.5 0,160.0 C80,117.5 160,117.5 240,160.0 C320,202.5 400,202.5 480,160.0 C560,117.5 640,117.5 720,160.0 C800,202.5 880,202.5 960,160.0 C1040,117.5 1120,117.5 1200,160.0 C1280,202.5 1360,202.5 1440,160.0 C1520,117.5 1600,117.5 1680,160.0 C1760,202.5 1840,202.5 1920,160.0 C2000,117.5 2080,117.5 2160,160.0 C2240,202.5 2320,202.5 2400,160.0 C2480,117.5 2560,117.5 2640,160.0 C2720,202.5 2800,202.5 2880,160.0"
            stroke="var(--tide-2)"
            strokeWidth="1.5"
          />
        </svg>

        <svg
          className="water-wave-layer layer-3"
          viewBox="0 0 1440 280"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M-1440,230 C-1320,200.0 -1200,200.0 -1080,230.0 C-960,260.0 -840,260.0 -720,230.0 C-600,200.0 -480,200.0 -360,230.0 C-240,260.0 -120,260.0 0,230.0 C120,200.0 240,200.0 360,230.0 C480,260.0 600,260.0 720,230.0 C840,200.0 960,200.0 1080,230.0 C1200,260.0 1320,260.0 1440,230.0 C1560,200.0 1680,200.0 1800,230.0 C1920,260.0 2040,260.0 2160,230.0 C2280,200.0 2400,200.0 2520,230.0 C2640,260.0 2760,260.0 2880,230.0"
            stroke="var(--tide-3)"
            strokeWidth="1.25"
          />
        </svg>
      </div>
    </>
  );
}
