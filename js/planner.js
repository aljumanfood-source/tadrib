/* ---------- events ---------- */
/* ---------- مهمة (personal task planner), مصابرة (read-only schedule), تزكية (قيام الليل + الذكر) ---------- */
const MT = {general:['عامة','المهام العامة'], lesson:['درس','الدروس'], musabara:['مصابرة','المصابرات'], course:['دورة','الدورات القرآنية التفكرية'], visit:['زيارة','الزيارات']};
const SCHED = ['musabara','course','lesson']; // what مصابرة shows
I.blagh = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 3v3M16 3v3M7 13.5h3M14 13.5h3M7 17h3"/></svg>';
I.idea = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.6 10.8c.8.6 1.1 1.4 1.1 2.2h5c0-.8.3-1.6 1.1-2.2A6 6 0 0012 3z"/></svg>';
I.chev = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg>';
const myT = () => { S.mh ||= {}; return (S.mh[SESSION] ||= []); };
const mEnd = x => x.end || x.date;
const mRange = x => !!(x.date && x.end && x.end > x.date);
const mDays = x => Math.max(1, isoDiff(mEnd(x), x.date) + 1);
const mIn = (x, d) => !!x.date && x.date <= d && mEnd(x) >= d;
const mDaily = x => mRange(x) && x.daily!==false; // multi-day with a tick per day
const mProg = x => mDaily(x) ? Math.min(1, (x.checks||[]).length / mDays(x)) : (x.done ? 1 : 0);
const mSort = xs => [...xs].sort((a,b) => (a.date||'9').localeCompare(b.date||'9') || (a.time||'').localeCompare(b.time||'') || (b.prio==='high') - (a.prio==='high'));
const mChip = t => `<span class="blchip bl-t-${t}">${MT[t][0]}</span>`;
const mWhere = x => [x.time, x.place].filter(Boolean).map(esc).join(' · ');
const mDayWord = n => n===1 ? 'يوم' : n===2 ? 'يومان' : n<=10 ? 'أيام' : 'يومًا';
// a task is finished when ticked; a multi-day one also when its last day has passed
function mStatus(x){
  const t = ldate();
  if(x.done) return 'done';
  if(x.st==='planned' || x.st==='active') return x.st; // set by hand in the form
  if(!x.date || x.date > t) return 'planned';
  if(mEnd(x) < t) return mDaily(x) && mProg(x) >= 1 ? 'done' : 'late';
  return 'active';
}
const MST = {planned:'مخطط', active:'جارٍ', done:'منجز', late:'متأخر'};
const mSt = x => { const s = mStatus(x); return `<span class="blst ${s}">${MST[s]}</span>`; };
const mBar = x => mDaily(x) ? `<span class="row" style="gap:6px;margin:0"><span class="blbar grow"><i style="width:${Math.round(mProg(x)*100)}%"></i></span><small class="muted">${Math.round(mProg(x)*100)}%</small></span>` : '<span class="muted">—</span>';
// ticked today? (a multi-day task is ticked per day)
const mTicked = (x, d) => mDaily(x) ? (x.checks||[]).includes(d) : !!x.done;
const tkLeft = () => { const t = ldate(); return myT().filter(x => !x.done && x.date && x.date <= t && (mIn(x,t) || mEnd(x) < t) && !mTicked(x,t)).length; };

