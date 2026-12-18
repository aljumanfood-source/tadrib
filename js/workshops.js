/* ---------- ورشة عمل: workshops, attendance, final exam ---------- */
const APP_URL = (location.protocol === 'http:' || location.protocol === 'https:')
  ? (location.origin + location.pathname).replace(/\/index\.html?$/i, '/')
  : 'https://claude.ai/artifact/Wf7qAnBNLdtN96r59QA2Mw';
const CI_URL = APP_URL + '?ci';
const BOOK_POSTER = "/img/book-poster.jpg";

const PEOPLE = [
  'أحمد بن سعيد الغازي','بدر بن سيف الإسماعيلي','حابس بن عبدالله الحارثي','حارث بن سيف الإسماعيلي','حسين بن علي بني سعد',
  'حسين بن محمد الحارثي','حمزه بن محمد الحارثي','حمود بن ناصر الحارثي','ربيع بن سالم الرحبي','زاهر بن عامر الراشدي',
  'سالم بن ناصر المسكري','سعود بن عامر الراشدي','سعيد بن جمعه المرهوبي','سلطان بن سالم العويسي','سلطان بن سالم الرحبي',
  'سلطان بن سليمان الإسماعيلي','سليم بن حمد الدويكي','سليمان بن سالم الغيثي','عبدالله بن ناصر الحارثي','عدنان بن سالم العويسي',
  'علي بن سالم الشبلي','ماجد بن سعيد السيابي','محمد بن جمعه الرحبي','محمد بن ناصر المسكري','مسعود بن محمد العيسري',
  'ناصر بن خلفان الحارثي','هلال بن سليمان العامري','هلال بن خلفان الشكيري','يعقوب بن محمد المنجي','يوسف بن سليمان الحارثي',
  'يوسف بن محمد المعمري'
];
const EXAM_MAX = 75, CUTOFF_H = 12; // attendance carries no marks; the grade is the exam only
const W = {ws:{}, att:{}, prof:{}, exam:{}};
const WLS = 'waynak2_ws';
let DB = null, WS_READY = false, WS_MODE = 'local';

/* ---------- Google Sheets shared attendance ---------- */
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbz1mxjIDR0FlXc1tBMX13fdTnY246sWAXDBpG5BRUlQESTVXUwLo7TwwU6WFStt-hjyLg/exec';
const sheetOn = () => !!SHEET_URL && (location.protocol==='http:' || location.protocol==='https:') && !/(^|\.)claude\.ai$/.test(location.hostname);
// push one attendance record to the Sheet (fire-and-forget; local copy already saved)
function sheetPush(rec){
  if(!sheetOn()) return;
  const w = W.ws[rec.w] || {};
  const body = JSON.stringify({ name: PEOPLE[rec.p]||'', day: rec.d, workshop: rec.w, workshopName: w.n||'', p: rec.p, at: rec.at });
  try{
    fetch(SHEET_URL, { method:'POST', mode:'no-cors', keepalive:true, headers:{'Content-Type':'text/plain;charset=utf-8'}, body }).catch(()=>{});
  }catch(e){}
}
// pull all attendance rows from the Sheet and merge into W.att, then refresh
async function sheetPull(){
  if(!sheetOn()) return;
  try{
    const r = await fetch(SHEET_URL, { method:'GET' });
    const j = await r.json();
    if(!j || !j.ok || !Array.isArray(j.rows)) return;
    let changed = false;
    j.rows.forEach(row => {
      let p = (row.p!==undefined && row.p!=='') ? parseInt(row.p,10) : PEOPLE.indexOf(String(row.name||'').trim());
      // Sheets stores the day as a date (e.g. 2026-10-14T20:00:00Z = 15 Oct in Oman); read it back as the local day
      const wid = row.workshop, rd = String(row.day||'').trim();
      const d = rd.includes('T') && !isNaN(new Date(rd)) ? ldate(new Date(rd)) : rd.slice(0,10);
      if(isNaN(p) || p<0 || !wid || !d) return;
      const k = aKey(wid, p, d);
      if(!W.att[k]){ W.att[k] = {w:wid, p, d, at: row.at || row.time || new Date().toISOString()}; changed = true; }
    });
    if(changed){ wLocalSave(); if(!$('#layer').innerHTML) render(); }
  }catch(e){}
}

const DEFAULT_WS = {
  id: 'wshathrat5',
  n: 'قراءة كتاب شذرات إسلامية الجزء الخامس',
  by: 'حمد بن حمود الطوقي',
  poster: BOOK_POSTER,
  ranges: [{f:'2026-10-01',t:''},{f:'2026-10-15',t:''},{f:'2026-10-22',t:''},{f:'2026-10-29',t:''}],
  timing: 'كل خميس (١ / ١٥ / ٢٢ / ٢٩ أكتوبر ٢٠٢٦)',
  place: 'القاعة الأرضية - مبنى إدارة الأوقاف بشمال الشرقية',
  sum: '',
  qs: [],
  d: '2026-10-01'
};
function wSeed(){
  // one-time backfill: an earlier-created "شذرات" workshop that predates the poster/timing/place fields
  try{
    if(localStorage.getItem('waynak2_ws_backfill')!=='1'){
      const hit = Object.entries(W.ws).find(([id,w]) => (w.n||'').indexOf('شذرات')>=0);
      if(hit && (!hit[1].poster || !hit[1].timing || !hit[1].place)){
        const [id,w] = hit;
        const patched = {...w,
          poster: w.poster || DEFAULT_WS.poster,
          timing: w.timing || DEFAULT_WS.timing,
          place:  w.place  || DEFAULT_WS.place};
        try{ localStorage.setItem('waynak2_ws_backfill','1'); }catch(e){}
        try{ localStorage.setItem('waynak2_ws_seed','1'); }catch(e){}
        wPut('ws', id, patched).catch(()=>{});
        return;
      }
      try{ localStorage.setItem('waynak2_ws_backfill','1'); }catch(e){}
    }
  }catch(e){}
  try{ if(localStorage.getItem('waynak2_ws_seed')==='1') return; }catch(e){}
  if(Object.keys(W.ws).length){ try{ localStorage.setItem('waynak2_ws_seed','1'); }catch(e){} return; }
  const {id, ...data} = DEFAULT_WS;
  try{ localStorage.setItem('waynak2_ws_seed','1'); }catch(e){}
  wPut('ws', id, data).catch(()=>{});
}
I.board = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v11H3z"/><path d="M12 15v3M8 21l4-3 4 3"/><path d="M7 11l3-3 2 2 4-4"/></svg>';

