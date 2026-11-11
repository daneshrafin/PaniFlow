import {Wrench,Truck,FlaskConical,Hand,MessageSquare} from 'lucide-react';
import type {ReportKind} from '@/lib/reportKinds';
export const categories:{kind:ReportKind;en:string;bn:string;description:string;bnDescription:string;asset:string}[]=[
 {kind:'broken_pump',en:'Broken water point',bn:'নষ্ট পানির উৎস',description:'Damaged pumps, tubewells or community water infrastructure.',bnDescription:'নষ্ট পাম্প, নলকূপ বা কমিউনিটির পানির অবকাঠামো।',asset:'pump'},
 {kind:'shortage',en:'Water shortage',bn:'পানির সংকট',description:'Not enough water, empty storage or disrupted access.',bnDescription:'পর্যাপ্ত পানি নেই, মজুত শেষ বা পানির উৎসে যাওয়া যাচ্ছে না।',asset:'shortage'},
 {kind:'suspected_contamination',en:'Unsafe water',bn:'অনিরাপদ পানি',description:'Unusual colour, smell, salinity or suspected contamination.',bnDescription:'অস্বাভাবিক রং, গন্ধ, লবণাক্ততা বা দূষণের সন্দেহ।',asset:'quality'},
 {kind:'sanitation_hygiene',en:'Sanitation & hygiene',bn:'স্যানিটেশন ও স্বাস্থ্যবিধি',description:'Damaged latrines, handwashing facilities or hygiene needs.',bnDescription:'নষ্ট শৌচাগার, হাত ধোয়ার ব্যবস্থা বা পরিচ্ছন্নতার প্রয়োজন।',asset:'sanitation'},
 {kind:'other',en:'Other water issue',bn:'অন্যান্য সমস্যা',description:'A community problem that needs a closer look.',bnDescription:'কমিউনিটির অন্য কোনো সমস্যা যা পর্যালোচনা করা প্রয়োজন।',asset:'other'}];
export default function CategoryIcon({kind,size=22}:{kind:string;size?:number}){const Icon=({broken_pump:Wrench,shortage:Truck,suspected_contamination:FlaskConical,sanitation_hygiene:Hand,other:MessageSquare} as const)[kind as ReportKind]||MessageSquare;return <Icon size={size} strokeWidth={1.7}/>}