/* home */
function blNextCard(){
  const t = ldate(), xs = mSort(myT().filter(x => SCHED.includes(x.type) && x.date && mStatus(x)!=='done'));
  const up = xs.filter(x => x.date > t), run = xs.filter(x => mIn(x, t));
  const x = up[0] || run[0];
  if(!x) return `<button class="blnext" data-act="open" data-v="task"><span class="ey">البرنامج القادم</span><h2>لا يوجد برنامج قادم بعد</h2>
    <span class="meta">سجّل في «مهمة» درسًا أو مصابرة أو دورة، وسيظهر موعده هنا.</span></button>`;
  const d = isoDiff(x.date, t);
  const when = d > 0
    ? `<span class="blcount"><span>بعد</span><b>${d}</b><span>${mDayWord(d)}</span></span>`
    : `<span class="blcount"><span>جارٍ الآن · اليوم</span><b>${isoDiff(t, x.date)+1}</b><span>من ${mDays(x)}</span></span>`;
  const nx = up.find(y => y!==x);
  return `<button class="blnext" data-act="bl_view" data-v="${x.id}">
    <span class="ey">${d > 0 ? 'البرنامج القادم' : 'البرنامج الحالي'}</span>
    <h2><bdi>${esc(x.title)}</bdi></h2>
    <span class="meta">${mChip(x.type)}<span>${fd(x.date)}${mRange(x) ? ' ← '+fd(x.end) : ''}</span>${mWhere(x)?`<span>${mWhere(x)}</span>`:''}</span>
    ${when}
    ${nx ? `<span class="then">ثم: <bdi>${esc(nx.title)}</bdi> · ${fd(nx.date)}</span>` : ''}</button>`;
}
function homeRows(){
  const t = ldate(), T = tkS(t);
  const nextS = mSort(myT().filter(x => SCHED.includes(x.type) && x.date && mStatus(x)!=='done' && mEnd(x) >= t))[0];
  const left = tkLeft();
  const rows = [
    ['task','مهمة', I.task, left ? `${left} ${left===1?'مهمة باقية':'مهام باقية'} اليوم` : 'خطّط مهامك وتابعها', left],
    ['tz','تزكية', I.sprout, `قيام الليل ${T.q[t] ? '✓ الليلة' : 'لم يُسجَّل الليلة'} · الذكر ${tkDzDone(t)} من ${T.dz.length}`, 0],
    ['inv','ورشة', I.board, 'ورش العمل والحضور', 0],
    ['learn','فكرة', I.idea, 'دوّن أفكارك وما تتعلمه', 0],
    ['blagh','مصابرة', I.blagh, nextS ? 'القادم: '+esc(nextS.title) : 'جدول الدروس والمصابرات والدورات', 0],
    ['sb','سَبَبًا', I.wallet, sbHomeSub(), 0]
  ];
  return `<div class="hrows">${rows.map(([k,n,ic,sub,b]) => `<button class="hrow" data-act="open" data-v="${k}">
    <span class="hic">${ic}</span><span class="grow"><b>${n}</b><small>${sub}</small></span>${b?`<span class="hbadge">${b}</span>`:''}${I.chev}</button>`).join('')}</div>`;
}