const an = s => normName(s).replace(/[\u064B-\u0652\u0670]/g,'').replace(/ة/g,'ه').replace(/ى/g,'ي');
const ldate = (d=new Date()) => { const z=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate()); };
const ldParse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y,m-1,d); };
const fdl = s => s ? dfmt.format(ldParse(s)) : '—';
const wkday = new Intl.DateTimeFormat('ar',{weekday:'long'});
const dg = n => n+' '+(n>=3&&n<=10&&Number.isInteger(+n)?'درجات':'درجة');
const CUTOFF_ON = false; // اجعلها true لإعادة إغلاق التسجيل الساعة 12 ظهرًا
const pastNoon = () => CUTOFF_ON && new Date().getHours() >= CUTOFF_H;
function wDays(w){
  const out = new Set();
  (w.ranges||[]).forEach(r => { if(!r.f) return; const d = ldParse(r.f), e = ldParse(r.t && r.t>=r.f ? r.t : r.f); let g=0;
    while(d<=e && g++<400){ out.add(ldate(d)); d.setDate(d.getDate()+1); } });
  return [...out].sort();
}
const wList = () => Object.entries(W.ws).map(([id,w]) => ({id, ...w})).sort((a,b) => (wDays(b)[0]||'').localeCompare(wDays(a)[0]||''));
const wGet = id => W.ws[id] ? {id, ...W.ws[id]} : null;
const aKey = (wid,p,d) => wid+'__'+p+'__'+d;
// attendance recorded by the supervisor outside the app (on paper); merged on every device at load
const PAST_ATT = {
  wshathrat5: {
    '2026-10-01': ['حسين بن علي بني سعد','حمزه بن محمد الحارثي','سالم بن ناصر المسكري','سعيد بن جمعه المرهوبي','سليم بن حمد الدويكي',
      'سليمان بن سالم الغيثي','ماجد بن سعيد السيابي','محمد بن ناصر المسكري','مسعود بن محمد العيسري','ناصر بن خلفان الحارثي',
      'هلال بن خلفان الشكيري','يعقوب بن محمد المنجي','يوسف بن محمد المعمري']
  }
};
// meetings that were not held: removed from the workshop already saved on each device
const CANCELLED = { wshathrat5: ['2026-10-08'] };
function wCancelled(){
  Object.entries(CANCELLED).forEach(([wid, days]) => {
    const w = W.ws[wid]; if(!w) return;
    const ranges = (w.ranges||[]).filter(r => !(days.includes(r.f) && (!r.t || r.t===r.f)));
    const timing = (w.timing||'').replace(' / ٨ /', ' /');
    if(ranges.length!==(w.ranges||[]).length || timing!==w.timing) W.ws[wid] = {...w, ranges, timing};
  });
}
function wPastAtt(){
  Object.entries(PAST_ATT).forEach(([wid, byDay]) => Object.entries(byDay).forEach(([d, names]) => names.forEach(n => {
    const p = PEOPLE.indexOf(n);
    if(p<0){ console.warn('PAST_ATT: name not in PEOPLE', n); return; }
    const k = aKey(wid, p, d);
    if(!W.att[k]) W.att[k] = {w:wid, p, d, at:'', by:'paper'};
  })));
}
const eKey = (wid,p) => wid+'__'+p;
const hasAtt = (wid,p,d) => !!W.att[aKey(wid,p,d)];
const attDays = (w,p) => wDays(w).filter(d => hasAtt(w.id,p,d));
const examOf = (w,p) => W.exam[eKey(w.id,p)] || null;
const lastDay = w => { const d = wDays(w); return d[d.length-1]; };
const wsToday = () => wList().filter(w => wDays(w).includes(ldate()));
function wsForCheckin(){
  const list = wList(); if(!list.length) return [];
  const today = wsToday(); if(today.length) return today;
  const t = ldate();
  const upcoming = list.filter(w => { const d=wDays(w); return d.length && t < d[0]; })
                       .sort((a,b) => wDays(a)[0] < wDays(b)[0] ? -1 : 1);
  if(upcoming.length) return [upcoming[0]];
  const past = list.filter(w => wDays(w).length)
                   .sort((a,b) => { const A=wDays(a), B=wDays(b); return A[A.length-1] > B[B.length-1] ? -1 : 1; });
  return past.length ? [past[0]] : [];
}
const qTotal = w => (w.qs||[]).reduce((a,q) => a+(+q.p||0), 0);
const quizPending = (w,p) => ldate()===lastDay(w) && (w.qs||[]).length>0 && !examOf(w,p);
function wStatus(w){ const d=wDays(w), t=ldate(); if(!d.length) return ['gray','بلا تاريخ'];
  if(t<d[0]) return ['amber','قادمة']; if(t>d[d.length-1]) return ['gray','منتهية']; return ['ok', d.includes(t)?'اليوم':'جارية']; }
