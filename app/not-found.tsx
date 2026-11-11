'use client';
import Link from 'next/link';
import {usePreferences,t} from '@/lib/preferences';
export default function NotFound(){const {lang}=usePreferences();return <section className="not-found"><img className="empty-ripple" src="/images/not-found.svg" width="220" height="220" alt=""/><p className="eyebrow">404</p><h1>{t(lang,'This path has drifted.','এই পথটি হারিয়ে গেছে।')}</h1><p>{t(lang,'Let’s find your way back to the community.','আবার কমিউনিটিতে ফিরে চলুন।')}</p><Link className="btn btn-primary" href="/">{t(lang,'Back to home','হোমে ফিরুন')} →</Link></section>}
