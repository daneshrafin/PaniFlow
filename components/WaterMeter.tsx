'use client';
import {useEffect,useRef,useState} from 'react';
import {useMotion} from './Motion';
import {usePreferences,t} from '@/lib/preferences';
export function Count({value}:{value:number}){
 const {lang}=usePreferences(),{reducedMotion}=useMotion();const [display,setDisplay]=useState(value);const node=useRef<HTMLSpanElement>(null),animated=useRef(false);
 useEffect(()=>{const target=Math.round(value);let frame=0,timer:ReturnType<typeof setTimeout>|undefined,observer:IntersectionObserver|undefined;animated.current=false;
  if(reducedMotion||typeof IntersectionObserver==='undefined'){setDisplay(target);return}
  const start=()=>{if(animated.current)return;animated.current=true;const begin=performance.now();setDisplay(0);const tick=(now:number)=>{const progress=Math.min(1,(now-begin)/700);setDisplay(progress===1?target:Math.round(target*(1-Math.pow(1-progress,3))));if(progress<1)frame=requestAnimationFrame(tick);else setDisplay(target)};frame=requestAnimationFrame(tick);timer=setTimeout(()=>{cancelAnimationFrame(frame);setDisplay(target)},800)};
  observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){start();observer?.disconnect()}},{threshold:.1});if(node.current)observer.observe(node.current);else setDisplay(target);
  return()=>{cancelAnimationFrame(frame);clearTimeout(timer);observer?.disconnect()};
 },[value,reducedMotion]);
 return <span ref={node} data-count={Math.round(value)} aria-label={Math.round(value).toLocaleString(lang==='bn'?'bn-BD':'en-US')}>{display.toLocaleString(lang==='bn'?'bn-BD':'en-US')}</span>;
}
export type MeterPlan={label:string;bn:string;unmet:number};
export default function WaterMeter({plans,demand,compact=false}:{plans:MeterPlan[];demand:number;compact?:boolean}){
 const {lang}=usePreferences();const tr=(en:string,bn:string)=>t(lang,en,bn),format=(n:number)=>Math.round(n).toLocaleString(lang==='bn'?'bn-BD':'en-US');
 return <div className={'water-meter '+(compact?'compact':'')}><div className="meter-heading"><span>{tr('UNMET WATER PERSON-DAYS','অপূর্ণ পানির ব্যক্তি-দিন')}</span><small>{tr('Lower is better','কম হলে ভালো')}</small></div>{plans.map((plan,i)=>{const served=Math.max(0,demand-plan.unmet),ratio=demand>0?Math.min(1,served/demand):0;return <div className={'meter-row meter-row-'+i} key={plan.label} aria-label={tr(plan.label,plan.bn)+': '+format(plan.unmet)+' '+tr('unmet of','অপূর্ণ, মোট')+' '+format(demand)}><div className="meter-label"><span>{tr(plan.label,plan.bn)}{i===0&&<small>{tr('JOINT PLAN','যৌথ পরিকল্পনা')}</small>}</span><strong><Count value={Math.round(plan.unmet)}/></strong></div><div className="meter-track" role="img" aria-label={tr('Served','পূরণ')+' '+format(served)+'; '+tr('unmet','অপূর্ণ')+' '+format(plan.unmet)}><span className="meter-fill" style={{width:(100*ratio)+'%'}}/><span className="meter-crest" style={{left:(100*ratio)+'%'}}/></div></div>})}<div className="meter-key"><span><i className="served-key"/>{tr('Served','পূরণ')}</span><span><i className="unmet-key"/>{tr('Unmet','অপূর্ণ')}</span><b>{tr('Demand','চাহিদা')} <span data-demand={demand}>{format(demand)}</span></b></div></div>;
}