const rangesText = w => (w.ranges||[]).filter(r=>r.f).map(r => r.t && r.t!==r.f ? 'من '+fdl(r.f)+' إلى '+fdl(r.t) : fdl(r.f)).join('، ') || '—';
const wMonthFmt = new Intl.DateTimeFormat('ar',{month:'long',year:'numeric'});
function wMonthLabel(w){ const d = wDays(w); if(!d.length) return '—';
  const a = ldParse(d[0]), b = ldParse(d[d.length-1]);
  return (a.getMonth()===b.getMonth() && a.getFullYear()===b.getFullYear()) ? wMonthFmt.format(a) : wMonthFmt.format(a)+' — '+wMonthFmt.format(b); }

/* storage: shared db when the page runs published, this device otherwise */
function wLocalSave(){ if(WS_MODE!=='local') return; try{ localStorage.setItem(WLS, JSON.stringify(W)); }catch(e){ toast('تعذّر الحفظ: مساحة التخزين في الجهاز ممتلئة'); } }
function wLocalLoad(){ try{ const o = JSON.parse(localStorage.getItem(WLS)||'null'); if(o) for(const k in W) W[k] = o[k]||{}; }catch(e){} }
async function wPut(col, id, data){
  const prev = W[col][id]; W[col][id] = data;
  if(col==='att') sheetPush(data);
  if(!DB){ wLocalSave(); return; }
  try{ await DB.collection(col).doc(id).set(data); }
  catch(e){ if(prev===undefined) delete W[col][id]; else W[col][id]=prev;
    toast(e && e.code==='not_granted' ? 'لا تملك صلاحية الحفظ في هذا التطبيق' : 'تعذّر الحفظ، تحقّق من الاتصال'); throw e; }
}
async function wDel(col, id){
  const prev = W[col][id]; delete W[col][id];
  if(!DB){ wLocalSave(); return; }
  try{ await DB.collection(col).doc(id).delete(); }catch(e){ if(prev!==undefined) W[col][id]=prev; toast('تعذّر الحذف'); throw e; }
}
function wSoft(){
  if(!SESSION){ if(!CI.p && !CI.q) render(); return; }
  if(UI.tab!=='inv' || $('#layer').innerHTML) return;
  const ae = document.activeElement; if(ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return;
  render();
}
async function wInit(){
  const onClaude = /(^|\.)claude\.ai$/.test(location.hostname) || location.protocol === 'file:';
  const maxTries = onClaude ? 15 : 3;
  let tries = 0; while(!(window.claude && typeof window.claude.use==='function') && tries++ < maxTries) await new Promise(r=>setTimeout(r,100));
  let db = null;
  try{ if(window.claude && typeof window.claude.use==='function') db = await window.claude.use('db'); }catch(e){ db = null; }
  if(!db){ WS_MODE='local'; wLocalLoad(); wPastAtt(); WS_READY=true; wSeed(); wCancelled(); render();
    if(sheetOn()){ sheetPull(); setInterval(() => { if(SESSION && UI.tab==='inv' && !$('#layer').innerHTML) sheetPull(); }, 20000); }
    return; }
  DB = db; WS_MODE = 'db'; const seen = new Set();
  const ready = (seeded) => { if(!WS_READY){ WS_READY=true; if(seeded) wSeed(); render(); } };
  ['ws','att','prof','exam'].forEach(col => {
    db.collection(col).onSnapshot(snap => {
      const m = {}; snap.docs.forEach(d => { if(d.exists) m[d.id] = d.data(); }); W[col] = m;
      seen.add(col); if(!WS_READY){ if(seen.size>=4) ready(true); } else wSoft();
    }, () => { seen.add(col); if(seen.size>=4) ready(false); });
  });
  setTimeout(() => ready(false), 8000);
}

/* ---------- participant check-in page (no login) ---------- */
let CI = {step:'name', q:'', p:null, wid:null, again:false};
let ciTimer = null;
const kiosk = () => { try{ return localStorage.getItem('ws_kiosk')==='1'; }catch(e){ return false; } };
const lockGet = () => { try{ return JSON.parse(localStorage.getItem('ws_lock_'+ldate())||'null'); }catch(e){ return null; } };
const lockSet = o => { try{ localStorage.setItem('ws_lock_'+ldate(), JSON.stringify(o)); }catch(e){} };
const ciReset = () => { CI = {step:'name', q:'', p:null, wid:CI.wid, again:false}; };

function renderLoading(){
  document.querySelector('nav.tabs').hidden = true;
  $('#app').innerHTML = entryShell(`<div class="lcard" style="text-align:center"><p class="cimuted" style="margin:0">جارٍ التحميل…</p></div>`, '');
}
function ciSug(){
  const q = an(CI.q).trim();
  if(!q) return `<p class="cimuted small">اكتب أول حرف من اسمك لتظهر لك الأسماء.</p>`;
  const all = PEOPLE.map((n,i) => ({n, i, k:an(n)}));
  const starts = all.filter(x => x.k.startsWith(q));
  const more = q.length>=2 ? all.filter(x => !x.k.startsWith(q) && x.k.includes(q)) : [];
  const list = [...starts, ...more];
  return list.length ? list.map(x => `<button type="button" data-act="ws_cipick" data-v="${x.i}">${esc(x.n)}</button>`).join('')
    : `<p class="cimuted small">لا يوجد اسم بهذه الحروف. تأكّد من الحرف الأول.</p>`;
}
function ciQuiz(w){
  return `<h2 class="cih">الاختبار النهائي</h2><p class="cimuted small" style="margin-top:0">${esc(PEOPLE[CI.p])} · أجب عن جميع الأسئلة ثم اضغط «إرسال».</p>
    ${(w.qs||[]).map((q,i) => `<fieldset class="qq"><legend>${i+1}. ${esc(q.q)} <span class="cimuted small">(${dg(q.p)})</span></legend>
      ${q.o.map((o,j) => `<label class="qopt"><input type="radio" name="qa${i}" value="${j}"><span>${esc(o)}</span></label>`).join('')}</fieldset>`).join('')}
    <button type="button" class="cibig" data-act="ws_quizsend">إرسال</button>`;
}
function ciBody(w){
  const days = wDays(w), t = ldate(), isDay = days.includes(t), n = days.indexOf(t)+1;
  const nm = CI.p!=null ? esc(PEOPLE[CI.p]) : '';
  const nextBtn = `<button type="button" class="cibtn2" data-act="ws_cinext">تسجيل مشارك آخر</button>`;
  if(CI.step==='quiz') return ciQuiz(w);
  if(CI.step==='sent') return `<div class="ciok"><div class="mark">${I.check}</div><h2 class="cih">أُرسلت إجاباتك</h2><p>${nm}، جزاك الله خيرًا على حضورك الورشة.</p>${nextBtn}</div>`;
  if(CI.step==='quizoffer') return `<div class="ciok"><div class="mark">${I.check}</div><h2 class="cih">حضورك اليوم مسجَّل</h2><p>${nm}، بقي عليك الاختبار النهائي.</p>
    <button type="button" class="cibig" data-act="ws_quizstart">ابدأ الاختبار</button>${nextBtn}</div>`;
  if(CI.step==='done'){
    return `<div class="ciok"><div class="mark">${I.check}</div><h2 class="cih">تم تسجيل الحضور بنجاح</h2>${nextBtn}</div>`; }
  if(isDay && pastNoon()) return `<div class="ciok"><h2 class="cih">انتهى وقت تسجيل الحضور</h2><p class="cimuted">يُغلق التسجيل الساعة 12 ظهرًا، ومن لم يسجّل قبلها يُعدّ غائبًا في هذا اليوم.</p>${nextBtn}</div>`;
  if(CI.step==='form' && CI.p!=null){
    return `<div class="cisel"><b>${nm}</b><button type="button" data-act="ws_cichg">تغيير الاسم</button></div>
      <button type="button" class="cibig" data-act="ws_present">تسجيل حضور</button>`;
  }
  return `<label class="lfield"><span>الاسم</span><span class="box"><input id="ciname" autocomplete="off" value="${esc(CI.q)}" placeholder="اكتب أول حرف من اسمك"></span></label>
    <div class="cisug" id="cisug">${ciSug()}</div>`;
}
function renderCheckin(){
  document.querySelector('nav.tabs').hidden = true;
  const ws = wsForCheckin(); const w = ws.find(x => x.id===CI.wid) || (ws.length===1 ? ws[0] : null);
  let head = '', body;
  if(!w) body = `<h2 class="cih">اختر الورشة</h2>${ws.map(x => `<button type="button" class="cibtn2" data-act="ws_ciw" data-v="${x.id}">${esc(x.n)}</button>`).join('')}`;
  else { CI.wid = w.id; const [c,s] = wStatus(w);
    head = `<div class="cihead">
      <span class="chip ${c} cihead-chip">${s}</span>
      ${w.poster?`<img class="cihead-poster" src="${esc(w.poster)}" alt="">`:''}
      <h1 class="cihead-t"><bdi>${esc(w.n)}</bdi></h1></div>`;
    body = ciBody(w); }
  $('#app').innerHTML = entryShell(`<div class="lcard cicard">${head}${body}</div><button type="button" class="cistaff" style="display:block;margin:6px auto 0" data-act="ws_staff">دخول</button>`, 'ci');
  if(CI.step==='name' && !pastNoon()){ const i = $('#ciname'); if(i){ i.focus(); try{ i.setSelectionRange(i.value.length, i.value.length); }catch(e){} } }
}
function ciAutoNext(){ clearTimeout(ciTimer); ciTimer = setTimeout(() => { if(!SESSION && ['done','sent'].includes(CI.step)){ ciReset(); render(); } }, 4000); }

/* ---------- admin views ---------- */
function viewWorkshops(){
  if(!WS_READY) return `<div class="empty">جارٍ تحميل الورش…</div>`;
  if(UI.wsid){ const w = wGet(UI.wsid); if(w) return viewWorkshop(w); UI.wsid = null; }
  const list = wList();
  return `<h1 class="wshead">ورشة عمل</h1>
    ${list.length ? `<div class="wlist">${list.map(w => { const [c,s] = wStatus(w); return `<button class="wcard" data-act="ws_open" data-v="${w.id}">
      <span class="chip ${c} wcard-chip">${s}</span>
      ${w.poster?`<img class="wcard-poster" src="${esc(w.poster)}" alt="">`:`<span class="avatar wcard-avatar">${I.board}</span>`}
      <span class="wcard-t"><bdi>${esc(w.n)}</bdi></span>
      <span class="wcard-by"><bdi>${esc(w.by)}</bdi></span>
      <span class="wcard-when">${wMonthLabel(w)}</span></button>`; }).join('')}</div>`
      : `<div class="empty">لا توجد ورش بعد. اضغط «إضافة ورشة» لتسجيل أول ورشة.</div>`}
    <button class="fab" data-act="ws_new">${I.plus} إضافة ورشة</button>`;
}
function viewWorkshop(w){
  const days = wDays(w), t = ldate(), isToday = days.includes(t), [c,s] = wStatus(w), qt = qTotal(w), nq = (w.qs||[]).length;
  const cnt = isToday ? PEOPLE.filter((_,p) => hasAtt(w.id,p,t)).length : 0;
  const rows = PEOPLE.map((n,p) => {
    const ad = attDays(w,p).length, ex = examOf(w,p), es = ex ? +ex.score : null, pr = W.prof['p'+p] || {};
    const dots = days.map(d => `<i class="${hasAtt(w.id,p,d)?'on':(d<t || (d===t && pastNoon()))?'off':''}"></i>`).join('');
    return `<tr data-act="ws_row" data-v="${p}"><td>${p+1}</td><td class="nm">${esc(n)}</td><td>${esc(pr.m||'—')}</td>
      <td><b>${ad}</b> / ${days.length}<span class="dots">${dots}</span></td><td><b>${es==null?'—':es}</b></td></tr>`;
  }).join('');
  return `<h1><bdi>${esc(w.n)}</bdi></h1>
    <div class="row" style="gap:6px;margin-bottom:10px"><span class="chip ${c}">${s}</span><span class="chip gray">${days.length} أيام</span></div>
    ${w.poster?`<img class="wposter" src="${esc(w.poster)}" alt="بوستر الورشة">`:''}
    <div class="card"><dl class="kv"><dt>مقدّم الورشة</dt><dd><bdi>${esc(w.by)}</bdi></dd>${w.timing?`<dt>التوقيت</dt><dd><bdi>${esc(w.timing)}</bdi></dd>`:''}<dt>التاريخ</dt><dd>${rangesText(w)}</dd>${w.place?`<dt>المكان</dt><dd><bdi>${esc(w.place)}</bdi></dd>`:''}</dl>
      ${w.sum?`<h2 style="font-size:.95rem;margin:10px 0 4px">ملخص مادة الورشة</h2><p style="margin:0;white-space:pre-wrap">${esc(w.sum)}</p>`:''}</div>
    <div class="wacts">
      <button class="btn" data-act="ws_qr">رمز الحضور</button>
      <button class="btn ghost" data-act="ws_kiosk">جهاز تسجيل</button>
      <button class="btn ghost" data-act="ws_quiz">أسئلة الاختبار (${nq})</button>
      <button class="btn ghost" data-act="ws_edit">تعديل الورشة</button>
    </div>
    ${nq===0?`<p class="small" style="padding:10px 12px;border-radius:10px;background:var(--amber-soft);margin-top:0">لم تُضف أسئلة الاختبار النهائي بعد. يظهر الاختبار للمشاركين في آخر أيام الورشة (${fdl(lastDay(w))}).</p>`:''}
    <h2 style="font-size:1rem;margin:14px 0 4px">المشاركون (${PEOPLE.length})</h2>
    <p class="small muted" style="margin:0 0 8px">${isToday?`حضور اليوم: <b>${cnt}</b> من ${PEOPLE.length} · ${pastNoon()?'أُغلق التسجيل، ومن لم يسجّل يُعدّ غائبًا.':'يُغلق التسجيل الساعة 12 ظهرًا.'} `:''}اسحب الجدول جانبًا لرؤية الدرجات، واضغط على أي صف لعرض التفاصيل أو التعديل.</p>
    <div class="wtwrap"><table class="wt"><thead>
      <tr><th>م</th><th class="nm">الاسم</th><th>اسم المسجد</th><th>أيام الحضور</th><th>درجة الاختبار<small>من 75</small></th></tr>
    </thead><tbody>${rows}</tbody></table></div>
    <button class="btn bad block" style="margin:6px 0 20px" data-act="ws_del">حذف الورشة</button>`;
}

/* ---------- admin sheets ---------- */
const rline = r => `<div class="row wrange"><label class="field grow"><span>من</span><input type="date" name="f" value="${esc(r.f||'')}" required></label>
  <label class="field grow"><span>إلى</span><input type="date" name="t" value="${esc(r.t||'')}"></label>
  <button type="button" class="btn ghost wrdel" data-act="ws_rdel" aria-label="حذف هذا التاريخ">✕</button></div>`;
function compressImg(file, maxSide = 1100, cap = 190000){
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = rej;
    fr.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => {
      let max = maxSide, q = .82, out = '';
      for(let k=0; k<8; k++){ const sc = Math.min(1, max/Math.max(img.width, img.height)); const cv = document.createElement('canvas');
        cv.width = Math.round(img.width*sc); cv.height = Math.round(img.height*sc); const cx = cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height);
        cx.drawImage(img, 0, 0, cv.width, cv.height); out = cv.toDataURL('image/jpeg', q); if(out.length < cap) break; q = Math.max(.45, q-.1); max = Math.round(max*.85); }
      res(out); }; img.src = fr.result; };
    fr.readAsDataURL(file);
  });
}
function wsSheet(w){
  const rs = w && w.ranges && w.ranges.length ? w.ranges : [{f:'', t:''}];
  sheet(w ? 'تعديل الورشة' : 'ورشة جديدة', `
    <label class="field"><span>مقدّم الورشة *</span><input name="by" required value="${esc(w?w.by:'')}"></label>
    <label class="field"><span>اسم الورشة *</span><input name="n" required value="${esc(w?w.n:'')}"></label>
    <div class="field"><span>صورة الورشة أو البوستر</span>
      <div id="wpv">${w&&w.poster?`<img class="wposter" src="${esc(w.poster)}" alt="">`:''}</div>
      <div class="row" style="gap:8px"><label class="btn ghost grow" style="display:flex;align-items:center;justify-content:center">${w&&w.poster?'تغيير الصورة':'رفع صورة'}<input type="file" accept="image/*" id="wfile" hidden></label>
      <button type="button" class="btn bad" data-act="ws_prm" id="wprm" ${w&&w.poster?'':'hidden'}>إزالة</button></div>
      <p class="small muted" style="margin:6px 0 0">إن لم يفتح اختيار الصورة داخل عارض Claude فذلك قيد في العارض؛ جرّب فتح التطبيق في المتصفح، أو اكتفِ بالبوستر الجاهز.</p>
      <input type="hidden" name="poster" id="wposter" value="${esc(w?w.poster||'':'')}"></div>
    <div class="field"><span>التاريخ (إن كانت الورشة في أيام متفرقة فأضف تاريخًا آخر)</span><div id="wranges">${rs.map(rline).join('')}</div>
      <button type="button" class="btn ghost block" data-act="ws_radd">${I.plus} إضافة تاريخ آخر</button></div>
    <label class="field"><span>توقيت الورشة (نص يظهر للمشارك)</span><input name="timing" value="${esc(w?w.timing||'':'')}" placeholder="مثال: كل خميس (١ / ٨ / ١٥ / ٢٢ / ٢٩ أكتوبر ٢٠٢٦)"></label>
    <label class="field"><span>مكان الورشة</span><input name="place" value="${esc(w?w.place||'':'')}" placeholder="مثال: القاعة الأرضية - مبنى إدارة الأوقاف بشمال الشرقية"></label>
    <label class="field"><span>تلخيص مادة الورشة</span><textarea name="sum" rows="5">${esc(w?w.sum||'':'')}</textarea></label>`, (d, f) => {
      if(f.dataset.busy){ toast('انتظر قليلًا حتى تُجهَّز الصورة'); return false; }
      const F = f.querySelectorAll('input[name=f]'), T = f.querySelectorAll('input[name=t]');
      const ranges = [...F].map((x,i) => ({f:x.value, t:T[i].value})).filter(r => r.f);
      if(!ranges.length){ toast('أدخل تاريخ الورشة'); return false; }
      if(ranges.some(r => r.t && r.t < r.f)){ toast('تاريخ «إلى» قبل تاريخ «من»'); return false; }
      ranges.forEach(r => { if(r.t===r.f) r.t=''; });
      const id = w ? w.id : 'w'+Date.now().toString(36);
      const data = {n:d.n.trim(), by:d.by.trim(), poster:d.poster||'', ranges, timing:(d.timing||'').trim(), place:(d.place||'').trim(), sum:(d.sum||'').trim(), qs:w?(w.qs||[]):[], d:w?(w.d||ldate()):ldate()};
      wPut('ws', id, data).then(() => render()).catch(() => render());
      if(!w){ pushNav(); UI.tab='inv'; UI.wsid=id; }
      toast(w ? 'حُفظت التعديلات' : 'أُضيفت الورشة');
    });
  const f = $('#sf');
  $('#wfile').addEventListener('change', async e => {
    const file = e.target.files[0]; if(!file) return;
    f.dataset.busy = '1'; $('#wpv').innerHTML = '<p class="small muted">جارٍ تجهيز الصورة…</p>';
    try{ const url = await compressImg(file); $('#wposter').value = url; $('#wpv').innerHTML = `<img class="wposter" src="${url}" alt="">`; $('#wprm').hidden = false; }
    catch(err){ $('#wpv').innerHTML = ''; toast('تعذّرت قراءة الصورة'); }
    delete f.dataset.busy;
  });
}
function wsQuiz(w){
  const qs = w.qs || [], qt = qTotal(w);
  infoSheet('أسئلة الاختبار النهائي', `
    <p class="small muted" style="margin-top:0">يظهر الاختبار للمشارك في آخر أيام الورشة (${fdl(lastDay(w))}) بعد أن يضغط «تسجيل حضور»، ويُرسَل مرة واحدة.</p>
    <p class="small" style="padding:8px 12px;border-radius:10px;background:${qt===EXAM_MAX?'var(--ok-soft)':'var(--amber-soft)'}">مجموع درجات الأسئلة: <b>${qt}</b> من 75${qs.length && qt!==EXAM_MAX?' — يُستحسن أن يكون المجموع 75 بالضبط':''}</p>
    ${qs.map((q,i) => `<div class="card" style="padding:12px"><b>${i+1}. ${esc(q.q)}</b> <span class="small muted">(${dg(q.p)})</span>
      <ul class="qlist">${q.o.map((o,j) => `<li class="${j===q.c?'ok':''}">${j===q.c?'✓ ':''}${esc(o)}</li>`).join('')}</ul>
      <div class="row" style="gap:8px"><button type="button" class="btn ghost grow" data-act="ws_qedit" data-v="${i}">تعديل</button><button type="button" class="btn bad" data-act="ws_qdel" data-v="${i}">حذف</button></div></div>`).join('')}
    <button type="button" class="btn amber block" data-act="ws_qadd">${I.plus} إضافة سؤال</button>`);
}
function wsQSheet(w, i){
  const q = i!=null ? w.qs[i] : {q:'', o:['','','',''], c:0, p:''};
  const o = [...q.o, '', '', '', ''].slice(0,4);
  sheet(i!=null ? 'تعديل السؤال' : 'سؤال جديد', `
    <label class="field"><span>نص السؤال *</span><textarea name="q" rows="3" required>${esc(q.q)}</textarea></label>
    <div class="field"><span>الخيارات (اختر الإجابة الصحيحة بالدائرة)</span>
      ${o.map((x,j) => `<div class="row qedit"><input type="radio" name="c" value="${j}" ${j===q.c?'checked':''} aria-label="الإجابة الصحيحة"><input name="o${j}" value="${esc(x)}" placeholder="الخيار ${j+1}${j>1?' (اختياري)':''}" ${j<2?'required':''}></div>`).join('')}</div>
    <label class="field"><span>درجة السؤال *</span><input name="p" type="number" min="0.5" step="0.5" required value="${esc(q.p)}" inputmode="decimal"></label>`, d => {
      const raw = [0,1,2,3].map(j => (d['o'+j]||'').trim()); const c = +d.c;
      if(!raw[c]){ toast('الإجابة الصحيحة المختارة فارغة'); return false; }
      const keep = raw.map((x,j) => ({x,j})).filter(y => y.x);
      if(keep.length < 2){ toast('أدخل خيارين على الأقل'); return false; }
      const nq = {q:d.q.trim(), o:keep.map(y => y.x), c:keep.findIndex(y => y.j===c), p:+d.p};
      const qs = [...(w.qs||[])]; if(i!=null) qs[i] = nq; else qs.push(nq);
      const {id, ...rest} = w; wPut('ws', id, {...rest, qs}).catch(()=>{});
      toast('حُفظ السؤال'); setTimeout(() => { const x = wGet(id); if(x) wsQuiz(x); }, 30);
    });
}
function wsRow(w, p){
  const days = wDays(w), pr = W.prof['p'+p] || {}, ex = examOf(w,p), t = ldate();
  sheet(PEOPLE[p], `
    <div class="row" style="gap:8px"><label class="field grow"><span>اسم المسجد</span><input name="m" value="${esc(pr.m||'')}"></label>
      <label class="field grow"><span>رقم الهاتف</span><input name="ph" class="ltr" inputmode="tel" value="${esc(pr.ph||'')}"></label></div>
    <div class="field"><span>أيام الحضور</span>
      ${days.map(d => { const a = W.att[aKey(w.id,p,d)]; return `<label class="row small dayck"><input type="checkbox" name="d" value="${d}" ${a?'checked':''}>
        <span class="grow">${wkday.format(ldParse(d))} ${fdl(d)}</span><span class="muted">${a?(a.at?'سجّل '+new Date(a.at).toLocaleTimeString('ar-u-nu-latn',{hour:'numeric',minute:'2-digit'}):'حاضر'):(d<t||(d===t&&pastNoon()))?'غائب':''}</span></label>`; }).join('')}</div>
    <label class="field"><span>درجة الاختبار (من 75)${ex&&ex.ans?` · الدرجة التلقائية ${ex.auto}`:''}</span><input name="ex" type="number" min="0" max="75" step="0.5" inputmode="decimal" value="${ex?esc(ex.score):''}" placeholder="لم يُختبر بعد"></label>
    ${ex&&ex.ans?`<p class="small muted" style="margin-top:-6px">أرسل إجاباته ${new Date(ex.at).toLocaleString('ar-u-nu-latn',{dateStyle:'medium',timeStyle:'short'})}. إفراغ الخانة يحذف الاختبار ويتيح إعادته.</p>`:''}`, (d, f) => {
      const jobs = [];
      const m = (d.m||'').trim(), ph = normDigits(d.ph||'').trim();
      if(m!==(pr.m||'') || ph!==(pr.ph||'')) jobs.push(m||ph ? wPut('prof','p'+p,{m, ph}) : wDel('prof','p'+p));
      const on = new Set([...f.querySelectorAll('input[name=d]:checked')].map(x => x.value));
      days.forEach(dd => { const k = aKey(w.id,p,dd), has = !!W.att[k];
        if(on.has(dd) && !has) jobs.push(wPut('att', k, {w:w.id, p, d:dd, at:new Date().toISOString(), by:SESSION}));
        if(!on.has(dd) && has) jobs.push(wDel('att', k)); });
      const exv = (d.ex||'').trim();
      if(exv===''){ if(ex) jobs.push(wDel('exam', eKey(w.id,p))); }
      else { const sc = Math.max(0, Math.min(EXAM_MAX, +normDigits(exv)||0)); if(!ex || +ex.score!==sc) jobs.push(wPut('exam', eKey(w.id,p), {...(ex||{w:w.id, p}), score:sc, manual:true})); }
      Promise.allSettled(jobs).then(() => render());
      if(jobs.length) toast('حُفظت بيانات '+PEOPLE[p].split(' ')[0]);
    });
}
function loadQR(){ return Promise.resolve(); }
function wsQR(){
  infoSheet('رمز تسجيل الحضور', `<div id="qrbox" class="qrbox"><span class="small" style="color:#555">جارٍ إنشاء الرمز…</span></div>
    <p class="ltr small" style="text-align:center;word-break:break-all;margin:0 0 8px">${CI_URL}</p>
    <button type="button" class="btn ghost block" data-act="copy" data-txt="${CI_URL}">نسخ الرابط</button>
    <p class="small muted">يمسح المشارك الرمز فيفتح التطبيق على صفحة تسجيل الحضور وحدها في أيام الورشة، دون أي صلاحية أخرى. يعمل هذا لمن يدخل بحساب Claude في مؤسستك وشاركتَ معه التطبيق بصلاحية تسمح له بالمساهمة (الكتابة). ولمن ليس لديه حساب استعمل «جهاز تسجيل».</p>`);
  loadQR().then(() => { const b = $('#qrbox'); if(!b) return; b.innerHTML = ''; new QRCode(b, {text:CI_URL, width:230, height:230, correctLevel:QRCode.CorrectLevel.M}); })
    .catch(() => { const b = $('#qrbox'); if(b) b.textContent = 'تعذّر تحميل مولّد الرمز'; });
}