/* مهمة */
function viewTasks(){
  if(UI.mid){ const x = myT().find(y => y.id===UI.mid); if(x) return viewTaskItem(x); UI.mid = null; }
  const t = ldate(), tm1 = isoAdd(t, 1), all = myT(), F = UI.mF || '';
  const xs = mSort(all.filter(x => !F || x.type===F));
  const open = xs.filter(x => mStatus(x)!=='done');
  const groups = [
    ['late', 'متأخرة', open.filter(x => mStatus(x)==='late')],
    ['today', 'اليوم · '+wdayF.format(new Date(t+'T12:00:00')), open.filter(x => mIn(x, t))],
    ['tom', 'غدًا', open.filter(x => x.date===tm1)],
    ['up', 'القادمة', open.filter(x => x.date > tm1)],
    ['none', 'بلا موعد', open.filter(x => !x.date)]
  ];
  const done = xs.filter(x => mStatus(x)==='done').reverse();
  const todayN = all.filter(x => mIn(x,t) && !x.done), todayDone = todayN.filter(x => mTicked(x,t)).length;
  const row = x => { const on = mTicked(x, t) || mStatus(x)==='done';
    const sub = [mChip(x.type), x.date && !mIn(x,t) ? `<span>${fd(x.date)}</span>` : '', mDaily(x) ? `<span>اليوم ${Math.max(1,Math.min(mDays(x), isoDiff(t, x.date)+1))} من ${mDays(x)}</span>` : '', mWhere(x) ? `<span>${mWhere(x)}</span>` : ''].join('');
    return `<div class="mrow ${on?'on':''} ${x.prio==='high'?'hi':''}">
      <button class="mchk" data-act="mh_tick" data-v="${x.id}" aria-pressed="${on}" aria-label="${on?'إلغاء الإنجاز':'تم'}">${on?I.check:''}</button>
      ${x.img ? `<img class="mthumb" src="${esc(x.img)}" alt="">` : ''}<button class="grow mtx" data-act="mh_open" data-v="${x.id}"><b><bdi>${esc(x.title)}</bdi></b><span class="msub">${sub}</span></button>
      <button class="mmore" data-act="mh_menu" data-v="${x.id}" aria-label="تعديل أو حذف">⋯</button></div>`; };
  const fil = [['','الكل'], ...Object.keys(MT).map(k => [k, MT[k][0]])].map(([k,l]) => `<button data-act="mh_f" data-v="${k}" aria-pressed="${F===k}">${l}</button>`).join('');
  const body = groups.filter(g => g[2].length).map(([k,l,g]) => `<h2 class="msec ${k==='late'?'bad':''}">${l}<span>${g.length}</span></h2><div class="mlist">${g.map(row).join('')}</div>`).join('');
  return `<h1 style="margin-bottom:2px">مهمة</h1><p class="small muted" style="margin:0">${hijriOf(t)} · ${todayN.length ? `أنجزت ${todayDone} من ${todayN.length} اليوم` : 'لا مهام لليوم بعد'}</p>
    ${todayN.length ? `<div class="tzprog"><i style="width:${Math.round(todayDone/todayN.length*100)}%"></i></div>` : '<div style="height:12px"></div>'}
    <form class="mquick" id="mq"><input id="mqt" name="t" placeholder="أضف مهمة لليوم…" autocomplete="off" aria-label="عنوان المهمة"><button class="btn" type="submit" aria-label="إضافة سريعة">${I.plus}</button></form>
    <div class="blfil">${fil}</div>
    ${body || `<div class="empty">لا مهام هنا. اكتب مهمة في الخانة أعلاه، أو اضغط «إضافة مهمة» لتسجيل درس أو مصابرة أو دورة أو زيارة بتاريخها ووقتها ومكانها.</div>`}
    ${done.length ? `<details class="mdone"><summary>المنجزة (${done.length})</summary><div class="mlist">${done.slice(0,60).map(row).join('')}</div></details>` : ''}
    <div style="height:64px"></div><button class="fab" data-act="mh_new">${I.plus} إضافة مهمة</button>`;
}
function viewTaskItem(x){
  const t = ldate(), n = mDays(x);
  const grid = mDaily(x) && n <= 400 ? `<h2 style="font-size:.95rem;margin:14px 0 2px">أيام البرنامج · ${(x.checks||[]).length} من ${n}</h2>
    <p class="small muted" style="margin:0">اضغط اليوم الذي أتممت فيه.</p>
    <div class="bldays">${[...Array(n)].map((_,i) => { const d = isoAdd(x.date, i), on = (x.checks||[]).includes(d);
      return `<button class="${on?'on':''} ${d>t?'fut':''} ${d===t?'now':''}" data-act="mh_day" data-v="${d}" aria-pressed="${on}" title="${fd(d)}">${i+1}</button>`; }).join('')}</div>` : '';
  return `<h1><bdi>${esc(x.title)}</bdi></h1>
    <div class="row" style="gap:6px;margin-bottom:10px">${mChip(x.type)}${mSt(x)}${x.prio==='high'?'<span class="chip amber">مهمة جدًا</span>':''}${mRange(x) ? `<span class="chip gray">${n} ${mDayWord(n)}</span>` : ''}</div>
    <div class="card"><dl class="kv">${x.date ? `<dt>${mRange(x)?'يبدأ':'التاريخ'}</dt><dd>${fd(x.date)} · ${hijriOf(x.date)}</dd>` : '<dt>التاريخ</dt><dd>بلا موعد</dd>'}
      ${mRange(x) ? `<dt>ينتهي</dt><dd>${fd(x.end)} · ${hijriOf(x.end)}</dd>` : ''}
      <dt>الوقت</dt><dd>${x.time ? `<bdi>${esc(x.time)}</bdi>` : '—'}</dd><dt>المكان</dt><dd>${x.place ? `<bdi>${esc(x.place)}</bdi>` : '—'}</dd></dl>
      ${mDaily(x) ? mBar(x) : ''}
      ${x.notes ? `<p style="margin:10px 0 0;white-space:pre-wrap">${esc(x.notes)}</p>` : ''}
      ${x.img ? `<img class="mimg" style="margin-top:12px" src="${esc(x.img)}" alt="صورة المهمة">` : ''}${grid}</div>
    <div class="row"><button class="btn amber grow" data-act="mh_edit" data-v="${x.id}">تعديل</button>
      <button class="btn ${x.done?'ghost':''}" style="flex:none" data-act="mh_tick" data-v="${x.id}" data-all="1">${x.done ? 'إعادة فتحها' : 'أنهيتها'}</button>
      <button class="btn bad" style="flex:none" data-act="mh_del" data-v="${x.id}">حذف</button></div>`;
}
function mhForm(x){
  const ty = x ? x.type : (UI.mF || 'general');
  const types = Object.keys(MT).map(k => `<label class="bl-t-${k}"><input type="radio" name="type" value="${k}" ${k===ty?'checked':''}>${MT[k][0]}</label>`).join('');
  const st = x ? (x.done ? 'done' : (x.st||'auto')) : 'auto';
  sheet(x ? 'تعديل المهمة' : 'مهمة جديدة', `
    <div class="bltypes">${types}</div>
    <label class="field"><span>العنوان</span><input name="title" required value="${esc(x?.title||'')}" placeholder="مثال: مصابرة قيام الليل ٤٠ يومًا"></label>
    <div class="blrow2"><label class="field"><span>يبدأ</span><input type="date" name="date" value="${x ? (x.date||'') : ldate()}"></label>
      <label class="field"><span>ينتهي (للمدة)</span><input type="date" name="end" value="${x?.end||''}"></label></div>
    <div class="blrow2"><label class="field"><span>الوقت</span><input name="time" value="${esc(x?.time||'')}" placeholder="بعد الفجر، 8:30 م"></label>
      <label class="field"><span>المكان أو الرابط</span><input name="place" value="${esc(x?.place||'')}" placeholder="المسجد، زووم…"></label></div>
    <div class="blrow2"><label class="field"><span>الحالة</span><select name="st">${[['auto','تلقائية حسب التاريخ'],['planned','مخطط'],['active','جارٍ'],['done','منجز']].map(([k,l]) => `<option value="${k}" ${k===st?'selected':''}>${l}</option>`).join('')}</select></label>
      <label class="field"><span>متابعة يومية</span><select name="daily"><option value="1">نعم، أعلّم كل يوم</option><option value="0" ${x ? (x.daily===false?'selected':'') : (ty==='lesson'||ty==='visit'?'selected':'')}>لا</option></select></label></div>
    <label class="field"><span>الأولوية</span><select name="prio"><option value="">عادية</option><option value="high" ${x?.prio==='high'?'selected':''}>مهمة جدًا</option></select></label>
    <label class="field"><span>الورد والأهداف والملاحظات</span><textarea name="notes" rows="3">${esc(x?.notes||'')}</textarea></label>
    <div class="field"><span>صورة (اختيارية)</span>
      <div id="mpv">${x?.img ? `<img class="mimg" src="${esc(x.img)}" alt="">` : ''}</div>
      <div class="row" style="gap:8px"><label class="btn ghost grow" style="display:flex;align-items:center;justify-content:center;cursor:pointer"><span id="mflbl">${x?.img ? 'تغيير الصورة' : 'إضافة صورة'}</span><input type="file" accept="image/*" id="mfile" hidden></label>
      <button type="button" class="btn bad" id="mprm" ${x?.img ? '' : 'hidden'}>إزالة</button></div>
      <input type="hidden" name="img" id="mimgv" value="${esc(x?.img||'')}"></div>
    ${x ? `<button type="button" class="btn bad block" style="margin-bottom:10px" data-act="mh_del" data-v="${x.id}">حذف المهمة</button>` : ''}`,
  f => {
    const title = (f.title||'').trim(); if(!title){ toast('اكتب عنوان المهمة'); return false; }
    if($('#sf').dataset.busy){ toast('انتظر حتى تجهز الصورة'); return false; }
    let end = f.date && f.end && f.end > f.date ? f.end : '';
    const rec = {type:f.type||ty, title, date:f.date||'', end, time:(f.time||'').trim(), place:(f.place||'').trim(), prio:f.prio||'', notes:(f.notes||'').trim(),
      st:f.st==='done' ? 'auto' : f.st, daily:f.daily!=='0', done:f.st==='done', img:f.img||''};
    if(x){ Object.assign(x, rec); x.checks = (x.checks||[]).filter(d => end && d >= x.date && d <= end); toast('حُفظ التعديل'); }
    else { myT().push({id:nid('m'), ...rec, checks:[]}); toast('أُضيفت المهمة'); }
  });
  // lessons and visits usually need no daily tracking
  const mf = $('#sf');
  $('#mfile').addEventListener('change', async e => {
    const file = e.target.files[0]; if(!file) return;
    mf.dataset.busy = '1'; $('#mpv').innerHTML = '<p class="small muted">جارٍ تجهيز الصورة…</p>';
    try{ const url = await compressImg(file, 900, 120000); $('#mimgv').value = url; $('#mpv').innerHTML = `<img class="mimg" src="${url}" alt="">`; $('#mprm').hidden = false; $('#mflbl').textContent = 'تغيير الصورة'; }
    catch(err){ $('#mpv').innerHTML = ''; toast('تعذّرت قراءة الصورة'); }
    delete mf.dataset.busy; e.target.value = '';
  });
  $('#mprm').addEventListener('click', () => { $('#mimgv').value = ''; $('#mpv').innerHTML = ''; $('#mprm').hidden = true; $('#mflbl').textContent = 'إضافة صورة'; });
  if(!x){ const sf = $('#sf'); sf.addEventListener('change', e => { if(e.target.name==='type') sf.elements.daily.value = ['lesson','visit','general'].includes(e.target.value) ? '0' : '1'; }); }
}

