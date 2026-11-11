'use client';

import {useEffect, useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Waves} from 'lucide-react';
import Nav from './Nav';
import Fota from './Fota';
import {WaterHeader, WaveDivider} from './Motion';
import {WaterFlow} from './WaterFlow';
import {docsRoutes} from './navigation';
import {usePreferences, t} from '@/lib/preferences';

const routeTitles: Record<string, string> = {
  '/': 'Home',
  '/report': 'Report a Problem',
  '/track': 'Track Report',
  '/cases': 'Cases',
  '/map': 'Crisis Map',
  '/dashboard': 'Recovery Planner',
  '/evidence': 'Evidence Lab',
  '/operations': 'Response Desk',
  '/organizations': 'Partners & Projects',
  '/ngo/tasks': 'Responder Workspace',
  '/ngo/contact': 'Authorized Callbacks',
  '/admin': 'Administration',
  '/admin/review': 'Admin Review',
  '/market-prices': 'Price Guide',
  '/sms': 'SMS Desk',
  '/emergency': 'Emergency Contacts',
  '/guide': 'Feature Guide',
  '/about': 'Data & Methodology',
  '/settings': 'Settings & Privacy',
  '/account': 'Organization Account',
  '/shared-reports': 'Shared Reports',
  '/resources': 'Resources'
};

export default function SiteFrame({children}: {children: React.ReactNode}) {
  const path = usePathname();
  const docs = docsRoutes.includes(path as any);
  const isHome = path === '/';
  const {lang} = usePreferences();
  const tr = (en: string, bn: string) => t(lang, en, bn);

  const [headings, setHeadings] = useState<{id: string; text: string}[]>([]);
  const [active, setActive] = useState('');

  // Update tab title consistently across client navigation: "<Page name> | Pani Flow"
  useEffect(() => {
    const pageName = routeTitles[path] || 'Water Resilience';
    document.title = `${pageName} | Pani Flow`;
  }, [path]);

  // Generate in-page table of contents for long documentation pages (Guide/About)
  useEffect(() => {
    if (!docs) return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('#main-content h2'));
    setHeadings(
      nodes.map((node, i) => {
        if (!node.id) node.id = 'section-' + i;
        return {id: node.id, text: node.innerText};
      })
    );
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      {rootMargin: '-10% 0px -70% 0px'}
    );
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [path, lang, docs]);

  return (
    <div className="site-frame unified-frame">
      {/* Water Flow motion background and route transition */}
      <WaterFlow />

      <a className="skip-link" href="#main-content">
        {tr('Skip to content', 'মূল বিষয়ে যান')}
      </a>

      {/* Unified role-aware top bar */}
      <Nav />

      {/* Main Content Area (docs grid is contained strictly inside the main section, so footer/wave span 100vw) */}
      {docs ? (
        <div className="docs-frame">
          <main id="main-content" className="main-wrap docs-main" tabIndex={-1}>
            <WaterHeader className="page-water-header" />
            {children}
          </main>

          {headings.length > 0 && (
            <aside className="docs-toc" aria-label={tr('Page table of contents', 'পৃষ্ঠার সূচিপত্র')}>
              <details open>
                <summary>{tr('On this page', 'এই পৃষ্ঠায়')}</summary>
                <nav>
                  {headings.map(h => (
                    <a
                      key={h.id}
                      href={'#' + h.id}
                      aria-current={active === h.id ? 'location' : undefined}
                    >
                      {h.text}
                    </a>
                  ))}
                </nav>
              </details>
            </aside>
          )}
        </div>
      ) : (
        <main id="main-content" className="main-wrap" tabIndex={-1}>
          {!isHome && <WaterHeader className="page-water-header" />}
          {children}
        </main>
      )}

      {/* Full-width Wave Divider */}
      <WaveDivider className="page-water-footer-wave" />

      {/* Full-width Site Footer on every route */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand-col">
            <Link href="/" className="footer-brand" aria-label="Pani Flow">
              <img src="/logo.svg" width="34" height="34" alt="" />
              <span className="logo-text">
                <span className="logo-title">Pani <b>Flow</b></span>
                <small className="logo-tagline">{tr('WATER. PEOPLE. RESILIENCE.', 'পানি। মানুষ। সহনশীলতা।')}</small>
              </span>
            </Link>
            <p className="footer-tagline">
              {tr(
                'From water crisis to community recovery.',
                'পানি-সংকট থেকে কমিউনিটির পুনরুদ্ধার।'
              )}
            </p>
            <Waves size={26} className="footer-waves-icon" aria-hidden="true" />
          </div>

          <div className="footer-links-col">
            <b>{tr('Explore', 'ঘুরে দেখুন')}</b>
            <Link href="/report">{tr('Report a problem', 'সমস্যা জানান')}</Link>
            <Link href="/track">{tr('Track report', 'রিপোর্ট দেখুন')}</Link>
            <Link href="/map">{tr('Crisis map', 'সংকট মানচিত্র')}</Link>
            <Link href="/dashboard">{tr('Recovery planner', 'পুনরুদ্ধার পরিকল্পনা')}</Link>
            <Link href="/emergency">{tr('Emergency contacts', 'জরুরি যোগাযোগ')}</Link>
          </div>

          <div className="footer-links-col">
            <b>{tr('Transparency', 'স্বচ্ছতা')}</b>
            <Link href="/about">{tr('Data & methodology', 'তথ্য ও পদ্ধতি')}</Link>
            <Link href="/guide">{tr('Feature guide', 'ব্যবহার নির্দেশিকা')}</Link>
            <Link href="/settings">{tr('Settings & privacy', 'সেটিংস ও গোপনীয়তা')}</Link>
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              OpenStreetMap {tr('attribution', 'তথ্যসূত্র')} ↗
            </a>
            <p className="footer-note">
              {tr(
                'Water safety: unknown unless independently verified.',
                'স্বাধীনভাবে পরীক্ষা ছাড়া পানির নিরাপত্তা অজানা।'
              )}
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            {tr(
              'Research prototype for the Xylem challenge. Data are modelled; see Data & methodology.',
              'Xylem চ্যালেঞ্জের গবেষণা প্রোটোটাইপ। তথ্য মডেলকৃত; তথ্য ও পদ্ধতি দেখুন।'
            )}
          </span>
          <span>© Pani Flow</span>
        </div>
      </footer>

      {/* Floating FOTA Assistant */}
      <Fota />
    </div>
  );
}
