// @ts-nocheck
"use client";
/* Charts are drawn with plain DOM + SVG inside an effect, so this file is
   checked as JavaScript — same approach as the vendored finance-bento.tsx it
   is adapted from. The data contract it consumes IS typed, in lib/observability.ts.
   No external dependencies. */

import * as React from "react";
import { fetchAnalytics } from "@/lib/api";
import {
  OBSERVABILITY,
  AUDIT_STREAM,
  compact,
  resolutionRatio,
  totalTokens,
} from "@/lib/observability";

/* ------------------------------------------------------------------ */
/*  Page 3 — System Health & AI Observability Dashboard                */
/*                                                                     */
/*  Adapted from finance-bento.tsx. Tile mapping:                      */
/*    net-worth stream  -> Ticket Execution (approved/escalated/pending)*/
/*    allocation gauge  -> Harness Outcomes pass rate                   */
/*    4 KPI tiles       -> Component 1 operational metrics              */
/*    cash-flow waves   -> Token Burn & Flaw Trend                      */
/*    crypto list       -> Agent breakdown with sparklines              */
/*    stocks columns    -> folded into the execution bars               */
/*    (new)             -> Component 3 Live Audit Log Feed              */
/* ------------------------------------------------------------------ */

const CSS = `.obx{font-family:var(--font-titillium),ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;color:#fff;width:100%}
.obx *{box-sizing:border-box}
.obx{--acc:#8CF2B4;--warn:#FFC46B;--bad:#FF8A8A;--t1:#fff;--t2:rgba(255,255,255,.58);--t3:rgba(255,255,255,.4);--hair:rgba(255,255,255,.14);--ease:cubic-bezier(.32,.72,0,1);
  --approved:#8CF2B4;--escalated:#FF8A8A;--pending:#FFFFFF;
  --disp:var(--font-saira),ui-sans-serif,sans-serif;--lab:var(--font-maven),ui-sans-serif,sans-serif;--mn:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.obx .obx-c{position:relative;padding:20px 22px 22px;background:#0a0a0a;color:#fff;border-radius:28px}
.obx .top{display:flex;align-items:center;gap:14px;min-height:44px;margin-bottom:16px}
.obx .top h2{margin:0;font-family:var(--disp);font-size:26px;font-weight:700;letter-spacing:-.02em;flex:1}
.obx .top h2 span{font-family:var(--lab);font-weight:600;color:var(--t3);font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;margin-left:12px}
.obx .seg{display:flex;padding:3px;gap:2px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12)}
.obx .seg button{border:0;height:28px;min-width:48px;padding:0 12px;border-radius:11px;background:transparent;color:var(--t2);font:600 11.5px var(--lab);letter-spacing:.06em;text-transform:uppercase;cursor:pointer;transition:background .25s,color .25s}
.obx .seg button[aria-pressed='true']{background:#fff;color:#0b0b0c}
.obx .seg button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.obx .grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px}
.obx .h1{height:376px}
.obx .h2{height:168px}
.obx .h3{height:340px}
.obx #exec{grid-column:span 8}
.obx #harness{grid-column:span 4}
.obx .kpi{grid-column:span 3}
.obx #burn{grid-column:span 5}
.obx #audit{grid-column:span 4}
.obx #agents{grid-column:span 3}
@media (max-width:1199px){.obx #exec{grid-column:span 12}
.obx #harness{grid-column:span 6;grid-row:span 2;height:auto}
.obx .kpi{grid-column:span 6}
.obx #burn{grid-column:span 12}
.obx #audit,.obx #agents{grid-column:span 6}}
@media (max-width:767px){.obx .obx-c{padding:16px 14px}
.obx .top{flex-wrap:wrap;height:auto}
.obx .top h2{flex:1 0 100%;font-size:22px}
.obx .top h2 span{display:block;margin:4px 0 0}
.obx #exec{height:420px}
.obx #exec .legend{flex:1 0 100%;order:3;margin-top:8px}
.obx #exec .hrow{flex-wrap:wrap}
.obx #harness{grid-column:span 12;grid-row:auto;height:376px}
.obx .kpi{grid-column:span 6}
.obx #audit,.obx #agents{grid-column:span 12}
.obx .grid{gap:12px}}
@media (max-width:520px){.obx .kpi{grid-column:span 12}}
.obx .card{position:relative;border-radius:28px;overflow:hidden;opacity:0;transform:translateY(14px) scale(.985);transition:opacity .7s ease,transform .9s var(--ease)}
.obx .in .card{opacity:1;transform:none}
.obx .card .rim{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),inset 0 0 0 1px rgba(255,255,255,.06);pointer-events:none;z-index:9}
.obx .g{position:absolute;inset:0}
.obx .core{position:absolute;left:10%;right:10%;top:16%;bottom:-6%;border-radius:90px;filter:blur(60px)}
.obx .glass{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(20px)}
.obx .glass .rim{display:none}
.obx .in-c{position:absolute;inset:0;padding:22px 24px;z-index:2}
.obx .ttl{font-family:var(--disp);font-size:17px;font-weight:600;letter-spacing:-.01em;display:flex;align-items:center;gap:8px}
.obx .cap{font-family:var(--lab);font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--t2)}
.obx .solid .cap{color:rgba(0,0,0,.6)}
.obx .big{font-family:var(--disp);font-size:40px;font-weight:300;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.obx .delta{font:600 12px var(--mn);color:var(--acc);letter-spacing:-.02em}
.obx .muted{font-size:12px;color:var(--t3);font-weight:500}
.obx .chip{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:11px;background:rgba(0,0,0,.85);color:#fff;font:600 11px var(--mn)}
.obx .legend{display:flex;gap:14px;font-size:11.5px;font-weight:600;color:var(--t2)}
.obx .legend span{display:inline-flex;align-items:center;gap:6px}
.obx .legend i{width:8px;height:8px;border-radius:50%}
.obx .row{display:flex;align-items:center;gap:12px}
.obx .mono{font-family:var(--mn);font-variant-numeric:tabular-nums}
.obx .dots circle{transition:opacity .26s,transform .26s;transform-box:fill-box;transform-origin:center}
.obx .feed{position:absolute;left:0;right:0;top:64px;bottom:14px;overflow:hidden;mask-image:linear-gradient(180deg,#000 0,#000 86%,transparent 100%)}
.obx .fi{display:flex;gap:10px;padding:9px 24px;border-top:1px solid rgba(255,255,255,.07);animation:fin .5s var(--ease)}
.obx .fi:first-child{border-top:0}
@keyframes fin{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
.obx .fd{width:7px;height:7px;border-radius:50%;margin-top:5px;flex:0 0 auto}
.obx .tip{position:fixed;z-index:50;pointer-events:none;background:rgba(14,14,16,.94);color:#fff;border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:9px 11px;font-size:12px;
  backdrop-filter:blur(16px);box-shadow:0 12px 30px -10px rgba(0,0,0,.6);opacity:0;transform:translateY(4px);transition:opacity .15s,transform .15s;white-space:nowrap;min-width:160px}
.obx .tip.on{opacity:1;transform:none}
.obx .tip .t{color:var(--t2);margin-bottom:5px;font-weight:600}
.obx .tip .r{display:flex;justify-content:space-between;gap:14px;align-items:center;line-height:19px}
.obx .tip .r span{display:inline-flex;align-items:center;gap:6px;color:var(--t2)}
.obx .tip i{width:7px;height:7px;border-radius:50%}
.obx .tip b{font:500 12px var(--mn)}
@media (prefers-reduced-motion: reduce){.obx .card{transition:none}.obx .fi{animation:none}}`;

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const markup = (o) => `<div class="obx-c">
  <div class="top">
    <h2>${esc(o.title)}<span>${esc(o.subtitle)}</span></h2>
    <div class="seg" id="range" role="group" aria-label="Range"></div>
  </div>
  <div class="grid" id="grid">
    <section class="card h1" id="exec" aria-label="Ticket execution breakdown"></section>
    <section class="card h1" id="harness" aria-label="Harness outcomes"></section>
    <section class="card h2 kpi" id="vol" aria-label="Total email volume"></section>
    <section class="card glass h2 kpi" id="ratio" aria-label="Resolution ratio"></section>
    <section class="card glass h2 kpi" id="tok" aria-label="Total tokens burned"></section>
    <section class="card glass h2 kpi" id="lat" aria-label="Average latency"></section>
    <section class="card h3" id="burn" aria-label="Token burn and flaw trend"></section>
    <section class="card glass h3" id="audit" aria-label="Live audit log feed"></section>
    <section class="card h3" id="agents" aria-label="Agent breakdown"></section>
  </div>
</div>
<div class="tip" id="tip"></div>`;

