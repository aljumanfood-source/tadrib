/* ---------- رحلتي: personal daily performance ---------- */
const JSECS = [
  {k:'fikr', n:'التفكر في الخلق', v:'{ ٱلَّذِینَ یَذۡكُرُونَ ٱللَّهَ قِیَـٰمࣰا وَقُعُودࣰا وَعَلَىٰ جُنُوبِهِمۡ وَیَتَفَكَّرُونَ فِی خَلۡقِ ٱلسَّمَـٰوَ ٰ⁠تِ وَٱلۡأَرۡضِ رَبَّنَا مَا خَلَقۡتَ هَـٰذَا بَـٰطِلࣰا سُبۡحَـٰنَكَ فَقِنَا عَذَابَ ٱلنَّارِ }', s:'سُورَةُ آلِ عِمۡرَانَ: ١٩١'},
  {k:'tilawa', n:'تلاوة القرآن', v:'{ وَإِذَا قَرَأۡتَ ٱلۡقُرۡءَانَ جَعَلۡنَا بَیۡنَكَ وَبَیۡنَ ٱلَّذِینَ لَا یُؤۡمِنُونَ بِٱلۡـَٔاخِرَةِ حِجَابࣰا مَّسۡتُورࣰا (٤٥) وَجَعَلۡنَا عَلَىٰ قُلُوبِهِمۡ أَكِنَّةً أَن یَفۡقَهُوهُ وَفِیۤ ءَاذَانِهِمۡ وَقۡرࣰاۚ وَإِذَا ذَكَرۡتَ رَبَّكَ فِی ٱلۡقُرۡءَانِ وَحۡدَهُۥ وَلَّوۡا۟ عَلَىٰۤ أَدۡبَـٰرِهِمۡ نُفُورࣰا (٤٦) }', s:'سُورَةُ الإِسۡرَاءِ'},
  {k:'salah', n:'إقام الصلاة', v:'{ إِنَّنِیۤ أَنَا ٱللَّهُ لَاۤ إِلَـٰهَ إِلَّاۤ أَنَا۠ فَٱعۡبُدۡنِی وَأَقِمِ ٱلصَّلَوٰةَ لِذِكۡرِیۤ (١٤) }', s:'سُورَةُ طه'},
  {k:'tadhkir', n:'فذكّر إنما أنت مذكّر', v:'{ فَذَكِّرۡ إِنَّمَاۤ أَنتَ مُذَكِّرࣱ (٢١) لَّسۡتَ عَلَیۡهِم بِمُصَیۡطِرٍ (٢٢) }', s:'سُورَةُ الغَاشِيَةِ'},
  {k:'dhikr', n:'وذكر الله كثيرًا', v:'{ لَّقَدۡ كَانَ لَكُمۡ فِی رَسُولِ ٱللَّهِ أُسۡوَةٌ حَسَنَةࣱ لِّمَن كَانَ یَرۡجُوا۟ ٱللَّهَ وَٱلۡیَوۡمَ ٱلۡـَٔاخِرَ وَذَكَرَ ٱللَّهَ كَثِیرࣰا }', s:'سُورَةُ الأَحۡزَابِ: ٢١'},
  {k:'kitab', n:'اقرأ كتابك', v:'', s:''}
];
const myJ = () => { S.jr ||= {}; return (S.jr[SESSION] ||= {e:[], subs:['الخانة الأولى','الخانة الثانية','الخانة الثالثة','الخانة الرابعة','الخانة الخامسة']}); };
const jSec = k => JSECS.find(x=>x.k===k);
const tfmt = new Intl.DateTimeFormat('ar-u-nu-latn',{hour:'numeric',minute:'2-digit'});
const isToday = iso => iso.slice(0,10)===today();
const PRAYERS = [['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء'],['qiyam','قيام الليل']];
const PMAX = PRAYERS.length*5;
const prDay = (d=today()) => { const J=myJ(); J.pr ||= {}; return (J.pr[d] ||= {}); };
const prPts = m => m==='j' || m==='q' ? 5 : m==='f' ? 1 : 0;
const hijri = new Intl.DateTimeFormat('ar-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'long',year:'numeric'});
const wdayF = new Intl.DateTimeFormat('ar',{weekday:'long'});
const isoAdd = (iso,n) => { const d=new Date(iso+'T12:00:00'); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
// تقويم عُمان (وزارة الأوقاف) هو المرجع: أول يوم من كل شهر هجري. آخر صف هو أول شهر لا نعرف طوله بعد
const OMAN_HM = [
  ['2026-10-12','جمادى الأولى',1448], ['2026-11-11','جمادى الآخرة',1448], ['2026-12-11','رجب',1448],
  ['2027-01-09','شعبان',1448], ['2027-02-08','رمضان',1448], ['2027-03-10','شوال',1448],
  ['2027-04-08','ذو القعدة',1448], ['2027-05-08','ذو الحجة',1448], ['2027-06-06','محرم',1449]
];
const isoDiff = (a,b) => Math.round((new Date(a+'T12:00:00') - new Date(b+'T12:00:00'))/864e5);
// {d, m, y, len} from the Oman table, or null outside it (len is 29/30, null for the last listed month)
function omanH(iso){
  for(let i = OMAN_HM.length-1; i >= 0; i--){
    const [f, m, y] = OMAN_HM[i]; if(iso < f) continue;
    const next = OMAN_HM[i+1], d = isoDiff(iso, f) + 1;
    if(!next && d > 29) return null;
    return {d, m, y, len: next ? isoDiff(next[0], f) : null};
  }
  return null;
}
// outside the Oman table fall back to Umm al-Qura (plus the manual adjustment in settings)
const hijriOf = iso => { const h = omanH(iso); return h ? h.d+' '+h.m+' '+h.y
  : hijri.format(new Date(isoAdd(iso, S.hAdj ?? 0)+'T12:00:00')).replace(/\s*هـ$/,''); };
function weekStart(iso){ const d=new Date(iso+'T12:00:00'); return isoAdd(iso, -d.getDay()); } // week runs Sunday to Saturday
function prWeeks(){
  const J = myJ(); J.pr ||= {};
  const t0 = today(), cur = weekStart(t0);
  const starts = new Set([cur]); Object.keys(J.pr).forEach(d => { if(Object.keys(J.pr[d]).length) starts.add(weekStart(d)); });
  return [...starts].sort().reverse().slice(0,8).map(ws => {
    let sum = 0;
    const rows = [0,1,2,3,4,5,6].map(i => { const d = isoAdd(ws,i); const has = J.pr[d] && Object.keys(J.pr[d]).length;
      const sc = d>t0 ? '' : (has? prScore(d) : 0); if(sc!=='') sum += sc;
      return `<tr class="${d===t0?'tod':''}"><td>${wdayF.format(new Date(d+'T12:00:00'))}</td><td>${hijriOf(d)}</td><td>${sc===''?'':sc+' درجة'}</td></tr>`; }).join('');
    return `<table class="wk"><tbody>${rows}<tr class="sum"><td colspan="2">المجموع${ws===cur?' (هذا الأسبوع)':''}</td><td>${sum} درجة</td></tr></tbody></table>`;
  }).join('');
}
const prScore = (d=today()) => Object.values(prDay(d)).reduce((a,m)=>a+prPts(m),0);
function jCount(sec, sub){
  if(sec==='salah'){ const J=myJ(); J.pr ||= {}; const all=Object.values(J.pr).reduce((a,o)=>a+Object.keys(o).length,0); return {all, day:Object.keys(prDay()).length}; } const e = myJ().e.filter(x=>x.sec===sec && (sub==null || x.sub===sub)); return {all:e.length, day:e.filter(x=>isToday(x.d)).length}; }
function jLog(sec, sub){
  const e = myJ().e.filter(x=>x.sec===sec && (sub==null || x.sub===sub)).slice().reverse();
  return e.length ? `<div class="card"><ul class="timeline">${e.map(x=>`<li>${x.note?esc(x.note):'أنجزت'}<small>${fd(x.d)}، ${tfmt.format(new Date(x.d))}</small></li>`).join('')}</ul></div>`
    : `<div class="empty">لم تسجّل إنجازًا هنا بعد.</div>`;
}
function viewMine(){
  const J = myJ();
  if(UI.jsec){
    const s = jSec(UI.jsec);
    if(s.k==='kitab' && UI.jsub==null){
      const secLine = k => { const x=jSec(k), c=jCount(k); return `<button class="alert" data-act="gojsec" data-v="${k}" style="border-inline-start-color:#029966">
        <div class="grow"><b>${x.n}</b><span class="small muted">اليوم ${c.day} · المجموع ${c.all}</span></div></button>`; };
      return `<h1>${s.n}</h1>
        ${secLine('fikr')}${secLine('tilawa')}
        <div class="card" style="border-inline-start:5px solid #029966">
          <b style="display:block;margin-bottom:6px">إقام الصلاة</b>
          <p class="small muted" style="margin:0 0 8px">مراقبة أداء الصلاة، كل أسبوع وحده.</p>
          ${prWeeks()}
        </div>
        ${secLine('tadhkir')}${secLine('dhikr')}`;
    }
    if(s.k==='salah'){
      const P = prDay(), n = Object.keys(P).length;
      const sq = ([k,nm]) => { const m=P[k]; return `<button class="psq ${m?'done':''}" data-act="pray" data-v="${k}">
        <b>${nm}</b><span>${m? (m==='j'?'جماعة':m==='f'?'فرادى':'تم')+' · '+(prPts(m)===1?'درجة واحدة':prPts(m)+' درجات') : 'اضغط للتسجيل'}</span></button>`; };
      const rows = [[0],[1,2],[3,4,5]];
      return `<h1>${s.n}</h1>
        <div class="verse">${s.v}<small>${s.s}</small></div>
        <div class="pcount"><div><b>${n}</b><span>من ${PRAYERS.length} صلوات اليوم</span></div><div><b>${prScore()}</b><span>من ${PMAX} درجة</span></div></div>
        <div class="pyr">${rows.map(r=>`<div class="prow">${r.map(i=>sq(PRAYERS[i])).join('')}</div>`).join('')}</div>
        <p class="small muted" style="text-align:center">تُسجَّل كل صلاة مرة واحدة في اليوم. الجماعة 5 درجات، والفرادى درجة واحدة، وقيام الليل 5 درجات.</p>`;
    }
    const sub = s.k==='kitab' ? +UI.jsub : null;
    const title = s.k==='kitab' ? J.subs[sub] : s.n;
    const c = jCount(s.k, sub);
    return `<h1>${esc(title)}</h1>
      ${s.v?`<div class="verse">${s.v}<small>${s.s}</small></div>`:''}
      <div class="jstats"><div><b>${c.day}</b><span>اليوم</span></div><div><b>${c.all}</b><span>المجموع</span></div></div>
      <button class="btn block jbtn" data-act="jdone" data-v="${s.k}" data-sub="${sub==null?'':sub}">${I.check} أنجزت</button>
      <h2>سجل الإنجاز</h2>${jLog(s.k, sub)}`;
  }
  return `<h1>رحلتي</h1><p class="small muted" style="margin-top:-6px">متاحة طوال اليوم. سجّل إنجازك في خانته.</p>
    <div class="jgrid">${JSECS.map(s=>{ const c=jCount(s.k); return `<button class="jcard" data-act="gojsec" data-v="${s.k}">
      <b>${s.n}</b><span class="jday">${c.day}</span><span class="jsub">اليوم · المجموع ${c.all}</span></button>`; }).join('')}</div>`;
}


/* ---------- تزكية + مهمة: الفرائض والنوافل اليومية، بلا درجات ---------- */
I.task = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5"/></svg>';
I.sprout = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-9"/><path d="M12 12c0-4.4 3.1-7.5 8-7.5 0 4.4-3.1 7.5-8 7.5z"/><path d="M12 14.5c0-3.3-2.6-5.8-7-5.8 0 3.3 2.6 5.8 7 5.8z"/></svg>';
const FARD = [['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
const gdF = new Intl.DateTimeFormat('ar-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const hDayF = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric'});
const hInfo = iso => omanH(iso) || {d: +hDayF.format(new Date(isoAdd(iso, S.hAdj ?? 0)+'T12:00:00')), len:null};
// day N of the Hijri month → juz N; on the 29th of a 29-day month also juz 30
const juzOf = iso => { const h = hInfo(iso); return h.d===29 && h.len===29 ? [29,30] : [Math.min(h.d,30)]; };
const tzJ = () => { const J = myJ(); J.tz ||= {}; J.fast ||= {start:'2026-10-19', n:40};
  if(!J.tzInit){ J.tzInit = 1; (J.tz['2026-10-19'] ||= {}).fast = {t:''}; }
  // قيام 20 أكتوبر سُجّل يدويًّا بطلبه (2:00–4:50 بتوقيت عُمان)، مرة واحدة فقط فيبقى الإلغاء ممكنًا
  if(!J.tzSeedQ1){ J.tzSeedQ1 = 1; const t = (J.tz['2026-10-20'] ||= {});
    if(!t.qiyam) t.qiyam = {s:'2026-10-19T22:00:00.000Z', e:'2026-10-20T00:50:00.000Z'}; }
  return J; };
const tzGet = d => tzJ().tz[d] || {};
// old «رحلتي» prayer marks (J.pr) count as done, without a time
const tzOld = (d,k) => { const J = myJ(); return !!(J.pr && J.pr[d] && J.pr[d][k]); };
const tzDone = (d,k) => { const r = tzGet(d)[k]; return k==='qiyam' ? !!(r && r.e) || tzOld(d,'qiyam') : !!r || tzOld(d,k); };
// a night prayer begun before midnight is still open on the next day
function tzSpan(d,k){ const r = tzGet(d)[k]; if(r) return [d,r]; const y = isoAdd(d,-1), ry = tzGet(y)[k];
  return ry && ry.s && !ry.e ? [y,ry] : [d, tzOld(d,k) ? {old:1} : null]; }
const tm = iso => iso ? tfmt.format(new Date(iso)) : '';
const mins = iso => { const x = new Date(iso); return x.getHours()*60 + x.getMinutes(); };
const fmtMin = m => tfmt.format(new Date(2000,0,1,Math.floor(m/60),Math.round(m%60)));
function fastInfo(d){
  const J = tzJ(), F = J.fast, day = isoDiff(d, F.start) + 1, end = isoAdd(F.start, F.n-1);
  const done = Object.entries(J.tz).filter(([x,o]) => o.fast && x>=F.start && x<=end).length;
  return {day, n:F.n, done, start:F.start, end, active: day>=1 && day<=F.n};
}
// today's tasks in the order the day runs
function tzItems(d){
  const j = juzOf(d), h = hInfo(d), fi = fastInfo(d);
  const juzSub = 'بحسب اليوم '+h.d+' من الشهر الهجري'+(j.length>1 ? '، والشهر 29 يومًا' : h.d===29 && h.len==null ? '، وإن كان الشهر 29 يومًا فمعه الجزء 30' : '');
  const it = [
    {k:'qiyam', n:'قيام الليل', s:'ركعتان', span:1, g:'nf'},
    {k:'fajr', n:'صلاة الفجر', g:'fr'},
    {k:'juz', n:j.length>1 ? 'الجزآن 29 و30' : 'الجزء '+j[0], s:juzSub, g:'nf', early:1},
    {k:'baq', n:'سورة البقرة', s:'كلما كان أبكر كان أحسن', g:'nf', early:1},
    {k:'dhuhr', n:'صلاة الظهر', g:'fr'},
    {k:'asr', n:'صلاة العصر', g:'fr'},
  ];
  if(fi.active) it.push({k:'fast', n:'صيام اليوم '+fi.day+' من '+fi.n, s:'من طلوع الفجر إلى الليل، اضغط عند الفطر', g:'nf'});
  it.push({k:'maghrib', n:'صلاة المغرب', g:'fr'}, {k:'isha', n:'صلاة العشاء', g:'fr'});
  return it;
}
// the action control for one task: «بسم الله» / «الحمد لله», or its recorded time
function tzCtl(d, x){
  if(x.span){
    const [sd, r] = tzSpan(d, x.k);
    if(!r) return `<button class="tzbtn go" data-act="tzgo" data-v="${x.k}" data-op="s">بسم الله</button>`;
    if(r.s && !r.e) return `<button class="tzbtn" data-act="tzgo" data-v="${x.k}" data-op="e" data-d="${sd}">الحمد لله</button>`;
    return `<button class="tzdone" data-act="tzundo" data-v="${x.k}" data-d="${sd}">${I.check}</button>`;
  }
  return tzDone(d, x.k) ? `<button class="tzdone" data-act="tzundo" data-v="${x.k}" data-d="${d}">${I.check}</button>`
    : `<button class="tzbtn" data-act="tzgo" data-v="${x.k}" data-op="t">الحمد لله</button>`;
}
// the line under a task: its recorded time(s), or the hint
function tzSub(d, x){
  if(x.span){ const [, r] = tzSpan(d, x.k);
    if(r && r.s && r.e) return 'من '+tm(r.s)+' إلى '+tm(r.e)+' · '+Math.max(1, Math.round((new Date(r.e)-new Date(r.s))/6e4))+' دقيقة';
    if(r && r.s) return 'بدأ '+tm(r.s);
    if(r && r.old) return 'أُدّي';
    return x.s || ''; }
  const r = tzGet(d)[x.k];
  if(x.g==='fr') return r || tzOld(d, x.k) ? 'الحمد لله' : ''; // الصلوات: تثبيت الأداء فقط، والوقت محفوظ في الخلفية
  if(r && r.t) return 'أُدّي '+tm(r.t)+(x.s && x.k==='juz' ? ' · '+x.s : '');
  if(r || tzOld(d, x.k)) return 'أُدّي';
  return x.s || '';
}
const tzDoneItem = (d, x) => x.span ? (([,r]) => !!(r && (r.e || r.old)))(tzSpan(d, x.k)) : tzDone(d, x.k);
const tzLeft = () => { const d = ldate(); return tzItems(d).filter(x => !tzDoneItem(d, x)).length; };
const tzRow = (d, x, next) => `<div class="tzrow ${tzDoneItem(d,x)?'done':''} ${next?'next':''}">
  <div class="grow"><b>${esc(x.n)}${next?'<span class="tznext">التالي</span>':''}</b><small>${esc(tzSub(d,x))}</small></div>${tzCtl(d,x)}</div>`;
function tzHead(d){
  return `<div class="tzhead"><div class="hj">${hijriOf(d)}</div><div class="gd">${gdF.format(new Date(d+'T12:00:00'))}</div>
    <div class="vs">﴿ قَدۡ أَفۡلَحَ مَن زَكَّىٰهَا ﴾</div></div>`;
}
function fastDots(d){
  const fi = fastInfo(d); if(fi.day < 1 || fi.day > fi.n + 7) return '';
  const dots = Array.from({length:fi.n}, (_,i) => { const x = isoAdd(fi.start, i);
    return `<i class="${tzGet(x).fast?'on':x<d?'miss':x===d?'tod':''}"></i>`; }).join('');
  return `<button class="dpdots" data-act="tzfast" aria-label="تعديل برنامج الصيام">${dots}</button>
    <p class="small muted" style="margin:6px 0 2px">صُمتَ ${fi.done} من ${fi.n} يومًا · من ${fd(fi.start)} إلى ${fd(fi.end)}</p>`;
}
function tzStreak(test){ let d = ldate(), n = 0; if(!test(d)) d = isoAdd(d,-1); while(n<1000 && test(d)){ n++; d = isoAdd(d,-1); } return n; }
// average clock time (and qiyam length) over the last 7 days
function tzAvg(k){
  const xs = []; for(let i=0;i<7;i++){ const r = tzGet(isoAdd(ldate(),-i))[k]; if(r) xs.push(r); }
  if(k==='qiyam'){ const ok = xs.filter(r => r.s && r.e); if(!ok.length) return '';
    const s = ok.reduce((a,r)=>a+mins(r.s),0)/ok.length, len = ok.reduce((a,r)=>a+(new Date(r.e)-new Date(r.s))/6e4,0)/ok.length;
    return 'متوسط البدء هذا الأسبوع '+fmtMin(s)+' · المدة '+Math.round(len)+' دقيقة'; }
  const ok = xs.filter(r => r.t); if(!ok.length) return '';
  return 'متوسط الإنجاز هذا الأسبوع '+fmtMin(ok.reduce((a,r)=>a+mins(r.t),0)/ok.length);
}
/* ---------- التعلم: personal learning library ---------- */
const LDEF = [['book','قراءة كتاب','اسم الكتاب'],['expo','زيارة معرض','اسم المعرض'],['meet','مقابلة شخص','اسم الشخص'],['other','أمور أخرى','العنوان']];
const myL = () => { S.lr ||= {}; return (S.lr[SESSION] ||= {c: LDEF.map(([id,n,lbl])=>({id, n, lbl, items:[], d:today()}))}); };
const nrm = s => normName(s).toLowerCase();
function viewLearn(){
  const L = myL();
  if(UI.lc){
    const c = L.c.find(x=>x.id===UI.lc); if(!c){ UI.lc=null; return viewLearn(); }
    if(UI.li){
      const it = c.items.find(x=>x.id===UI.li); if(!it){ UI.li=null; return viewLearn(); }
      const ns = it.notes||[];
      return `<h1><bdi>${esc(it.n)}</bdi></h1>
        <div class="row" style="gap:6px;margin:-4px 0 12px"><span class="chip">${esc(c.n)}</span><span class="chip gray">أُضيف في ${fd(it.d)}</span></div>
        <div class="notesbox" style="margin-top:0"><b class="small">ما تعلّمته</b>
          ${ns.map((x,i)=>`<div class="note">${esc(x.txt)}<div class="row" style="justify-content:space-between;margin-top:4px"><small style="display:inline">${fd(x.d)}${x.e?' · عُدّلت '+fd(x.e):''}</small><button class="notedit" data-act="editlnote" data-v="${it.id}" data-i="${i}">تعديل</button></div></div>`).join('') || '<p class="small muted" style="margin:6px 0 0">لم تُضف ملحوظة بعد.</p>'}
          <textarea id="ln-${it.id}" rows="4" placeholder="اكتب ما تعلّمته"></textarea>
          <button class="btn block addline" style="margin-bottom:0" data-act="addlnote" data-v="${it.id}">حفظ</button>
        </div>`;
    }
    const q = nrm(UI.liq||''); const list = c.items.filter(x=>!q || nrm(x.n).includes(q)).slice().reverse();
    return `<h1>${esc(c.n)} <span class="muted small">(${c.items.length})</span></h1>
      <input class="search" type="search" placeholder="ابحث في ${esc(c.n)}" value="${esc(UI.liq||'')}" data-input="liq">
      <button class="btn block addline" data-act="newitem" data-v="${c.id}">${I.plus} ${esc(c.lbl||'العنوان')}</button>
      ${list.length?`<div class="list">${list.map(x=>`<button class="item" data-act="goli" data-v="${x.id}"><span class="avatar">${I.book}</span><span class="grow"><span class="t" style="display:block"><bdi>${esc(x.n)}</bdi></span><span class="s">${(x.notes||[]).length} ملحوظة · أُضيف في ${fd(x.d)}</span></span><span class="tarr" style="color:var(--muted);transform:scaleX(-1);display:grid">${I.back}</span></button>`).join('')}</div>`
        : `<div class="empty">${c.items.length?'لا توجد نتائج مطابقة.':'لم تُضف شيئًا هنا بعد.'}</div>`}`;
  }
  const q = nrm(UI.lq||''); const list = L.c.filter(x=>!q || nrm(x.n).includes(q));
  return `<h1>فكرة</h1><p class="small muted" style="margin-top:-6px">دوّن أفكارك وما تتعلمه، فتتكوّن لك مكتبتك.</p>
    <input class="search" type="search" placeholder="ابحث عن محتوى" value="${esc(UI.lq||'')}" data-input="lq">
    <button class="btn block addline" data-act="newlc">${I.plus} المحتوى</button>
    ${list.length?`<div class="list">${list.map(x=>`<button class="item" data-act="golc" data-v="${x.id}"><span class="avatar">${I.book}</span>
      <span class="grow"><span class="t" style="display:block"><bdi>${esc(x.n)}</bdi></span><span class="s">${x.items.length} عنصر</span></span><span class="tarr" style="color:var(--muted);transform:scaleX(-1);display:grid">${I.back}</span></button>`).join('')}</div>`
      : `<div class="empty">لا يوجد محتوى بهذا الاسم.</div>`}`;
}

/* one entry screen: brand on top, one card; when a workshop is open the card switches between check-in and sign-in */
function entryShell(card, mode){
  const seg = '';
  return `<div class="login"><div class="lmid"><div style="width:100%;max-width:440px">
    <div class="lhead"><img src="/icons/icon-192.png" alt=""><b>تزكية</b><span>أهلًا بك</span></div>
    ${seg}${card}</div></div></div>`;
}
const CI_LINK = /[?&]ci\b/.test(location.search);
function entryMode(){
  if(!wsForCheckin().length) return 'in';
  if(UI.staffLogin===true) return 'in';
  if(UI.staffLogin===false) return 'ci';
  /* participants reach check-in from the workshop link/QR (?ci) or on a check-in device; everyone else sees sign-in */
  return (kiosk() || CI_LINK) ? 'ci' : 'in';
}
function renderLogin(){
  document.querySelector('nav.tabs').hidden = true;
  $('#app').innerHTML = entryShell(`<form class="lcard" id="lf" autocomplete="on">
      <h1>دخول</h1><p class="sub">أدخل اسم المستخدم وكلمة المرور.</p>
      <label class="lfield"><span>اسم المستخدم</span><span class="box"><input name="u" autocomplete="username" required></span></label>
      <label class="lfield"><span>كلمة المرور</span><span class="box"><input name="p" type="password" inputmode="numeric" autocomplete="current-password" required><button type="button" class="eye" id="eye">إظهار</button></span></label>
      <button class="lbtn" type="submit">دخول</button>
      <p class="lerr" id="lerr" role="alert"></p>
    </form>`, 'in');
  const f = $('#lf');
  $('#eye').addEventListener('click', () => { const i=f.p; const show = i.type==='password'; i.type = show?'text':'password'; $('#eye').textContent = show?'إخفاء':'إظهار'; });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const u = USERS.find(x => normName(x.n)===normName(f.u.value));
    let ok = false;
    try{ ok = !!u && (await sha256('wbnk:'+normDigits(f.p.value)))===u.h; }catch(err){ $('#lerr').textContent='تعذّر التحقق في هذا المتصفح.'; return; }
    if(!ok){ $('#lerr').textContent='اسم المستخدم أو كلمة المرور غير صحيحة.'; f.p.value=''; f.p.focus(); return; }
    SESSION = u.n; try{ localStorage.setItem(SKEY, SESSION); localStorage.removeItem('ws_kiosk'); }catch(err){}
    UI.tab='home'; UI.cust=null; UI.req=null; NAV.length=0; render();
  });
}
function render(){
  document.title = 'تزكية';
  if(!SESSION){ if(!WS_READY){ renderLoading(); return; } if(entryMode()==='ci'){ renderCheckin(); return; } renderLogin(); return; }
  const app = $('#app');
  let body = '';
  const ONLY = onlyTab();
  if(ONLY) UI.tab = ONLY;
  const landing = false; // the customer journey is the first page now
  const isHome = UI.tab==='home' || (!!ONLY && !UI.sbD);
  document.querySelector('nav.tabs').hidden = !!ONLY;
  document.querySelector('.app').classList.toggle('nonav', !!ONLY);
  if(UI.tab==='notif') body = viewNotifs();
  else if(UI.tab==='home') body = viewLanding();
  else if(UI.tab==='task') body = viewTasks();
  else if(UI.tab==='tz') body = UI.jsec ? viewMine() : viewTazkiya();
  else if(UI.tab==='inv') body = viewWorkshops();
  else if(UI.tab==='learn') body = viewLearn();
  else if(UI.tab==='blagh') body = viewBlagh();
  else if(UI.tab==='sb') body = viewSababa();
  app.innerHTML = `
    <header class="top">
      ${ONLY?'':`<button class="brand" data-act="gohome" aria-label="الشاشة الرئيسية">${I.home}</button>`}
      ${isHome?`<button class="backbtn exitbtn" data-act="logout" aria-label="خروج من النظام">${I.logout}<span>خروج</span></button>`:`<button class="backbtn" data-act="goback" aria-label="رجوع">${I.back}<span>رجوع</span></button>`}
      ${ONLY?'':`<button class="iconbtn" data-act="settings" aria-label="الإعدادات">${I.gear}</button>
      <button class="iconbtn bell" style="margin-inline-start:auto" data-act="tab" data-v="notif" aria-label="التنبيهات">${I.bell}${notifications().length?`<span class="bdot">${notifications().length}</span>`:''}</button>`}
          </header>
    <main>${body}</main>`;
  const tabs = [['task','مهمة',I.task,tkLeft()],['tz','تزكية',I.sprout,0],['inv','ورشة',I.board,0],['learn','فكرة',I.idea,0],['blagh','مصابرة',I.blagh,0]];
  const nav = document.querySelector('nav.tabs'), sbBar = UI.tab==='sb';
  nav.classList.toggle('sbnav', sbBar); nav.style.setProperty('--n', onlyTab() ? 2 : 3);
  if(sbBar){ nav.hidden = false; document.querySelector('.app').classList.remove('nonav'); const T = UI.sbT || 'm';
    $('#tabs').innerHTML = [['m','الشهر',I.blagh],['d','الديون',I.wallet]].concat(onlyTab() ? [] : [['l','السجل',I.book]]).map(([k,l,ic]) => `<button data-act="sb_tab" data-v="${k}" ${T===k && !UI.sbD?'aria-current="page"':''}>${ic}<span>${l}</span></button>`).join(''); return; }
  $('#tabs').innerHTML = tabs.map(([k,l,ic,b]) => `<button data-act="tab" data-v="${k}" ${UI.tab===k?'aria-current="page"':''}>${ic}<span>${l}</span>${b?`<span class="badge">${b}</span>`:''}</button>`).join('');
}
