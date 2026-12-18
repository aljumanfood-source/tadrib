const USERS = [{"n":"حمد","h":"6501fd83202f1d0bdec75d4105c9f74c0c93b569692e66249980e9e156790b78"},{"n":"فهد","only":"sb","h":"773ccae401e4b76bb3767c1f182fabd1c9586afd26258accb1aafe5564ae27c7"}];
const SKEY = 'waynak2_session';
/* a user with `only` sees that one section and nothing else */
const onlyTab = () => (USERS.find(u => u.n===SESSION)||{}).only || null;
let SESSION = null; try{ SESSION = localStorage.getItem(SKEY); }catch(e){}
if(SESSION && !USERS.some(u=>u.n===SESSION)) SESSION = null;
const normName = s => String(s||'').trim().replace(/\u0640/g,'').replace(/[أإآ]/g,'ا').replace(/\s+/g,' ');
const normDigits = s => String(s||'').trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
async function sha256(txt){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }

const KEY = 'waynak2_proto_v3';

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today = () => new Date().toISOString().slice(0,10);
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate()-n); return d.toISOString().slice(0,10); };
const monthsAgo = n => { const d = new Date(); d.setMonth(d.getMonth()-n); return d.toISOString().slice(0,10); };
const dfmt = new Intl.DateTimeFormat('ar-u-nu-latn',{day:'numeric',month:'short',year:'numeric'});
const fd = iso => iso ? dfmt.format(new Date(iso)) : '—';
const money = n => (Number(n)||0).toLocaleString('en') + ' ر.ع';
const addMonths = (iso,m) => { const d = new Date(iso); d.setMonth(d.getMonth()+m); return d.toISOString().slice(0,10); };
const daysUntil = iso => Math.round((new Date(iso) - new Date(today()))/86400000);
const initials = n => { const w = String(n).replace(/[^\p{L}\s]/gu,'').trim().split(/\s+/); return ((w[0]||'')[0]||'؟') + ((w[1]||'')[0]||''); };
const phoneShow = p => p ? p.replace(/^\+968(\d{4})(\d{4})$/,'+968 $1 $2') : '';

/* ---------- state ---------- */
let S, UI = {tab:'home', cust:null, req:null, stageF:'', cityF:'', q:'', invTab:'vac', reqTab:'in'};
let uid = 1000;
const nid = p => p + (++S.seq);

function seed(){
  return {v:4, seq:1000};
}
function load(){ try{ const r = localStorage.getItem(KEY); if(r){ const o = JSON.parse(r); if(o && (o.v===3||o.v===4)) return o; } }catch(e){} return seed(); }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ try{ toast('تعذّر الحفظ: امتلأت ذاكرة التطبيق على هذا الجهاز. احذف بعض الصور ثم أعد المحاولة.'); }catch(_){} } }
S = load();
S.seq = Math.max(S.seq||0, 1000); // keep new ids clear of imported ones

/* ---------- queries ---------- */

/* ---------- icons ---------- */
const I = {
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c2 .8 3.2 2.6 3.6 5.2"/></svg>',
  box:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/></svg>',
  inbox:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 4h16v16H4z"/><path d="M4 14h4l1.5 2.5h5L16 14h4"/></svg>',
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A17 17 0 013 5a2 2 0 012-2z"/></svg>',
  chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20l1.3-3.8A8 8 0 1112 20a8 8 0 01-3.9-1z"/></svg>',
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  route:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.5 5H15a3.5 3.5 0 010 7H9a3.5 3.5 0 000 7h6.5"/></svg>',
  logout:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4"/><path d="M9 8l-4 4 4 4M5 12h10"/></svg>',
  bell:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 003.4 0"/></svg>',
  check:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  book:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21V5M8 7h7"/></svg>',
  gear:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  back:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
  plus:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
};

/* ---------- render ---------- */
/* ---------- navigation history ---------- */
const NAV = [];
let HIST = true;
const snap = () => ({tab:UI.tab, cust:UI.cust, req:UI.req, stageF:UI.stageF, cityF:UI.cityF, q:UI.q, incF:UI.incF, invTab:UI.invTab, reqTab:UI.reqTab, reqStage:UI.reqStage, invSec:UI.invSec, prod:UI.prod, jsec:UI.jsec, jsub:UI.jsub, lc:UI.lc, li:UI.li, lq:UI.lq, liq:UI.liq, wsid:UI.wsid, blid:UI.blid, mid:UI.mid, sbT:UI.sbT, sbV:UI.sbV, sbD:UI.sbD});
function pushNav(){
  NAV.push(snap()); if(NAV.length>60) NAV.shift();
  if(HIST){ try{ history.pushState({w:NAV.length}, ''); }catch(e){ HIST=false; } }
}
function popNav(){
  const prev = NAV.pop();
  if(prev) Object.assign(UI, prev); else { UI.tab='home'; UI.cust=null; UI.req=null; }
  closeSheet(); render(); window.scrollTo(0,0);
}
function goBack(){
  if(!NAV.length){ UI.tab='home'; UI.cust=null; UI.req=null; UI.sbD=null; render(); return; }
  if(HIST){ try{ history.back(); return; }catch(e){ HIST=false; } }
  popNav();
}
window.addEventListener('popstate', () => { if(SESSION && (NAV.length || UI.tab!=='home')) popNav(); });

function notifications(){
  return [];
}
function viewNotifs(){
  const n = notifications();
  return `<h1>التنبيهات <span class="muted small">(${n.length})</span></h1>
    ${n.length ? n.map(x=>`<button class="alert ${x.lvl}" data-act="${x.act}" data-v="${esc(x.v)}"><div><b>${esc(x.t)}</b><span class="small muted"><bdi>${esc(x.s)}</bdi></span></div></button>`).join('') : `<div class="empty">لا توجد تنبيهات الآن.</div>`}`;
}
function viewLanding(){
  return `<h1 style="margin-bottom:4px">أهلًا ${esc(SESSION)}</h1>${blNextCard()}${homeRows()}`;
}