function mount(root, D) {
  let alive = true;
  const frames = new Set();
  const timers = new Set();
  const RAF = (cb) => { if (!alive) return 0; const id = requestAnimationFrame((t) => { frames.delete(id); if (alive) cb(t); }); frames.add(id); return id; };
  const $id = (id) => root.querySelector("#" + id);

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ACC='#8CF2B4',WARN='#FFC46B',BAD='#FF8A8A',T2='rgba(255,255,255,.58)',T3='rgba(255,255,255,.4)',HAIR='rgba(255,255,255,.14)';
const COL={approved:'#8CF2B4',escalated:'#FF8A8A',pending:'#FFFFFF'};
const ease=t=>1-Math.pow(1-t,3);
const NS='http://www.w3.org/2000/svg';
const el=(t,a={},p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e};
const num=v=>Math.round(v).toLocaleString('en-US');

/* ---------- range state ---------- */
const S={range:'7D'};
/* 24H / 30D are derived deterministically from the 7D buckets so the control
   does something real without inventing a second mock dataset. */
function execSeries(){
  const base=D.execution;
  if(S.range==='7D')return base;
  if(S.range==='24H')return ['00','03','06','09','12','15','18','21'].map((l,i)=>{
    const b=base[i%base.length],k=[.18,.12,.1,.22,.3,.34,.26,.16][i];
    return {label:l,approved:Math.round(b.approved*k),escalated:Math.round(b.escalated*k),pending:Math.round(b.pending*k)}});
  return ['W1','W2','W3','W4'].map((l,i)=>{const k=[3.4,3.8,4.1,4.6][i];
    const s=base.reduce((a,b)=>({approved:a.approved+b.approved,escalated:a.escalated+b.escalated,pending:a.pending+b.pending}),{approved:0,escalated:0,pending:0});
    return {label:l,approved:Math.round(s.approved*k/7),escalated:Math.round(s.escalated*k/7),pending:Math.round(s.pending*k/7)}});
}
const tot=p=>p.approved+p.escalated+p.pending;

/* ---------- helpers ---------- */
function bg({top,base,bottom,core}){return `<div class="g" style="background:linear-gradient(180deg,${top} 0%,${base} 36%,${base} 74%,${bottom} 100%)"></div><div class="core" style="background:${core}"></div>`}
const GR={
  teal:{top:'#9ef0d0',base:'#0f7a5c',bottom:'#2fa37d',core:'#031812'},
  slate:{top:'#9a9aa8',base:'#3a3a44',bottom:'#55555f',core:'#060608'},
  violet:{top:'#c6b4ff',base:'#4b31c9',bottom:'#7a5ee8',core:'#120634'},
  amber:{top:'#ffd9a6',base:'#c2823a',bottom:'#dca95c',core:'#1d1105'},
  mint:{top:'#d8ffb8',base:'#4fae36',bottom:'#7fd45a',core:'#0a1700'},
};
function smoothPath(P,move=true){let d=(move?'M':'L')+`${P[0][0]},${P[0][1]}`;for(let i=0;i<P.length-1;i++){const p0=P[i-1]||P[i],p1=P[i],p2=P[i+1],p3=P[i+2]||p2,k=.17;
  d+=`C${p1[0]+(p2[0]-p0[0])*k},${p1[1]+(p2[1]-p0[1])*k} ${p2[0]-(p3[0]-p1[0])*k},${p2[1]-(p3[1]-p1[1])*k} ${p2[0]},${p2[1]}`}return d}
const P2=(r,a)=>[r*Math.cos(a*Math.PI/180),r*Math.sin(a*Math.PI/180)];
const F={'0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11111','00010','00100','00010','00001','10001','01110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','11110','00001','00001','10001','01110'],'6':['00110','01000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00010','01100'],',':['0','0','0','0','0','1','1'],' ':['00','00','00','00','00','00','00']};
function DotNumber(host,pitch){
  const cols=48,svg=el('svg',{class:'dots','aria-hidden':'true'},host),cells=[];
  for(let c=0;c<cols;c++)for(let r=0;r<7;r++){const ci=el('circle',{cx:c*pitch+pitch/2,cy:r*pitch+pitch/2,r:pitch*.36,fill:'#fff',opacity:0},svg);ci.style.transitionDelay=(c*7)+'ms';cells.push([c,r,ci])}
  const set=t=>{const on=new Set();let x=0;for(const ch of t){const g=F[ch]||F[' '];const w=g[0].length;for(let r=0;r<7;r++)for(let k=0;k<w;k++)if(g[r][k]==='1')on.add((x+k)*8+r);x+=w+1}
    const used=Math.max(1,x-1);for(const [c,r,ci] of cells){const v=on.has(c*8+r);ci.setAttribute('opacity',v?1:(c<used?.08:0));ci.style.transform=v?'none':'scale(.55)'}
    svg.setAttribute('width',used*pitch);svg.setAttribute('height',7*pitch);svg.setAttribute('viewBox',`0 0 ${used*pitch} ${7*pitch}`)};
  let raf=0,cur=0;
  return {count(to,dur=900){cancelAnimationFrame(raf);const from=cur,t0=performance.now();let last='';
    const f=now=>{const t=reduce?1:Math.min(1,(now-t0)/dur);cur=from+(to-from)*ease(t);const s=num(cur);if(s!==last){set(s);last=s}if(t<1)raf=RAF(f)};raf=RAF(f)}};
}
function tween(node,to,fmt,dur=900){const from=+node.dataset.v||0,t0=performance.now();node.dataset.v=to;
  (function f(now){const t=reduce?1:Math.min(1,(now-t0)/dur);node.textContent=fmt(from+(to-from)*ease(t));if(t<1)RAF(f)})(t0)}
