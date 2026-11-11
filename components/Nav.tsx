'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect, useRef, useState} from 'react';
import {
  Menu,
  X,
  Sun,
  Moon,
  Settings as SettingsIcon,
  HelpCircle,
  ChevronDown,
  ArrowUpRight
} from 'lucide-react';
import {usePreferences, t} from '@/lib/preferences';
import {
  communityPrimaryNav,
  responderPrimaryNav,
  responderToolGroups,
  type NavItem
} from './navigation';

export default function Nav() {
  const path = usePathname();
  const {mode, setMode, lang, setLang, theme, setTheme} = usePreferences();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const drawerRef = useRef<HTMLDialogElement>(null);
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const toolsTriggerRef = useRef<HTMLButtonElement>(null);

  const tr = (en: string, bn: string) => t(lang, en, bn);

  // Close menus on route change or mode toggle
  useEffect(() => {
    setDrawerOpen(false);
    setToolsOpen(false);
  }, [path, mode]);

  // Drawer modal management
  useEffect(() => {
    if (drawerOpen && !drawerRef.current?.open) {
      drawerRef.current?.showModal();
    } else if (!drawerOpen && drawerRef.current?.open) {
      drawerRef.current?.close();
    }
  }, [drawerOpen]);

  // Click-outside and keyboard listener for desktop Tools dropdown
  useEffect(() => {
    if (!toolsOpen) return;

    function handlePointer(e: PointerEvent) {
      if (
        toolsMenuRef.current &&
        !toolsMenuRef.current.contains(e.target as Node) &&
        toolsTriggerRef.current &&
        !toolsTriggerRef.current.contains(e.target as Node)
      ) {
        setToolsOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setToolsOpen(false);
        toolsTriggerRef.current?.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const links = toolsMenuRef.current?.querySelectorAll<HTMLAnchorElement>('a');
        if (!links || links.length === 0) return;
        const activeIndex = Array.from(links).indexOf(document.activeElement as HTMLAnchorElement);
        if (e.key === 'ArrowDown') {
          const next = activeIndex < links.length - 1 ? activeIndex + 1 : 0;
          links[next].focus();
        } else {
          const prev = activeIndex > 0 ? activeIndex - 1 : links.length - 1;
          links[prev].focus();
        }
      }
    }

    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [toolsOpen]);

  const primaryItems: NavItem[] = mode === 'community' ? communityPrimaryNav : responderPrimaryNav;
  const isResponder = mode === 'responder';

  return (
    <>
      <header className="topbar">
        <div className="nav-inner">
          {/* Brand Logo with Stacked Tagline directly under Wordmark */}
          <Link href="/" className="logo" aria-label="Pani Flow home">
            <img src="/logo.svg" alt="" width="34" height="34" />
            <span className="logo-text">
              <span className="logo-title">Pani <b>Flow</b></span>
              <small className="logo-tagline">{tr('WATER. PEOPLE. RESILIENCE.', 'পানি। মানুষ। সহনশীলতা।')}</small>
            </span>
          </Link>

          {/* Primary Navigation Links (Desktop) */}
          <nav className="nav-links" aria-label={tr('Primary navigation', 'প্রধান নেভিগেশন')}>
            {primaryItems.map(item => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={path === item.href ? 'page' : undefined}
              >
                {tr(item.en, item.bn)}
              </Link>
            ))}

            {/* Responder Tools Dropdown (ONLY in Help Others / Responder mode) */}
            {isResponder && (
              <div className="nav-tools-dropdown-wrap">
                <button
                  ref={toolsTriggerRef}
                  type="button"
                  className={'nav-tools-button ' + (toolsOpen ? 'active' : '')}
                  aria-label={tr('Open tools menu', 'টুলস মেনু খুলুন')}
                  aria-haspopup="true"
                  aria-expanded={toolsOpen}
                  onClick={() => setToolsOpen(prev => !prev)}
                >
                  <span>{tr('Tools', 'টুলস')}</span>
                  <ChevronDown size={14} className={toolsOpen ? 'rotate-180' : ''} />
                </button>

                {/* Tools Dropdown Panel (4 balanced columns, 12 unique items) */}
                {toolsOpen && (
                  <div
                    ref={toolsMenuRef}
                    className="nav-tools-menu"
                    role="menu"
                    aria-label={tr('Tools and resources', 'টুলস ও রিসোর্স')}
                  >
                    <div className="tools-grid-groups">
                      {responderToolGroups.map(group => (
                        <div key={group.key} className="tools-group-column">
                          <div className="tools-group-heading">
                            {tr(group.en, group.bn)}
                          </div>
                          {group.items.map(item => {
                            const Icon = item.icon;
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                role="menuitem"
                                className={path === item.href ? 'current' : ''}
                                aria-current={path === item.href ? 'page' : undefined}
                                onClick={() => setToolsOpen(false)}
                              >
                                <Icon size={15} />
                                <span>{tr(item.en, item.bn)}</span>
                              </Link>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Nav Tools / Controls */}
          <div className="nav-tools">
            {/* Help Button (opens /guide in both roles) */}
            <Link
              href="/guide"
              className="icon-button help-control"
              aria-label={tr('Feature guide', 'ব্যবহার নির্দেশিকা')}
              title={tr('Feature guide', 'ব্যবহার নির্দেশিকা')}
            >
              <HelpCircle size={18} />
            </Link>

            {/* Settings Button (opens /settings in both roles) */}
            <Link
              href="/settings"
              className="icon-button settings-control"
              aria-label={tr('Settings and privacy', 'সেটিংস ও গোপনীয়তা')}
              title={tr('Settings and privacy', 'সেটিংস ও গোপনীয়তা')}
            >
              <SettingsIcon size={18} />
            </Link>

            {/* Role Select Pill */}
            <div className="role-select-wrapper">
              <label htmlFor="topbar-role-select" className="sr-only">
                {tr('Choose your role', 'আপনার ভূমিকা বেছে নিন')}
              </label>
              <select
                id="topbar-role-select"
                className="role-select compact-role-select"
                value={mode}
                aria-label={tr('Choose your role', 'আপনার ভূমিকা')}
                onChange={e => setMode(e.target.value as 'community' | 'responder')}
              >
                <option value="community">{tr('Need help', 'সহায়তা চাই')}</option>
                <option value="responder">{tr('Help others', 'সহায়তা দেব')}</option>
              </select>
            </div>

            {/* Language Toggle (Desktop only) */}
            <button
              type="button"
              className="language-control"
              aria-label={tr('Change language', 'ভাষা পরিবর্তন')}
              onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
            >
              {lang === 'en' ? 'বাংলা' : 'EN'}
            </button>

            {/* Theme Toggle (Desktop only) */}
            <button
              type="button"
              className="icon-button theme-control"
              aria-label={tr('Toggle dark mode', 'রঙের ধরন পরিবর্তন')}
              title={tr('Toggle dark mode', 'রঙের ধরন পরিবর্তন')}
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            {/* Mobile Menu Hamburger (Visible <= 1023px) */}
            <button
              ref={drawerTriggerRef}
              type="button"
              className="icon-button mobile-menu"
              aria-label={tr('Open navigation menu', 'মেনু খুলুন')}
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation Dialog */}
      <dialog
        ref={drawerRef}
        className="nav-drawer"
        onCancel={() => setDrawerOpen(false)}
        onClose={() => {
          setDrawerOpen(false);
          drawerTriggerRef.current?.focus();
        }}
        onClick={e => {
          if (e.target === e.currentTarget) setDrawerOpen(false);
        }}
      >
        <div className="drawer-head">
          <Link href="/" className="logo" onClick={() => setDrawerOpen(false)}>
            <img src="/logo.svg" alt="" width="30" height="30" />
            <span className="logo-text">
              <span className="logo-title">Pani <b>Flow</b></span>
              <small className="logo-tagline">{tr('WATER. PEOPLE. RESILIENCE.', 'পানি। মানুষ। সহনশীলতা।')}</small>
            </span>
          </Link>
          <button
            type="button"
            className="icon-button"
            aria-label={tr('Close navigation', 'মেনু বন্ধ করুন')}
            onClick={() => setDrawerOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        {/* Role Select at top of Drawer */}
        <div className="drawer-role-box">
          <label className="field-label" htmlFor="drawer-role-select">
            {tr('Choose mode:', 'মোড নির্বাচন করুন:')}
          </label>
          <select
            id="drawer-role-select"
            className="role-select drawer-role-select"
            value={mode}
            onChange={e => setMode(e.target.value as 'community' | 'responder')}
          >
            <option value="community">{tr('Need help (Community)', 'সহায়তা চাই (কমিউনিটি)')}</option>
            <option value="responder">{tr('Help others (Responder)', 'সহায়তা দেব (রেসপন্ডার)')}</option>
          </select>
        </div>

        {/* Quick Utilities in drawer: Language, Theme, Guide, Settings */}
        <div className="drawer-actions-strip">
          <button
            type="button"
            className="drawer-action-btn"
            aria-label={tr('Change language', 'ভাষা পরিবর্তন')}
            onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
          >
            <span>{lang === 'en' ? 'বাংলা (BN)' : 'English (EN)'}</span>
          </button>

          <button
            type="button"
            className="drawer-action-btn"
            aria-label={tr('Toggle dark mode', 'রঙের ধরন পরিবর্তন')}
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            <span>{theme === 'light' ? tr('Dark', 'ডার্ক') : tr('Light', 'লাইট')}</span>
          </button>

          <Link
            href="/guide"
            className="drawer-action-btn"
            onClick={() => setDrawerOpen(false)}
          >
            <HelpCircle size={15} />
            <span>{tr('Guide', 'গাইড')}</span>
          </Link>

          <Link
            href="/settings"
            className="drawer-action-btn"
            onClick={() => setDrawerOpen(false)}
          >
            <SettingsIcon size={15} />
            <span>{tr('Settings', 'সেটিংস')}</span>
          </Link>
        </div>

        <nav className="drawer-nav" aria-label={tr('Mobile navigation', 'মোবাইল নেভিগেশন')}>
          {/* Primary Section */}
          <section className="drawer-section">
            <h3>{tr('Pages for you', 'আপনার জন্য পৃষ্ঠা')}</h3>
            <div className="drawer-links-list">
              {primaryItems.map(item => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={'drawer-link ' + (path === item.href ? 'active' : '')}
                    aria-current={path === item.href ? 'page' : undefined}
                    onClick={() => setDrawerOpen(false)}
                  >
                    <Icon size={18} />
                    <span>{tr(item.en, item.bn)}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Responder Tools Section (ONLY in Help others / Responder mode) */}
          {isResponder && (
            <section className="drawer-section">
              <h3>{tr('Tools and Resources', 'টুলস ও রিসোর্স')}</h3>
              {responderToolGroups.map(group => (
                <div key={group.key} className="drawer-subgroup">
                  <h4>{tr(group.en, group.bn)}</h4>
                  <div className="drawer-links-list">
                    {group.items.map(item => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={'drawer-link ' + (path === item.href ? 'active' : '')}
                          aria-current={path === item.href ? 'page' : undefined}
                          onClick={() => setDrawerOpen(false)}
                        >
                          <Icon size={18} />
                          <span>{tr(item.en, item.bn)}</span>
                          <ArrowUpRight size={14} className="drawer-ext-icon" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          )}
        </nav>
      </dialog>
    </>
  );
}