/* مصابرة: read-only schedule built from مهمة */
function viewBlagh(){
  if(UI.blid){ const x = myT().find(y => y.id===UI.blid); if(x) return viewBlItem(x); UI.blid = null; }
  const mode = UI.blMode || 'table', F = SCHED.includes(UI.blF) ? UI.blF : '';
  const xs = mSort(myT().filter(x => SCHED.includes(x.type) && x.date && (!F || x.type===F)));
  const seg = [['table','جدول'],['board','لوحة'],['week','أسبوع']].map(([k,l]) => `<button data-act="bl_mode" data-v="${k}" aria-pressed="${mode===k}">${l}</button>`).join('');
  const fil = [['','الكل'], ...SCHED.map(k => [k, MT[k][0]])].map(([k,l]) => `<button data-act="bl_f" data-v="${k}" aria-pressed="${F===k}">${l}</button>`).join('');
  let body = '';
  if(!xs.length) body = `<div class="empty">لا يوجد في الجدول شيء بعد. ما تسجّله في «مهمة» من دروس ومصابرات ودورات بموعدها يظهر هنا تلقائيًا.</div>`;
  else if(mode==='table'){
    body = `<div class="bltbl"><table><thead><tr><th>العنوان</th><th>من</th><th>إلى</th><th>الوقت والمكان</th><th>الإنجاز</th><th>الحالة</th></tr></thead><tbody>${
      (F ? [F] : SCHED).map(g => { const gi = xs.filter(x => x.type===g); if(!gi.length) return '';
        return `<tr class="grp bl-t-${g}"><td colspan="6">${MT[g][1]} · ${gi.length}</td></tr>` + gi.map(x => `<tr data-act="bl_view" data-v="${x.id}">
          <td><b><bdi>${esc(x.title)}</bdi></b></td><td class="n">${fd(x.date)}</td><td class="n">${mRange(x) ? fd(x.end) : '—'}</td>
          <td>${mWhere(x) || '<span class="muted">—</span>'}</td><td style="min-width:110px">${mBar(x)}</td><td>${mSt(x)}</td></tr>`).join(''); }).join('')}</tbody></table></div>`;
  }
  else if(mode==='board'){
    const cols = [['planned','مخطط'],['active','جارٍ'],['done','منجز']];
    body = `<div class="blboard">${cols.map(([s,l]) => { const ci = xs.filter(x => (mStatus(x)==='late' ? 'active' : mStatus(x))===s);
      return `<div class="blcol"><h3>${l}<span>${ci.length}</span></h3>${ci.map(x => `<button class="blcard" data-act="bl_view" data-v="${x.id}">
        <span class="r">${mChip(x.type)}<span>${fd(x.date)}</span></span><b><bdi>${esc(x.title)}</bdi></b>${mDaily(x) ? mBar(x) : ''}
        ${mWhere(x) ? `<span class="r"><span>${mWhere(x)}</span></span>` : ''}</button>`).join('') || '<div class="empty" style="padding:12px">—</div>'}</div>`; }).join('')}</div>`;
  }
  else {
    const t = ldate(), w0 = isoAdd(weekStart(t), 7*(UI.blW||0));
    const days = [...Array(7)].map((_,i) => isoAdd(w0, i));
    body = `<div class="blwnav"><button class="btn ghost" data-act="bl_w" data-v="-1" aria-label="الأسبوع السابق">→</button>
      <b>${fd(days[0])} – ${fd(days[6])}</b><button class="btn ghost" data-act="bl_w" data-v="1" aria-label="الأسبوع التالي">←</button>
      ${UI.blW ? '<button class="btn ghost" data-act="bl_w" data-v="0">هذا الأسبوع</button>' : ''}</div>
      <div class="blweek">${days.map(d => `<div class="blday ${d===t?'now':''}"><header><b>${wdayF.format(new Date(d+'T12:00:00'))}</b><span>${hijriOf(d)}</span></header>
        ${xs.filter(x => mIn(x,d)).map(x => `<button class="blpill bl-t-${x.type} ${mRange(x) && (x.checks||[]).includes(d)?'tick':''}" data-act="bl_view" data-v="${x.id}"><bdi>${esc(x.title)}</bdi>${x.time?`<br><small class="muted">${esc(x.time)}</small>`:''}</button>`).join('')}</div>`).join('')}</div>`;
  }
  return `<h1 style="margin-bottom:2px">مصابرة</h1><p class="small muted" style="margin:0 0 12px">جدول الدروس والمصابرات والدورات القرآنية التفكرية. للاطلاع فقط، والتسجيل يكون في «مهمة».</p>
    <div class="seg-tabs">${seg}</div><div class="blfil">${fil}</div>${body}`;
}
function viewBlItem(x){
  const t = ldate(), n = mDays(x);
  const grid = mDaily(x) && n <= 400 ? `<h2 style="font-size:.95rem;margin:14px 0 2px">أيام البرنامج · ${(x.checks||[]).length} من ${n}</h2>
    <div class="bldays ro">${[...Array(n)].map((_,i) => { const d = isoAdd(x.date, i), on = (x.checks||[]).includes(d);
      return `<span class="${on?'on':''} ${d>t?'fut':''} ${d===t?'now':''}" title="${fd(d)}">${i+1}</span>`; }).join('')}</div>` : '';
  return `<h1><bdi>${esc(x.title)}</bdi></h1>
    <div class="row" style="gap:6px;margin-bottom:10px">${mChip(x.type)}${mSt(x)}${mRange(x) ? `<span class="chip gray">${n} ${mDayWord(n)}</span>` : ''}</div>
    <div class="card"><dl class="kv"><dt>${mRange(x)?'يبدأ':'الموعد'}</dt><dd>${fd(x.date)} · ${hijriOf(x.date)}</dd>${mRange(x) ? `<dt>ينتهي</dt><dd>${fd(x.end)} · ${hijriOf(x.end)}</dd>` : ''}
      ${x.time ? `<dt>الوقت</dt><dd><bdi>${esc(x.time)}</bdi></dd>` : ''}${x.place ? `<dt>المكان</dt><dd><bdi>${esc(x.place)}</bdi></dd>` : ''}</dl>
      ${mDaily(x) ? mBar(x) : ''}
      ${x.notes ? `<p style="margin:10px 0 0;white-space:pre-wrap">${esc(x.notes)}</p>` : ''}
      ${x.img ? `<img class="mimg" style="margin-top:12px" src="${esc(x.img)}" alt="">` : ''}${grid}</div>
    <p class="small muted">لتعديل هذا البرنامج أو تعليم أيامه افتحه من «مهمة».</p>`;
}

/* سببا: المحفظة الشهرية (دخل، مصاريف، أقساط، فائض، ديون) */
I.wallet = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7.5V18a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-3"/><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v2.5"/><path d="M4 7.5h15a1 1 0 0 1 1 1V12h-4a2 2 0 0 0 0 4h4"/></svg>';
const SB_MN = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const SB_EXP = ['صدقات','كهرباء','ماء','وقود','مؤنة البيت','إنترنت'];