const tip=$id('tip');
function showTip(x,y,title,rows){tip.innerHTML=`<div class="t">${title}</div>`+rows.map(([k,v,c])=>`<div class="r"><span>${c?`<i style="background:${c}"></i>`:''}${k}</span><b>${v}</b></div>`).join('');
  tip.classList.add('on');const r=tip.getBoundingClientRect();let L=x+16,T=y-r.height-14;if(L+r.width>innerWidth-8)L=x-r.width-16;if(T<8)T=y+16;tip.style.left=L+'px';tip.style.top=T+'px'}
const hideTip=()=>tip.classList.remove('on');

/* ============ Component 2a — Execution breakdown (stacked bars) ============ */
const ex=$id('exec');
ex.innerHTML=`${bg(GR.teal)}<div class="in-c">
  <div class="row hrow" style="justify-content:space-between"><div class="ttl">Ticket Execution</div>
    <div class="legend"><span><i style="background:${COL.approved}"></i>Approved</span><span><i style="background:${COL.escalated}"></i>Escalated</span><span><i style="background:${COL.pending}"></i>Pending</span></div></div>
  <div class="row" style="margin-top:16px;align-items:flex-end;gap:16px"><div class="exn"></div>
    <div style="padding-bottom:6px"><div class="delta exd"></div><div class="muted exc" style="margin-top:3px"></div></div></div>
  <svg class="exs" style="position:absolute;left:0;right:0;bottom:0;display:block" aria-hidden="true"></svg></div><div class="rim"></div>`;