/* ---------- actions ---------- */
async function wsAct(a, v, el){
  const w = UI.wsid ? wGet(UI.wsid) : null;
  if(a==='ws_open'){ pushNav(); UI.tab='inv'; UI.wsid=v; render(); window.scrollTo(0,0); }
  else if(a==='ws_new') wsSheet(null);
  else if(a==='ws_edit' && w) wsSheet(w);
  else if(a==='ws_radd') $('#wranges').insertAdjacentHTML('beforeend', rline({}));
  else if(a==='ws_rdel'){ if(document.querySelectorAll('.wrange').length>1) el.closest('.wrange').remove(); else toast('لا بد من تاريخ واحد على الأقل'); }
  else if(a==='ws_prm'){ $('#wposter').value=''; $('#wpv').innerHTML=''; el.hidden = true; }
  else if(a==='ws_del' && w){
    if(!confirm('حذف ورشة «'+w.n+'» مع سجلات حضورها ودرجاتها؟ لا يمكن التراجع.')) return;
    const pre = w.id+'__';
    try{ for(const col of ['att','exam']) for(const k of Object.keys(W[col])) if(k.startsWith(pre)) await wDel(col,k); await wDel('ws', w.id); }catch(e){}
    UI.wsid=null; NAV.length=0; toast('حُذفت الورشة'); render();
  }
  else if(a==='ws_quiz' && w) wsQuiz(w);
  else if(a==='ws_qadd' && w) wsQSheet(w, null);
  else if(a==='ws_qedit' && w) wsQSheet(w, +v);
  else if(a==='ws_qdel' && w){ if(!confirm('حذف هذا السؤال؟')) return; const qs=[...(w.qs||[])]; qs.splice(+v,1); const {id,...rest}=w;
    try{ await wPut('ws', id, {...rest, qs}); }catch(e){} wsQuiz(wGet(id)); }
  else if(a==='ws_row' && w) wsRow(w, +v);
  else if(a==='ws_qr') wsQR();
  else if(a==='ws_kiosk'){
    if(!confirm('سيتحول هذا الجهاز إلى جهاز تسجيل حضور يستعمله المشاركون واحدًا بعد آخر، وستخرج من حسابك. للعودة اضغط «دخول» أعلى الصفحة وأدخل كلمة المرور. متابعة؟')) return;
    try{ localStorage.setItem('ws_kiosk','1'); localStorage.removeItem(SKEY); }catch(e){}
    SESSION=null; NAV.length=0; UI.tab='home'; UI.staffLogin=false; closeSheet(); CI={step:'name', q:'', p:null, wid:UI.wsid, again:false}; render();
  }
  /* participant side */
  else if(a==='ws_staff'){ UI.staffLogin=true; render(); }
  else if(a==='ws_backci'){ UI.staffLogin=false; render(); }
  else if(a==='ws_ciw'){ CI.wid=v; render(); }
  else if(a==='ws_cipick'){ const cw = wGet(CI.wid); CI.p=+v;
    if(cw && hasAtt(cw.id, CI.p, ldate())){ CI.again=true; CI.step = quizPending(cw, CI.p) ? 'quizoffer' : 'done'; }
    else CI.step='form';
    render(); window.scrollTo(0,0); }
  else if(a==='ws_cichg'){ ciReset(); render(); }
  else if(a==='ws_cinext'){ clearTimeout(ciTimer); ciReset(); render(); }
  else if(a==='ws_present'){
    const cw = wGet(CI.wid), p = CI.p, d = ldate(); if(!cw || p==null) return;
    const isDay = wDays(cw).includes(d);
    if(isDay && pastNoon()){ render(); return; }
    el.disabled = true; el.textContent = 'جارٍ التسجيل…';
    try{
      if(!hasAtt(cw.id,p,d)) await wPut('att', aKey(cw.id,p,d), {w:cw.id, p, d, at:new Date().toISOString()});
    }catch(e){ el.disabled=false; el.textContent = 'تسجيل حضور'; return; }
    CI.again=false; CI.step = (isDay && quizPending(cw,p)) ? 'quiz' : 'done'; render(); window.scrollTo(0,0); ciAutoNext();
  }
  else if(a==='ws_quizstart'){ CI.step='quiz'; render(); window.scrollTo(0,0); }
  else if(a==='ws_quizsend'){
    const cw = wGet(CI.wid), p = CI.p; if(!cw || p==null) return;
    if(examOf(cw,p)){ CI.step='sent'; render(); return; }
    const qs = cw.qs||[]; const ans = qs.map((_,i) => { const r = document.querySelector('input[name=qa'+i+']:checked'); return r ? +r.value : -1; });
    const miss = ans.filter(x => x<0).length;
    if(miss && !confirm('لم تُجب عن '+miss+' '+(miss===1?'سؤال':'أسئلة')+'. هل تريد الإرسال على هذه الحال؟')) return;
    const auto = qs.reduce((s,q,i) => s + (ans[i]===q.c ? (+q.p||0) : 0), 0);
    el.disabled = true; el.textContent = 'جارٍ الإرسال…';
    try{ await wPut('exam', eKey(cw.id,p), {w:cw.id, p, ans, auto, score:Math.min(EXAM_MAX, auto), at:new Date().toISOString()}); }
    catch(e){ el.disabled=false; el.textContent='إرسال'; return; }
    CI.step='sent'; render(); window.scrollTo(0,0); ciAutoNext();
  }
}
document.addEventListener('input', e => { if(e.target.id==='ciname'){ CI.q = e.target.value; const s = $('#cisug'); if(s) s.innerHTML = ciSug(); } });
