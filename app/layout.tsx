import './globals.css';
import type {Metadata} from 'next';
import localFont from 'next/font/local';
import SiteFrame from '@/components/SiteFrame';
import {DemoProvider} from '@/lib/store';
import {PreferencesProvider} from '@/lib/preferences';
import {MotionProvider} from '@/components/Motion';
const inter=localFont({src:'../public/fonts/Inter.woff2',variable:'--font-inter',display:'swap'});
const display=localFont({src:[{path:'../public/fonts/DMSerifDisplay-Regular.ttf',weight:'400',style:'normal'},{path:'../public/fonts/DMSerifDisplay-Italic.ttf',weight:'400',style:'italic'}],variable:'--font-display',display:'swap'});
const bengali=localFont({src:'../public/fonts/NotoSansBengali.woff2',variable:'--font-bengali',display:'swap'});
const bengaliDisplay=localFont({src:'../public/fonts/NotoSerifBengali.woff2',variable:'--font-bengali-display',display:'swap'});
const mono=localFont({src:'../public/fonts/JetBrainsMono.ttf',variable:'--font-jetbrains',display:'swap'});
export const metadata:Metadata={title:{default:'Pani Flow — From water crisis to community recovery',template:'%s | Pani Flow'},description:'Community water and sanitation reporting, verification, response coordination and recovery planning for Bangladesh. Research prototype for the Xylem challenge.',icons:{icon:'/logo.svg'}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning className={[inter.variable,display.variable,bengali.variable,bengaliDisplay.variable,mono.variable].join(' ')}><body><PreferencesProvider><MotionProvider><DemoProvider><SiteFrame>{children}</SiteFrame></DemoProvider></MotionProvider></PreferencesProvider></body></html>}