const exNum=DotNumber(ex.querySelector('.exn'),innerWidth<520?5.4:7);
let exData=null,exGrow=0,exRaf=0;
function drawExec(){
  const svg=ex.querySelector('.exs'),W=ex.clientWidth,Hh=214,pb=26,pt=14;
  svg.setAttribute('width',W);svg.setAttribute('height',Hh);svg.setAttribute('viewBox',`0 0 ${W} ${Hh}`);
  const Dd=exData,n=Dd.length,max=Math.max(...Dd.map(tot))*1.08;
  const inner=W-48,bw=Math.min(40,Math.max(12,inner/n*.56)),gap=(inner-bw*n)/(n-1||1);
  const Y=v=>pt+(Hh-pt-pb)*(1-v/max);
  const g=ease(exGrow);
  let s='',defs='';
  // baseline
  s+=`<line x1="24" x2="${W-24}" y1="${Hh-pb}" y2="${Hh-pb}" stroke="${HAIR}"/>`;
  Dd.forEach((p,i)=>{
    const X=24+i*(bw+gap);
    const segs=[['approved',p.approved],['escalated',p.escalated],['pending',p.pending]];
    const totH=(Hh-pb-Y(tot(p)))*g;
    const cid='exbar'+i;
    // One rounded capsule per column; the colour bands are clipped inside it,
    // so stacked segments meet flush instead of pinching at each boundary.
    defs+=`<clipPath id="${cid}"><rect x="${X}" y="${Hh-pb-totH}" width="${bw}" height="${Math.max(0,totH)}" rx="${Math.min(bw/2,Math.max(0,totH)/2)}"/></clipPath>`;
    s+=`<rect x="${X}" y="${Y(max)}" width="${bw}" height="${Hh-pb-Y(max)}" rx="${bw/2}" fill="rgba(0,0,0,.3)"/>`;
    let acc=0;
    segs.forEach(([k,v])=>{
      const hh=(Hh-pb-Y(v))*g;
      if(v>0)s+=`<rect clip-path="url(#${cid})" x="${X}" y="${Hh-pb-acc-hh}" width="${bw}" height="${Math.max(0,hh)}" fill="${COL[k]}" opacity="${k==='pending'?.92:1}"/>`;
      acc+=hh;
    });
    s+=`<text x="${X+bw/2}" y="${Hh-8}" text-anchor="middle" font-size="10.5" font-weight="500" fill="${T3}" font-family="var(--mn)">${p.label}</text>`;
    s+=`<rect class="hit" x="${X-gap/2}" y="0" width="${bw+gap}" height="${Hh}" fill="transparent" data-i="${i}"/>`;
  });
  s=`<defs>${defs}</defs>`+s;
  svg.innerHTML=s;
  svg.querySelectorAll('.hit').forEach(h=>{
    h.onpointermove=e=>{const i=+h.dataset.i,p=Dd[i];
      showTip(e.clientX,e.clientY,p.label,[['Approved',num(p.approved),COL.approved],['Escalated',num(p.escalated),COL.escalated],['Pending',num(p.pending),COL.pending],['Total',num(tot(p))]])};
    h.onpointerleave=hideTip});
}
function updateExec(){
  exData=execSeries();
  const sum=exData.reduce((a,p)=>a+tot(p),0);
  exNum.count(sum);
  const appr=exData.reduce((a,p)=>a+p.approved,0);
  ex.querySelector('.exd').textContent='↑ '+(appr/sum*100).toFixed(1)+'% approved';
  ex.querySelector('.exc').textContent=num(sum)+' tickets executed · '+({'24H':'last 24 hours','7D':'last 7 days','30D':'last 30 days'})[S.range];
  cancelAnimationFrame(exRaf);const t0=performance.now();exGrow=0;
  const f=now=>{exGrow=reduce?1:Math.min(1,(now-t0)/1000);drawExec();if(exGrow<1)exRaf=RAF(f)};exRaf=RAF(f);
  // requestAnimationFrame is parked in a backgrounded or non-painting page, so
  // the grow loop above may never run. setTimeout still fires there: jump the
  // chart to its final state if no frame has arrived.
  const exGuard=window.setTimeout(()=>{if(exGrow<1){exGrow=1;drawExec()}},400);timers.add(exGuard);
}

/* ============ Harness outcomes gauge ============ */
const hz=$id('harness');
hz.innerHTML=`${bg(GR.slate)}<div class="in-c">
  <div class="row" style="justify-content:space-between"><div class="ttl">Harness Outcomes</div><span class="chip" style="background:rgba(255,255,255,.12)">Cut-off 0.85</span></div>
  <svg class="hzg" width="300" height="168" viewBox="-150 -150 300 168" style="position:absolute;left:50%;margin-left:-150px;top:70px" aria-hidden="true"></svg>
  <div class="hzl" style="position:absolute;left:24px;right:24px;bottom:20px"></div></div><div class="rim"></div>`;
