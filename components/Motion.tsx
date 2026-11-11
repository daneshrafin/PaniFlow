'use client';

import {createContext, useContext, useEffect, useState} from 'react';

const MotionContext = createContext({
  reducedMotion: false,
  userReduced: false,
  setUserReduced: (_value: boolean) => {}
});

export function MotionProvider({children}: {children: React.ReactNode}) {
  const [userReduced, setUserReduced] = useState(false);
  const [systemReduced, setSystemReduced] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystemReduced(query.matches);
    update();
    query.addEventListener('change', update);
    try {
      setUserReduced(localStorage.getItem('pf_reduce_motion') === 'true');
    } catch {}
    setReady(true);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.motion = userReduced || systemReduced ? 'reduce' : 'full';
    if (ready) {
      try {
        localStorage.setItem('pf_reduce_motion', String(userReduced));
      } catch {}
    }
  }, [userReduced, systemReduced, ready]);

  useEffect(() => {
    const update = () => {
      document.documentElement.dataset.visibility = document.hidden ? 'hidden' : 'visible';
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  return (
    <MotionContext.Provider
      value={{reducedMotion: userReduced || systemReduced, userReduced, setUserReduced}}
    >
      {children}
    </MotionContext.Provider>
  );
}

export const useMotion = () => useContext(MotionContext);

/* =====================================================
   Water Motion Shared Components Kit
   Pure SVG + CSS, zero external animation libraries
   Token colors only, transform/opacity only, <15KB each
   ===================================================== */

/** FlowLines: flowing dashed river channels converging across the section */
export function FlowLines({className = ''}: {className?: string}) {
  return (
    <svg
      className={'water-flow-lines ' + className}
      viewBox="0 0 600 240"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <path
        d="M0 40 C150 40 220 120 400 120 T600 120"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeDasharray="8 14"
        className="flow-channel-1"
        opacity="0.35"
      />
      <path
        d="M0 120 C180 120 280 80 440 100 T600 100"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeDasharray="10 16"
        className="flow-channel-2"
        opacity="0.45"
      />
      <path
        d="M0 200 C160 200 260 140 420 130 T600 130"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeDasharray="6 12"
        className="flow-channel-3"
        opacity="0.3"
      />
    </svg>
  );
}

/** WaveDivider: looping wave edge separating page sections */
export function WaveDivider({className = '', flip = false}: {className?: string; flip?: boolean}) {
  return (
    <div className={'water-wave-divider ' + (flip ? 'flipped ' : '') + className} aria-hidden="true">
      <div className="wave-loop-track">
        <svg viewBox="0 0 1200 28" fill="none" preserveAspectRatio="none" className="wave-svg">
          <path
            d="M0 14 Q150 0 300 14 T600 14 T900 14 T1200 14 V28 H0 Z"
            fill="currentColor"
          />
        </svg>
        <svg viewBox="0 0 1200 28" fill="none" preserveAspectRatio="none" className="wave-svg">
          <path
            d="M0 14 Q150 0 300 14 T600 14 T900 14 T1200 14 V28 H0 Z"
            fill="currentColor"
          />
        </svg>
      </div>
    </div>
  );
}

/** RippleDot: expanding concentric water ripple rings */
export function RippleDot({size = 28, className = ''}: {size?: number; className?: string}) {
  return (
    <span
      className={'water-ripple-dot ' + className}
      style={{width: size, height: size}}
      aria-hidden="true"
    >
      <span className="ripple-center" />
      <span className="ripple-wave wave-1" />
      <span className="ripple-wave wave-2" />
    </span>
  );
}

/** WaterHeader: page header band with a slow wave edge and drifting droplet shapes */
export function WaterHeader({title, subtitle, className = ''}: {title?: React.ReactNode; subtitle?: React.ReactNode; className?: string}) {
  return (
    <div className={'water-header-band ' + className} aria-hidden={!title && !subtitle ? 'true' : undefined}>
      <div className="water-header-backdrop" aria-hidden="true">
        <div className="water-bubble b1" />
        <div className="water-bubble b2" />
        <div className="water-bubble b3" />
        <div className="water-header-wave">
          <svg viewBox="0 0 1200 24" fill="none" preserveAspectRatio="none">
            <path
              d="M0 12 Q300 24 600 12 T1200 12 V24 H0 Z"
              fill="var(--paper)"
            />
          </svg>
        </div>
      </div>
      {(title || subtitle) && (
        <div className="water-header-content">
          {title && <h1 className="page-title">{title}</h1>}
          {subtitle && <p className="page-subtitle">{subtitle}</p>}
        </div>
      )}
    </div>
  );
}

/** TankFill: water level fill animation */
export function TankFill({level = 75, className = ''}: {level?: number; className?: string}) {
  return (
    <div className={'water-tank-gauge ' + className} aria-hidden="true">
      <div className="water-tank-surface" style={{height: `${Math.min(100, Math.max(0, level))}%`}}>
        <div className="water-tank-shimmer" />
      </div>
    </div>
  );
}

/** DropLoader: flowing-water droplet loader */
export function DropLoader({label, className = ''}: {label?: string; className?: string}) {
  return (
    <div className={'water-drop-loader ' + className} role="status" aria-live="polite">
      <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="20" stroke="var(--line)" strokeWidth="3" />
        <path
          d="M24 8 C20 16 14 24 14 30 A10 10 0 0 0 34 30 C34 24 28 16 24 8 Z"
          fill="var(--accent)"
          className="water-droplet-anim"
        />
        <circle cx="24" cy="30" r="3" fill="#FFFFFF" opacity="0.8" />
      </svg>
      {label && <span className="loader-text">{label}</span>}
    </div>
  );
}

/** HandpumpDrip: looping water drip from spout */
export function HandpumpDrip({className = ''}: {className?: string}) {
  return (
    <div className={'water-handpump-drip ' + className} aria-hidden="true">
      <span className="drip-drop" />
    </div>
  );
}

/** FlowConnector: flowing dashed connector line between workflow steps */
export function FlowConnector({className = ''}: {className?: string}) {
  return (
    <div className={'flow-step-connector ' + className} aria-hidden="true">
      <svg viewBox="0 0 100 8" fill="none" preserveAspectRatio="none" className="connector-svg">
        <line
          x1="0"
          y1="4"
          x2="100"
          y2="4"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeDasharray="6 8"
          className="flow-connector-line"
        />
      </svg>
    </div>
  );
}