function updateHarness(){
  const h=D.harness,t=h.passed+h.flagged+h.pending,fr={passed:h.passed/t,flagged:h.flagged/t,pending:h.pending/t};
  const n=56,svg=hz.querySelector('.hzg');let s='';
  for(let i=0;i<=n;i++){const f=i/n,a=180+f*180;
    const cls=f<=fr.passed?'approved':f<=fr.passed+fr.flagged?'escalated':'pending';
    const [x1,y1]=P2(136,a),[x2,y2]=P2(i%7===0?112:118,a);
    s+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${COL[cls]}" stroke-opacity="${cls==='pending'?.3:1}" stroke-width="3.2" stroke-linecap="round" style="opacity:0;animation:tk .4s ${i*12}ms forwards"/>`}
  s+=`<text y="-22" text-anchor="middle" font-family="var(--disp)" font-weight="300" font-size="52" fill="#fff" letter-spacing="-2">${Math.round(fr.passed*100)}<tspan font-size="17" dy="-24" fill="${T2}">%</tspan></text>
    <text y="0" text-anchor="middle" font-size="11" font-weight="600" fill="${T3}" font-family="var(--lab)" letter-spacing="1.4">PASSED</text>`;
  svg.innerHTML=`<style>@keyframes tk{to{opacity:1}}</style>`+s;
  hz.querySelector('.hzl').innerHTML=[['Passed',fr.passed,h.passed,'approved'],['Flagged for review',fr.flagged,h.flagged,'escalated'],['Awaiting run',fr.pending,h.pending,'pending']].map(([k,f,v,c],i)=>
    `<div class="row" style="height:30px;${i?'border-top:1px solid rgba(255,255,255,.1)':''}"><i style="width:8px;height:8px;border-radius:50%;background:${COL[c]}"></i><span style="flex:1;font-size:13px;font-weight:600">${k}</span><span class="mono muted" style="width:44px;text-align:right">${Math.round(f*100)}%</span><span class="mono" style="width:66px;text-align:right;font-size:13px">${num(v)}</span></div>`).join('');
}

/* ============ Component 1 — Operational metrics cards ============ */

/* 1. Total Email Volume (solid accent) */
const vol=$id('vol');
vol.innerHTML=`${bg(GR.mint)}<div class="in-c"><div class="row" style="justify-content:space-between"><div class="cap">Total Email Volume</div><span class="chip vlc"></span></div>
  <div style="position:absolute;left:22px;bottom:30px;display:flex;align-items:center;gap:8px">
    <svg width="26" height="32" viewBox="0 0 34 40" aria-hidden="true"><path d="M17 37V5M5 17L17 5l12 12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span class="big vlv" style="font-size:46px">0</span></div>
  <div class="muted vlp" style="position:absolute;left:24px;bottom:13px;font-size:11px">inbound client emails ingested</div></div><div class="rim"></div>`;
function updateVol(){tween(vol.querySelector('.vlv'),D.totals.email_volume,v=>num(v));
  vol.querySelector('.vlc').textContent='+'+D.totals.email_volume_delta.toFixed(1)+'%'}

/* 2. Resolution Ratio */
const rt=$id('ratio');
rt.innerHTML=`<div class="in-c"><div class="row" style="justify-content:space-between"><div class="cap">Resolution Ratio</div><span class="muted">Target 90%</span></div>
  <div class="row" style="margin-top:14px;align-items:baseline;justify-content:space-between"><span class="big rtv" style="font-size:38px">0%</span>
    <span class="mono muted" style="font-size:12px"><span class="rtn">0</span> resolved</span></div>
  <svg class="rtt" height="22" style="position:absolute;left:24px;bottom:22px;width:calc(100% - 48px)" aria-hidden="true"></svg></div>`;
function updateRatio(){const r=resolutionRatio(D);
  tween(rt.querySelector('.rtv'),r*100,v=>v.toFixed(1)+'%');
  rt.querySelector('.rtn').textContent=num(D.totals.resolved);
  const svg=rt.querySelector('.rtt'),W=svg.getBoundingClientRect().width||220,n=36;let s='';
  for(let i=0;i<n;i++){const x=1+i*(W-2)/(n-1),on=i/(n-1)<=r;
    s+=`<line x1="${x}" x2="${x}" y1="${i%6===0?2:8}" y2="20" stroke="${on?ACC:'rgba(255,255,255,.26)'}" stroke-width="1.6" stroke-linecap="round" style="transition:stroke .2s ${i*14}ms"/>`}
  const tx=1+(W-2)*0.9;
  svg.innerHTML=s+`<line x1="${tx}" x2="${tx}" y1="0" y2="22" stroke="#fff" stroke-width="1.4" stroke-dasharray="2 2"/>`}

/* 3. Total Tokens Burned (prompt + completion) */
const tk=$id('tok');
tk.innerHTML=`<div class="in-c"><div class="row" style="justify-content:space-between"><div class="cap">Tokens Burned</div><span class="muted">Prompt + Completion</span></div>
  <div class="row" style="margin-top:14px;align-items:baseline;justify-content:space-between"><span class="big tkv" style="font-size:38px">0</span></div>
  <div class="tkb" style="position:absolute;left:24px;right:24px;bottom:30px"></div>
  <div class="tkl row" style="position:absolute;left:24px;right:24px;bottom:12px;justify-content:space-between;font-size:11px"></div></div>`;
function updateTok(){const p=D.totals.prompt_tokens||0,c=D.totals.completion_tokens||0,t=p+c;
  if(!t){tk.querySelector('.tkv').textContent='--';tk.querySelector('.tkb').innerHTML='';
    tk.querySelector('.tkl').innerHTML='<span class="mono muted">not metered by the pipeline yet</span>';return}
  tween(tk.querySelector('.tkv'),t,v=>compact(v));
  tk.querySelector('.tkb').innerHTML=`<div style="display:flex;gap:3px;height:6px">
    <div class="tks" style="flex:0 0 calc(${(p/t*100).toFixed(1)}% - 2px);border-radius:3px;background:rgba(255,255,255,.95);transform-origin:left;transform:scaleX(0);transition:transform .8s var(--ease) .1s"></div>
    <div class="tks" style="flex:1;border-radius:3px;background:rgba(255,255,255,.4);transform-origin:left;transform:scaleX(0);transition:transform .8s var(--ease) .2s"></div></div>`;
  tk.querySelector('.tkl').innerHTML=`<span class="mono muted">prompt ${compact(p)}</span><span class="mono muted">completion ${compact(c)}</span>`;
  RAF(()=>RAF(()=>tk.querySelectorAll('.tks').forEach(b=>b.style.transform='scaleX(1)')))}

/* 4. Average Latency */
const lt=$id('lat');
lt.innerHTML=`<div class="in-c"><div class="row" style="justify-content:space-between"><div class="cap">Average Latency</div><span class="muted">per ticket</span></div>
  <div class="row" style="margin-top:14px;align-items:baseline;justify-content:space-between"><span class="big ltv" style="font-size:38px">0s</span>
    <span class="mono muted" style="font-size:12px">budget ${OBSERVABILITY.totals.latency_budget_seconds}s</span></div>
  <svg class="ltt" height="22" style="position:absolute;left:24px;bottom:22px;width:calc(100% - 48px)" aria-hidden="true"></svg></div>`;
function updateLat(){const v=D.totals.avg_latency_seconds,b=D.totals.latency_budget_seconds,f=v/b;
  if(!v){lt.querySelector('.ltv').textContent='--';lt.querySelector('.ltt').innerHTML='';return}
  tween(lt.querySelector('.ltv'),v,x=>x.toFixed(2)+'s');
  const svg=lt.querySelector('.ltt'),W=svg.getBoundingClientRect().width||220,n=36;let s='';
  for(let i=0;i<n;i++){const x=1+i*(W-2)/(n-1),on=i/(n-1)<=f;
    s+=`<line x1="${x}" x2="${x}" y1="${i%6===0?2:8}" y2="20" stroke="${on?ACC:'rgba(255,255,255,.26)'}" stroke-width="1.6" stroke-linecap="round" style="transition:stroke .2s ${i*14}ms"/>`}
  svg.innerHTML=s+`<text x="${W}" y="0" dy="-4" text-anchor="end" font-size="10" fill="${T3}" font-family="var(--mn)">${b}s</text>`}

/* ============ Component 2b — Token Burn & Flaw Trend ============ */
const bn=$id('burn');
bn.innerHTML=`${bg(GR.violet)}<div class="in-c">
  <div class="row" style="justify-content:space-between"><div><div class="ttl">Token Burn &amp; Flaw Trend</div>
    <div class="muted" style="margin-top:4px">Flagged events <span class="mono" style="color:${WARN}">${D.burn.reduce((a,b)=>a+b.flagged,0).toFixed(1)}K</span> over the window</div></div>
    <div class="legend" style="flex-direction:column;gap:4px;align-items:flex-end"><span><i style="background:#fff"></i>Tokens</span><span><i style="background:${WARN}"></i>Flagged</span></div></div>
  <svg class="bns" style="position:absolute;left:0;bottom:12px" aria-hidden="true"></svg></div><div class="rim"></div>`;
let bnRaf=0;
function updateBurn(instant){
  const B=D.burn,svg=bn.querySelector('.bns'),W=bn.clientWidth,Hh=246,L=46,R=W-36,mid=Hh/2,lab=16,amp=mid-lab-10,max=9;
  svg.setAttribute('width',W);svg.setAttribute('height',Hh);svg.setAttribute('viewBox',`0 0 ${W} ${Hh}`);
  const X=i=>L+i/(B.length-1)*(R-L);
  cancelAnimationFrame(bnRaf);const t0=instant?-1e6:performance.now();let bnDone=false;
  const frame=now=>{const g=ease(reduce?1:Math.min(1,(now-t0)/1200));
    const path=(vals,dir)=>smoothPath(vals.map((v,i)=>[X(i),mid+dir*(lab+v/max*amp*g)]));
    let s='';
    [0,3,6,9].forEach(v=>{const yT=mid-lab-v/max*amp,yB=mid+lab+v/max*amp;
      s+=`<line x1="${L}" x2="${R}" y1="${yT}" y2="${yT}" stroke="${HAIR}"/><line x1="${L}" x2="${R}" y1="${yB}" y2="${yB}" stroke="${HAIR}"/>
        <text x="${L-12}" y="${yT+3.5}" text-anchor="end" font-size="10" fill="${T3}" font-family="var(--mn)">${v?v+'K':'0'}</text>
        <text x="${L-12}" y="${yB+3.5}" text-anchor="end" font-size="10" fill="${T3}" font-family="var(--mn)">${v||'0'}</text>`});
    B.forEach((p,i)=>s+=`<text x="${X(i)}" y="${mid+4}" text-anchor="middle" font-size="10.5" font-weight="500" fill="rgba(255,255,255,.75)" font-family="var(--mn)">${p.label}</text>`);
    // above: prompt (solid) and prompt+completion (light)
    s+=`<path d="${path(B.map(p=>p.prompt+p.completion),-1)}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.6" stroke-linecap="round"/>`;
    s+=`<path d="${path(B.map(p=>p.prompt),-1)}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
    // below: harness flagged events
    s+=`<path d="${path(B.map(p=>p.flagged),1)}" fill="none" stroke="${WARN}" stroke-width="2.4" stroke-linecap="round"/>`;
    s+=`<line class="hl" y1="10" y2="${Hh-10}" stroke="#fff" stroke-opacity=".5" opacity="0"/><rect class="hit" x="${L-10}" width="${R-L+20}" height="${Hh}" fill="transparent"/>`;
    svg.innerHTML=s;
    const hit=svg.querySelector('.hit'),hl=svg.querySelector('.hl');
    hit.onpointermove=e=>{const r=svg.getBoundingClientRect(),z=r.width/W,x=(e.clientX-r.left)/z,i=Math.max(0,Math.min(B.length-1,Math.round((x-L)/(R-L)*(B.length-1))));const p=B[i];
      hl.setAttribute('x1',X(i));hl.setAttribute('x2',X(i));hl.setAttribute('opacity',1);
      showTip(r.left+X(i)*z,r.top+(mid-lab-p.prompt/max*amp)*z,p.label,[['Prompt',p.prompt.toFixed(1)+'K','#fff'],['Completion',p.completion.toFixed(1)+'K','rgba(255,255,255,.45)'],['Flagged',p.flagged.toFixed(1)+'K',WARN]])};
    hit.onpointerleave=()=>{hl.setAttribute('opacity',0);hideTip()};
    if(g<1)bnRaf=RAF(frame);else bnDone=true};
  bnRaf=RAF(frame);
  // Same rAF-parked fallback as the execution chart.
  const bnGuard=window.setTimeout(()=>{if(!bnDone)frame(t0+1e6)},400);timers.add(bnGuard);
}

/* ============ Component 3 — Live Audit Log Feed ============ */
const ad=$id('audit');
const LVL={info:'rgba(255,255,255,.45)',warning:WARN,error:BAD};
const relAge=s=>s<60?s+'s':s<3600?Math.floor(s/60)+'m':Math.floor(s/3600)+'h';
let feed=D.audit.slice();
let feedSeq=0;
ad.innerHTML=`<div class="in-c" style="padding:22px 0 0"><div class="row" style="justify-content:space-between;padding:0 24px">
  <div class="ttl">Live Audit Log</div>
  <span class="row" style="gap:6px"><span style="width:6px;height:6px;border-radius:50%;background:${ACC}" class="pulse"></span><span class="mono muted" style="font-size:11px">audit_logs</span></span></div>
  <div class="feed"></div></div>`;
function renderFeed(){
  ad.querySelector('.feed').innerHTML=feed.slice(0,9).map(a=>`<div class="fi">
    <span class="fd" style="background:${LVL[a.level]}"></span>
    <span style="min-width:0;flex:1">
      <span class="row" style="gap:6px"><b style="font-size:12.5px;font-weight:700">${esc(a.agent_name)}</b>
        <span class="mono" style="font-size:10.5px;color:${T3}">#${esc(a.ticket_ref)}</span>
        <span class="mono" style="margin-left:auto;font-size:10.5px;color:${T3}">${relAge(a.age_seconds)}</span></span>
      <span style="display:block;font-size:11.5px;color:${T2};margin-top:2px">${esc(a.action_taken)}${a.confidence!=null?` · <span class="mono" style="color:${a.confidence<0.85?WARN:ACC}">${a.confidence.toFixed(2)}</span>`:''}</span>
      <span style="display:block;font-size:11px;color:${T3};margin-top:2px;line-height:1.45">${esc(a.reasoning_log)}</span>
    </span></div>`).join('');
}
function startFeed(){
  if(reduce)return;
  const id=window.setInterval(()=>{
    const src=AUDIT_STREAM[feedSeq%AUDIT_STREAM.length];feedSeq++;
    feed=[{...src,id:'live-'+feedSeq,age_seconds:0},...feed.map(a=>({...a,age_seconds:a.age_seconds+5}))].slice(0,14);
    renderFeed();
  },5000);
  timers.add(id);
}

/* ============ Agent breakdown ============ */
const ag=$id('agents');
ag.innerHTML=`${bg(GR.amber)}<div class="in-c"><div class="row" style="justify-content:space-between"><div class="ttl">By Agent</div><span class="muted">7 days</span></div>
  <div class="agb" style="margin-top:14px"></div>
  <div class="agl" style="position:absolute;left:24px;right:24px;bottom:14px"></div></div><div class="rim"></div>`;
function spark(v){const W=84,H=28,lo=Math.min(...v),hi=Math.max(...v),pad=(hi-lo)*.2||1,Y=x=>H-3-(x-lo+pad)/(hi-lo+2*pad)*(H-6);
  const P=v.map((x,i)=>[2+i/(v.length-1)*(W-6),Y(x)]),e=P[P.length-1],gid='sp'+Math.round(v[0]*97+v[1]);
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <path d="${smoothPath(P)}L${e[0]},${H}L${P[0][0]},${H}Z" fill="url(#${gid})"/><path d="${smoothPath(P)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${e[0]}" cy="${e[1]}" r="3" fill="${ACC}" stroke="rgba(0,0,0,.35)" stroke-width="1"/></svg>`}
function updateAgents(){
  const C=D.categories;
  ag.querySelector('.agb').innerHTML=`<div style="display:flex;gap:3px;height:6px">${C.map((c,i)=>`<div class="ags" style="flex:0 0 calc(${c.share*100}% - 2px);border-radius:3px;background:rgba(255,255,255,${[.95,.6,.32][i]});transform-origin:left;transform:scaleX(0);transition:transform .8s var(--ease) ${.1+i*.1}s"></div>`).join('')}</div>
    <div style="display:flex;gap:3px;margin-top:7px">${C.map(c=>`<span class="mono muted" style="flex:0 0 calc(${c.share*100}% - 2px);font-size:10.5px;white-space:nowrap">${Math.round(c.share*100)}%</span>`).join('')}</div>`;
  RAF(()=>RAF(()=>ag.querySelectorAll('.ags').forEach(b=>b.style.transform='scaleX(1)')));
  ag.querySelector('.agl').innerHTML=C.map((c,i)=>`<div class="row" style="height:56px;${i?'border-top:1px solid rgba(255,255,255,.1)':''}">
    <div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600">${esc(c.label)}</div><div class="mono muted" style="font-size:10.5px">${num(c.tickets)} tickets</div></div>${spark(c.spark)}
    <div style="width:52px;text-align:right"><div class="mono" style="font-size:12.5px;color:${c.avg_confidence<0.85?WARN:ACC}">${c.avg_confidence.toFixed(2)}</div><div class="mono muted" style="font-size:10px">conf</div></div></div>`).join('')}

/* ---------- controls ---------- */
function seg(host,items,key,onChange){host.innerHTML=items.map(k=>`<button type="button" aria-pressed="${S[key]===k}">${k}</button>`).join('');
  host.querySelectorAll('button').forEach(b=>b.onclick=()=>{S[key]=b.textContent;host.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));onChange()})}
seg($id('range'),['24H','7D','30D'],'range',()=>updateExec());

function updateAll(){updateExec();updateHarness();updateVol();updateRatio();updateTok();updateLat();updateBurn();renderFeed();updateAgents()}

let rz;const ro=new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!exData)return;cancelAnimationFrame(exRaf);exGrow=1;drawExec();updateBurn(true);updateRatio();updateLat()},120)});
['exec','burn','ratio','lat'].forEach(id=>ro.observe($id(id)));

(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{if(!alive)return;
  $id('grid').classList.add('in');
  root.querySelectorAll('.card').forEach((c,i)=>c.style.transitionDelay=(i*60)+'ms');
  updateAll();startFeed()});

  return () => { alive=false; frames.forEach(f=>cancelAnimationFrame(f)); timers.forEach(t=>clearInterval(t)); ro.disconnect(); clearTimeout(rz); };
}

export interface ObservabilityBentoProps {
  title?: string;
  subtitle?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function ObservabilityBento({
  title = "System Health",
  subtitle = "AI Observability",
  className = "",
  style,
}: ObservabilityBentoProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  // Starts on the typed fixture so the grid paints immediately, then swaps to
  // GET /api/analytics/tokens-and-health once it answers.
  const [data, setData] = React.useState(OBSERVABILITY);
  const [live, setLive] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    let stop = false;
    const ctrl = new AbortController();
    const load = async () => {
      try {
        const r = await fetchAnalytics(ctrl.signal);
        if (stop) return;
        setLive(r.live);
        if (r.live) setData(r.data);
      } catch {
        /* aborted */
      }
    };
    load();
    const id = window.setInterval(load, 15000);
    return () => { stop = true; ctrl.abort(); window.clearInterval(id); };
  }, []);

  const sub = live === null ? subtitle
    : live ? `${subtitle} · live from Supabase`
    : `${subtitle} · API unreachable, showing mock data`;

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.innerHTML = markup({ title, subtitle: sub });
    const stop = mount(node, data);
    return () => { stop(); node.innerHTML = ""; };
  }, [title, sub, data]);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div ref={ref} className={`obx ${className}`} style={style} />
    </>
  );
}

export default ObservabilityBento;
