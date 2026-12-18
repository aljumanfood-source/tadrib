const sbFmt = n => Math.round(n).toLocaleString('en-US');
const sbNum = v => { const x = parseFloat(String(v??'').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g,'')); return isFinite(x) && x > 0 ? Math.round(x*100)/100 : 0; };
const sbUid = () => Math.random().toString(36).slice(2,9);
const sbClone = o => JSON.parse(JSON.stringify(o));
const sbSum = a => a.reduce((t,x) => t + (+x.a||0), 0);
const sbCur = () => ldate().slice(0,7);
const sbAdd = (k,n) => { let [y,m] = k.split('-').map(Number); m += n; y += Math.floor((m-1)/12); m = ((m-1)%12+12)%12+1; return y+'-'+String(m).padStart(2,'0'); };
const sbDiff = (a,b) => { const [y1,m1] = a.split('-').map(Number), [y2,m2] = b.split('-').map(Number); return (y2-y1)*12 + (m2-m1); };
const sbLab = k => { const [y,m] = k.split('-').map(Number); return SB_MN[m-1]+' '+y; };
const sbLabS = k => { const [y,m] = k.split('-').map(Number); return SB_MN[m-1]+' '+String(y).slice(2); };
/* debts set up for a user by the owner; added once, the first time that user opens سَبَبًا with no debts */
const SB_SEED = {'فهد':[['علي',6450],['حمد',1700],['أحمد',1000],['خميس',2030],['آسيا',1800],['فهد',100],['خليل',640],['نصر',500],['سعيد',150],['حمود',150],['بخيت',200],['رائد',300]]};
const sbS = () => { const B = sbS0(); if(!B.seeded && SB_SEED[SESSION]){ if(!B.debts.length) SB_SEED[SESSION].forEach(([n,a],i) => B.debts.push({id:sbUid(), n, a, p:i+1})); B.seeded = true; save(); } return B; };
const sbS0 = () => { S.sb ||= {}; return (S.sb[SESSION] ||= {start:sbCur(), inst:[], debts:[], pays:[], months:{[sbCur()]:{inc:[{id:'sal',n:'الراتب',a:0,rep:true,sal:true}], exp:SB_EXP.map(n => ({id:sbUid(), n, a:0, rep:true})), sp:{s:0,i:0,d:0}, closed:false}}}); };
let sbDraft = {};
function sbGetM(k){
  const B = sbS(); if(B.months[k]) return B.months[k];
  const ks = Object.keys(B.months).filter(x => x < k).sort();
  if(!ks.length) return {inc:[{id:'sal',n:'الراتب',a:0,rep:true,sal:true}], exp:[], sp:{s:0,i:0,d:0}, closed:false};
  const b = B.months[ks[ks.length-1]];
  return {inc:sbClone(b.inc.filter(x => x.rep)), exp:sbClone(b.exp.filter(x => x.rep)), sp:{...b.sp}, closed:false};
}
const sbMat = k => { const B = sbS(); return B.months[k] || (B.months[k] = sbClone(sbGetM(k))); };
const sbLater = k => { const B = sbS(); return Object.keys(B.months).filter(x => x > k && !B.months[x].closed).map(x => B.months[x]); };
const sbInst = k => { const B = sbS(), m = B.months[k]; if(m && m.instSnap) return m.instSnap; return B.inst.filter(x => x.s <= k && k <= x.e).map(x => ({id:x.id, n:x.n, a:x.a, e:x.e})); };
function sbTot(k){
  const m = sbGetM(k), inc = sbSum(m.inc), exp = sbSum(m.exp) + sbSum(sbInst(k)), sur = inc - exp, p = Math.max(0, sur);
  const r = v => Math.round(p*v)/100, s = r(m.sp.s), i = r(m.sp.i), d = r(m.sp.d);
  return {inc, exp, sur, p, s, i, d, free:Math.max(0, Math.round((p-s-i-d)*100)/100)};
}
function sbClosePast(){
  const B = sbS(); let ch = false;
  for(let k = B.start; k < sbCur(); k = sbAdd(k,1)){ const m = sbMat(k); if(!m.closed){ m.instSnap = sbInst(k); m.closed = true; ch = true; } }
  return ch;
}
const sbOpen = k => k >= sbCur() && !sbGetM(k).closed;
const sbPaid = id => sbS().pays.filter(p => p.d===id).reduce((t,p) => t + p.a, 0);
const sbDebts = () => sbS().debts.slice().sort((a,b) => (a.p-b.p) || a.n.localeCompare(b.n));
function sbSched(){
  const B = sbS(), c = sbCur(), bal = {}, plan = {}, by = {}, end = {}, left = {};
  for(const d of B.debts){ bal[d.id] = Math.max(0, d.a - sbPaid(d.id)); plan[d.id] = []; }
  for(const p of B.pays.slice().sort((a,b) => a.k < b.k ? -1 : 1)){ if(!plan[p.d]) continue; plan[p.d].push({k:p.k, a:p.a, paid:true}); (by[p.k] ||= []).push({d:p.d, a:p.a, paid:true}); end[p.d] = p.k; }
  const ds = sbDebts(); let k = c;
  for(let n = 0; n < 240 && ds.some(d => bal[d.id] > 0.004); n++, k = sbAdd(k,1)){
    let b = sbTot(k).d;
    if(k===c) b -= B.pays.filter(p => p.k===c).reduce((t,p) => t + p.a, 0);
    b = Math.max(0, b);
    for(const d of ds){ if(b <= 0) break; const a = Math.min(bal[d.id], b); if(a <= 0) continue;
      plan[d.id].push({k, a, paid:false}); (by[k] ||= []).push({d:d.id, a, paid:false}); bal[d.id] -= a; b -= a; end[d.id] = k; }
    if(b > 0 && !ds.some(d => bal[d.id] > 0.004)) left[k] = b;
  }
  for(const d of B.debts) if(bal[d.id] > 0.004) end[d.id] = null;
  return {plan, by, end, left};
}
function sbHomeSub(){ const t = sbTot(sbCur()); return (t.sur < 0 ? 'عجز ' : 'الفائض ') + sbFmt(t.sur) + ' ريال هذا الشهر'; }

function viewSababa(){
  if(sbClosePast()) save();
  if(!UI.sbV || UI.sbV < sbS().start) UI.sbV = sbCur() < sbS().start ? sbS().start : sbCur();
  if(UI.sbD) return sbVSched(UI.sbD);
  let T = UI.sbT || 'm'; if(T==='l' && onlyTab()) T = UI.sbT = 'm';
  return `<div class="sb"><h1 style="margin-bottom:2px">سَبَبًا</h1><p class="sb-sub">محفظتك المالية، أدرها بحكمة</p>
  ${T==='m' ? sbVMonth() : T==='d' ? sbVDebts() : sbVLog()}</div>`;
}
function sbRows(l, arr, ed, prev){
  return arr.map(x => {
    const p = prev && prev.find(y => y.n===x.n), up = p && x.a > p.a ? `<div class="sb-note sb-up">أعلى من الشهر الماضي بـ ${sbFmt(x.a-p.a)} ريال</div>` : '';
    return `<div class="sb-row">${x.sal ? `<span class="sb-nm">${esc(x.n)}</span>` : `<input aria-label="الاسم" value="${esc(x.n)}" data-sbl="${l}" data-id="${x.id}" data-f="n" ${ed?'':'disabled'} placeholder="اسم البند">`}
    <input type="number" inputmode="decimal" aria-label="المبلغ" value="${x.a||''}" placeholder="0" data-sbl="${l}" data-id="${x.id}" data-f="a" ${ed?'':'disabled'}>
    ${x.sal ? '<span></span>' : `<label class="sb-rep"><input type="checkbox" data-sbl="${l}" data-id="${x.id}" data-f="rep" ${x.rep?'checked':''} ${ed?'':'disabled'}>شهريًا</label>`}
    ${ed && !x.sal ? `<button class="sb-x" data-act="sb_del" data-l="${l}" data-v="${x.id}" aria-label="حذف">×</button>` : '<span></span>'}${up}</div>`;
  }).join('') || '<p class="sb-empty">لا توجد بنود.</p>';
}
function sbVMonth(){
  const B = sbS(), k = UI.sbV, c = sbCur(), m = sbGetM(k), t = sbTot(k), ed = sbOpen(k), inst = sbInst(k), sc = sbSched(), pv = k > B.start ? sbGetM(sbAdd(k,-1)) : null;
  const st = m.closed ? '<span class="sb-chip lock">مقفل · للاطلاع فقط</span>' : k===c ? '' : k > c ? '<span class="sb-chip">قادم · تقديري</span>' : '';
  const mx = Math.max(t.inc, t.exp, 1), p = t.p || 1, seg = (v,cl) => `<i style="width:${v/p*100}%;background:var(${cl})"></i>`;
  const spIn = (f,n,cl,am) => `<div class="sb-spb" style="--c:var(${cl})"><span class="lb">${n}</span><div class="sb-two">
    <label class="sb-pc"><input type="number" inputmode="decimal" value="${m.sp[f] ? Math.round(m.sp[f]*10)/10 : ''}" placeholder="0" data-sbl="sp" data-f="${f}" ${ed&&t.p>0?'':'disabled'} aria-label="نسبة ${n}"></label>
    <label class="sb-rs"><input type="number" inputmode="decimal" value="${am ? Math.round(am*100)/100 : ''}" placeholder="0" data-sbl="sp" data-u="a" data-f="${f}" ${ed&&t.p>0?'':'disabled'} aria-label="مبلغ ${n}"></label></div></div>`;
  const used = m.sp.s + m.sp.i + m.sp.d;
  const pays = (sc.by[k]||[]).map(r => { const d = B.debts.find(x => x.id===r.d); if(!d) return '';
    if(r.paid) return `<div class="sb-pay"><span><b>${esc(d.n)}</b> · ${sbFmt(r.a)} ريال</span><span class="sb-ok">مدفوع ✓</span>${k===c ? `<button class="sb-btn gh" data-act="sb_undo" data-v="${r.d}">تراجع</button>` : '<span></span>'}</div>`;
    if(k===c) return `<div class="sb-pay"><span><b>${esc(d.n)}</b> <span class="sb-hd">المقترح ${sbFmt(r.a)}</span></span><input type="number" inputmode="decimal" value="${esc(sbDraft[r.d] ?? Math.round(r.a*100)/100)}" data-sbpay="${r.d}" aria-label="المبلغ المدفوع"><button class="sb-btn" data-act="sb_done" data-v="${r.d}" data-a="${r.a}">تم</button></div>`;
    return `<div class="sb-pay"><span><b>${esc(d.n)}</b> · ${sbFmt(r.a)} ريال</span><span class="sb-est">تقديري</span><span></span></div>`; }).join('');
  return `<div class="sb-nav"><button class="sb-ib" data-act="sb_mon" data-v="-1" ${k<=B.start?'disabled':''} aria-label="الشهر السابق">›</button><h2>${sbLab(k)}${st}</h2><button class="sb-ib" data-act="sb_mon" data-v="1" ${sbDiff(c,k)>=36?'disabled':''} aria-label="الشهر التالي">‹</button></div>
  <section class="sb-card"><div class="sb-ch"><h3>الدخل</h3><span class="sb-tot">${sbFmt(t.inc)} ريال</span></div>
    ${sbRows('inc', m.inc, ed, null)}${ed ? '<button class="sb-add" data-act="sb_add" data-l="inc">+ إضافة دخل</button>' : ''}</section>
  <section class="sb-card sb-hero">
    <div class="sb-hd">${t.sur<0?'العجز':'الفائض'} هذا الشهر</div>
    <div class="sb-big ${t.sur<0?'sb-neg':'sb-pos'}">${sbFmt(t.sur)} <small>ريال</small></div>
    <div class="sb-eq">الدخل ${sbFmt(t.inc)} − المصاريف ${sbFmt(t.exp)}</div>
    <div class="sb-split">${seg(t.s,'--sbt')}${seg(t.i,'--amber')}${seg(t.d,'--bad')}</div>
    <div class="sb-leg"><span style="--c:var(--sbt)">ادّخار ${sbFmt(t.s)}</span><span style="--c:var(--amber)">تثمير ${sbFmt(t.i)}</span><span style="--c:var(--bad)">قضاء دين ${sbFmt(t.d)}</span>${t.free>0?`<span style="--c:var(--line)">غير موزّع ${sbFmt(t.free)}</span>`:''}</div>
  </section>
  <section class="sb-card"><div class="sb-ch"><h3>الأقساط الشهرية</h3><span class="sb-tot">${sbFmt(sbSum(inst))} ريال</span></div>
    ${inst.map(x => { const g = B.inst.find(y => y.id===x.id), e2 = ed && g, left = sbDiff(k, x.e) + 1, op = UI.sbI===x.id;
      return `<div class="sb-ir${op?' op':''}"><button class="sb-irh" data-act="sb_ied" data-v="${x.id}"><b>${esc(x.n)}</b><span class="am">${sbFmt(x.a)} ريال</span><span class="ch">${op?'▴':'▾'}</span></button>
      ${op ? `<div class="sb-ird"><span>يبدأ: <b>${g ? sbLab(g.s) : '—'}</b></span><span>ينتهي: <b>${sbLab(x.e)}</b></span><span>${left > 1 ? `باقٍ ${left} أشهر مع هذا الشهر` : 'هذا آخر شهر للقسط'}</span>
        ${e2 ? `<button class="sb-btn gh" style="color:var(--bad)" data-act="sb_del" data-l="inst" data-v="${x.id}">حذف القسط</button>` : ''}</div>` : ''}</div>`; }).join('') || (UI.sbI==='new' ? '' : '<p class="sb-empty">لا أقساط في هذا الشهر.</p>')}
    ${ed && UI.sbI==='new' ? `<div class="sb-inew"><label><span class="sb-hd">اسم القسط</span><input id="sbin" placeholder="مثل: سيارة"></label><label><span class="sb-hd">القسط الشهري</span><input id="sbia" type="number" inputmode="decimal" placeholder="0"></label>
      <label><span class="sb-hd">آخر شهر للقسط</span><input id="sbie" type="month" min="${k}" value="${sbAdd(k,11)}"></label><div class="bt"><button class="sb-btn" data-act="sb_instok">اعتماد</button><button class="sb-btn gh" data-act="sb_ied" data-v="new">إلغاء</button></div></div>`
      : ed ? '<button class="sb-add" data-act="sb_ied" data-v="new">+ قسط جديد</button>' : ''}</section>
  <section class="sb-card"><div class="sb-ch"><h3>المصاريف الشهرية</h3><span class="sb-tot">${sbFmt(sbSum(m.exp))} ريال</span></div>
    <div class="sb-etiles">${m.exp.map(x => { const p0 = pv && pv.exp && pv.exp.find(y => y.n===x.n), up = p0 && x.a > p0.a, upn = up ? `<span class="sb-up" style="font-size:.72rem">+${sbFmt(x.a-p0.a)} عن الشهر الماضي</span>` : '';
      if(ed && UI.sbX===x.id) return `<div class="sb-etile ed"><input class="nm" aria-label="اسم المصروف" value="${esc(x.n)}" data-sbl="exp" data-id="${x.id}" data-f="n" placeholder="اسم المصروف">
      <input class="am" type="number" inputmode="decimal" aria-label="المبلغ" value="${x.a||''}" placeholder="0" data-sbl="exp" data-id="${x.id}" data-f="a">
      <label class="sb-rep" style="justify-content:center"><input type="checkbox" data-sbl="exp" data-id="${x.id}" data-f="rep" ${x.rep?'checked':''}>شهريًا</label>
      <div class="ft"><button class="sb-btn" data-act="sb_xed" data-v="">تم</button><button class="sb-x" data-act="sb_del" data-l="exp" data-v="${x.id}" aria-label="حذف">🗑</button></div></div>`;
      return `<button class="sb-etile${up?' up':''}" ${ed?`data-act="sb_xed" data-v="${x.id}"`:'disabled'}><b class="nm">${esc(x.n) || '—'}</b><b class="amv">${sbFmt(x.a)}</b><span class="sb-hd">${x.rep ? 'شهريًا' : 'هذا الشهر فقط'}</span>${upn}</button>`; }).join('')}
      ${ed ? '<button class="sb-etile add" data-act="sb_add" data-l="exp">+<span>مصروف</span></button>' : ''}</div>
    ${!m.exp.length && !ed ? '<p class="sb-empty">لا توجد مصاريف.</p>' : ''}</section>
  <section class="sb-card"><div class="sb-ch"><h3>توزيع الفائض</h3><span class="sb-hd">${used < 99.95 ? `باقٍ ${sbFmt(t.free)} ريال` : 'مكتمل ✓'}</span></div>
    <div class="sb-sp">${spIn('s','ادّخار','--sbt',t.s)}${spIn('i','تثمير','--amber',t.i)}${spIn('d','قضاء دين','--bad',t.d)}</div>
    <p class="sb-hd" style="text-align:center;margin:8px 0 0">${t.sur<=0?'لا يوجد فائض هذا الشهر.':'اكتب النسبة أو المبلغ.'}</p></section>
  <section class="sb-card"><div class="sb-ch"><h3>دفعات الديون</h3><span class="sb-tot">${sbFmt((sc.by[k]||[]).reduce((s,r) => s + r.a, 0))} ريال</span></div>
    ${pays || `<p class="sb-empty">${B.debts.length ? 'لا دفعات في هذا الشهر.' : 'لا ديون مسجلة. أضفها من تبويب «الديون».'}</p>`}
    ${sc.left[k] ? `<p class="sb-hd">بعد سداد كل الديون يبقى من حصة الدين ${sbFmt(sc.left[k])} ريال دون توزيع.</p>` : ''}
    ${k > c && pays ? '<p class="sb-hd">زر «تم» يظهر حين يأتي هذا الشهر.</p>' : ''}</section>`;
}
function sbWhy(){
  /* every month in the next 5 years where the debt share changes, and why */
  const c = sbCur(), out = []; let prev = sbTot(c), pk = c;
  for(let k = sbAdd(c,1), n = 0; n < 60 && out.length < 5; n++, k = sbAdd(k,1)){ const t = sbTot(k); if(Math.abs(t.d - prev.d) > 0.5){
    const why = [], gone = sbInst(pk).filter(x => !sbInst(k).some(y => y.id===x.id));
    gone.forEach(x => why.push('انتهاء قسط «'+x.n+'» ('+sbFmt(x.a)+' ريال)'));
    const di = t.inc - prev.inc, de = t.exp - prev.exp + sbSum(gone);
    if(Math.abs(di) > 0.5) why.push((di > 0 ? 'زيادة' : 'نقص')+' الدخل '+sbFmt(Math.abs(di))+' ريال (دخل غير شهري لا يتكرر)');
    if(Math.abs(de) > 0.5) why.push((de > 0 ? 'زيادة' : 'نقص')+' المصاريف '+sbFmt(Math.abs(de))+' ريال (مصروف غير معلَّم «شهريًا» لا يتكرر)');
    out.push(`من ${sbLab(k)} يصبح نصيب الدين ${sbFmt(t.d)} ريال${why.length ? ' بسبب '+why.join(' و') : ''}.`); }
    prev = t; pk = k; }
  return out;
}
function sbVDebts(){
  const B = sbS(), sc = sbSched(), ds = sbDebts(), all = sbSum(B.debts), paid = B.pays.reduce((t,p) => t + p.a, 0), c = sbCur(), d0 = sbTot(c).d;
  const ends = ds.map(d => sc.end[d.id]), last = ends.includes(null) ? null : ends.filter(Boolean).sort().pop(), rest = all - paid;
  const sum = !ds.length || rest < 0.005 ? '' : d0 <= 0 ? `<p class="sb-sum">لم تخصّص شيئًا من الفائض لقضاء الدين هذا الشهر، فلا يمكن حساب موعد الانتهاء. خصّص نسبة من «توزيع الفائض» في صفحة الشهر.</p>`
    : `<p class="sb-sum">تدفع للديون <b>${sbFmt(d0)} ريال</b> شهريًا، فينتهي الباقي (${sbFmt(rest)} ريال) ${last ? `في <b>${sbLab(last)}</b> بعد ${sbDiff(c,last)+1} شهرًا` : 'بعد أكثر من 20 سنة'}.${sbWhy().map(x => '<br>'+x).join('')}</p>`;
  return `<div class="sb-stats three"><div class="sb-stat"><span>مجموع الديون</span><b>${sbFmt(all)}</b></div><div class="sb-stat"><span>المدفوع فعلًا</span><b class="sb-pos">${sbFmt(paid)}</b></div><div class="sb-stat"><span>الباقي</span><b>${sbFmt(rest)}</b></div></div>
  <div class="sb-ch"><h3>الدائنون</h3><span class="sb-hd">اضغط الدائن للتفاصيل</span></div>
  <div class="sb-tiles">${ds.map((d,ix) => { const pd = sbPaid(d.id), r = Math.max(0, d.a-pd), done = r < 0.005, e = sc.end[d.id];
    return `<button class="sb-tile${done?' fin':''}" data-act="sb_sched" data-v="${d.id}"><span class="sb-rank">${ix+1}</span><b class="nm">${esc(d.n)}</b><b class="am">${sbFmt(r)}</b><span class="sb-hd">${done ? 'سُدِّد ✓' : e ? 'ينتهي '+sbLabS(e) : 'غير مجدول'}</span><i style="width:${d.a ? Math.min(100, pd/d.a*100) : 0}%"></i></button>`; }).join('') || '<p class="sb-empty">لا ديون بعد. أضف أول دائن من الأسفل.</p>'}</div>
  <section class="sb-card"><h3 style="margin:0">إضافة دائن</h3><div class="sb-adg"><input id="sbnn" placeholder="اسم الدائن" aria-label="اسم الدائن"><input id="sbna" type="number" inputmode="decimal" placeholder="قيمة الدين" aria-label="قيمة الدين"><button class="sb-btn" data-act="sb_adddebt">إضافة</button></div>
  <p class="sb-hd">يُسدَّد الأول حتى ينتهي ثم ينتقل الباقي إلى التالي. غيّر الأولوية من صفحة الدائن.</p></section>`;
}
function sbVLog(){
  const B = sbS(), c = sbCur(), ks = Object.keys(B.months).sort(); let endK = sbAdd(c,11); if(ks[ks.length-1] > endK) endK = ks[ks.length-1];
  const sc = sbSched(); let rs = '', cs = 0, ci = 0;
  for(let k = B.start; k <= endK; k = sbAdd(k,1)){ const t = sbTot(k), m = sbGetM(k), d = (sc.by[k]||[]).reduce((s,r) => s + r.a, 0); if(k <= c){ cs += t.s; ci += t.i; }
    rs += `<tr class="${k===c?'c':''}"><td>${sbLabS(k)}</td><td class="n">${sbFmt(t.inc)}</td><td class="n">${sbFmt(t.exp)}</td><td class="n ${t.sur<0?'sb-neg':''}">${sbFmt(t.sur)}</td><td class="n">${sbFmt(t.s)}</td><td class="n">${sbFmt(t.i)}</td><td class="n">${sbFmt(d)}</td></tr>`; }
  const yr = c.slice(0,4); let yi = 0, ye = 0; for(let k = yr+'-01'; k <= yr+'-12'; k = sbAdd(k,1)) if(k >= B.start){ const t = sbTot(k); yi += t.inc; ye += t.exp; }
  return `<section class="sb-card"><h3 class="sb-ttl">الميزانية</h3>
  <div class="sb-scroll"><table class="sb-lg"><thead><tr><th>الشهر</th><th class="n">دخل</th><th class="n">مصاريف</th><th class="n">فائض</th><th class="n">ادّخار</th><th class="n">تثمير</th><th class="n">ديون</th></tr></thead><tbody>${rs}</tbody></table></div></section>`;
}
function sbVSched(id){
  const B = sbS(), sc = sbSched(), d = B.debts.find(x => x.id===id); if(!d){ UI.sbD = null; return viewSababa(); }
  let bal = d.a; const rows = sc.plan[id].map(r => { bal -= r.a; return {...r, b:bal}; }), e = sc.end[id];
  return `<div class="sb"><h1 style="margin-bottom:2px">جدول سداد دين ${esc(d.n)}</h1><p class="small muted" style="margin:0 0 12px">المدفوع مؤكد، والقادم تقدير يتحدث مع الفائض.</p>
  <div class="sb-stats three"><div class="sb-stat"><span>قيمة الدين</span><b>${sbFmt(d.a)}</b></div><div class="sb-stat"><span>البداية</span><b style="font-size:1.05rem">${rows[0] ? sbLab(rows[0].k) : '—'}</b></div><div class="sb-stat"><span>النهاية</span><b style="font-size:1.05rem">${e ? sbLab(e) : 'غير محددة'}</b></div></div>
  <section class="sb-card"><div class="sb-scroll"><table><thead><tr><th>الشهر</th><th class="n">المبلغ</th><th>الحالة</th><th class="n">الباقي بعدها</th></tr></thead><tbody>
  ${rows.map(r => `<tr><td>${sbLab(r.k)}</td><td class="n">${sbFmt(r.a)}</td><td>${r.paid ? '<span class="sb-ok">مدفوع ✓</span>' : '<span class="sb-est">قادم</span>'}</td><td class="n">${sbFmt(Math.max(0,r.b))}</td></tr>`).join('') || '<tr><td colspan="4">لا دفعات مجدولة بعد: خصّص نسبة لقضاء الدين.</td></tr>'}
  </tbody></table></div>${!e && rows.length ? '<p class="sb-hd">الفائض الحالي لا يكفي لإنهاء الدين خلال 20 سنة.</p>' : ''}</section>
  <section class="sb-card"><div class="sb-ch"><h3>الأولوية والتعديل</h3><span class="sb-hd">الترتيب ${sbDebts().findIndex(x => x.id===d.id)+1} من ${B.debts.length}</span></div>
  <div class="sb-cact" style="margin-top:0"><button class="sb-ib" data-act="sb_mv" data-d="-1" data-v="${d.id}" aria-label="رفع الأولوية">↑</button><button class="sb-ib" data-act="sb_mv" data-d="1" data-v="${d.id}" aria-label="خفض الأولوية">↓</button>
  ${!sbPaid(d.id) ? `<button class="sb-btn gh" style="color:var(--bad)" data-act="sb_del" data-l="debt" data-v="${d.id}">حذف الدائن</button>` : ''}</div>
  <div class="sb-ced"><label><span class="sb-hd">اسم الدائن</span><input value="${esc(d.n)}" data-sbl="debt" data-id="${d.id}" data-f="n"></label><label><span class="sb-hd">قيمة الدين</span><input type="number" inputmode="decimal" value="${d.a}" data-sbl="debt" data-id="${d.id}" data-f="a"></label></div></section>
  <button class="sb-btn" data-act="sb_copy" data-v="${d.id}">نسخ الجدول نصًا لإرساله</button></div>`;
}
function sbText(id){
  const sc = sbSched(), d = sbS().debts.find(x => x.id===id); let bal = d.a;
  return `جدول سداد دين ${d.n}: ${sbFmt(d.a)} ريال\n` + sc.plan[id].map(r => { bal -= r.a; return `${sbLab(r.k)}: ${sbFmt(r.a)} ريال${r.paid ? ' (مدفوع)' : ''} · الباقي ${sbFmt(Math.max(0,bal))}`; }).join('\n') + (sc.end[id] ? `\nآخر دفعة: ${sbLab(sc.end[id])}` : '');
}
function sbAct(a, v, el){
  const B = sbS(), l = el.dataset.l;
  if(a==='sb_tab' && v==='l' && onlyTab()) return;
  if(a==='sb_tab'){ if(UI.sbD){ UI.sbD = null; NAV.length = 0; } UI.sbT = v; UI.sbE = null; save(); render(); window.scrollTo(0,0); return; }
  else if(a==='sb_mon'){ UI.sbV = sbAdd(UI.sbV, +v); }
  else if(a==='sb_add'){ const m = sbMat(UI.sbV), it = {id:sbUid(), n:'', a:0, rep:l==='exp'}; m[l].push(it); if(it.rep) sbLater(UI.sbV).forEach(mm => mm[l].push(sbClone(it)));
    if(l==='exp') UI.sbX = it.id; save(); render(); const x = document.querySelector(`input[data-id="${it.id}"][data-f="n"]`); if(x) x.focus(); return; }
  else if(a==='sb_ied'){ UI.sbI = UI.sbI===v ? null : v; if(v==='new' && UI.sbI){ render(); const x = $('#sbin'); if(x) x.focus(); return; } }
  else if(a==='sb_instok'){ const n = $('#sbin').value.trim(), am = sbNum($('#sbia').value), e = $('#sbie').value || sbAdd(UI.sbV,11);
    if(!n || !am){ toast('اكتب اسم القسط ومبلغه'); return; } B.inst.push({id:sbUid(), n, a:am, s:UI.sbV, e: e < UI.sbV ? UI.sbV : e}); UI.sbI = null; toast('اعتُمد القسط'); }
  else if(a==='sb_xed'){ const m = sbMat(UI.sbV), cur = m.exp.find(x => x.id===UI.sbX);
    if(cur && !cur.n && !cur.a){ m.exp = m.exp.filter(x => x !== cur); sbLater(UI.sbV).forEach(mm => mm.exp = mm.exp.filter(x => x.id!==cur.id)); }
    UI.sbX = v || null; }
  else if(a==='sb_del'){
    if(l==='inst') B.inst = B.inst.filter(x => x.id!==v);
    else if(l==='debt'){ B.debts = B.debts.filter(x => x.id!==v); UI.sbE = null; }
    else { const m = sbMat(UI.sbV); m[l] = m[l].filter(x => x.id!==v); sbLater(UI.sbV).forEach(mm => mm[l] = mm[l].filter(x => x.id!==v)); }
    if(l==='inst') UI.sbI = null; if(l==='exp') UI.sbX = null;
    toast('حُذف البند');
  }
  else if(a==='sb_adddebt'){ const n = $('#sbnn').value.trim(), am = sbNum($('#sbna').value); if(!n || !am){ toast('اكتب اسم الدائن والمبلغ'); return; }
    B.debts.push({id:sbUid(), n, a:am, p:B.debts.reduce((m,x) => Math.max(m,x.p), 0) + 1}); }
  else if(a==='sb_mv'){ const ds = sbDebts(), i = ds.findIndex(x => x.id===v), j = i + (+el.dataset.d); if(j < 0 || j >= ds.length) return; [ds[i],ds[j]] = [ds[j],ds[i]]; ds.forEach((x,n) => x.p = n+1); }
  else if(a==='sb_edit'){ UI.sbE = UI.sbE===v ? null : v; }
  else if(a==='sb_done'){ const d = B.debts.find(x => x.id===v); if(!d) return; const am = Math.min(sbNum(sbDraft[v] ?? el.dataset.a), d.a - sbPaid(v));
    if(am <= 0) return; B.pays.push({d:v, k:sbCur(), a:am}); delete sbDraft[v]; toast('اعتُمدت الدفعة'); }
  else if(a==='sb_undo'){ const i = B.pays.findIndex(p => p.d===v && p.k===sbCur()); if(i > -1) B.pays.splice(i,1); }
  else if(a==='sb_sched'){ pushNav(); UI.sbD = v; save(); render(); window.scrollTo(0,0); return; }
  else if(a==='sb_copy'){ const s = sbText(v); (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(() => toast('نُسخ الجدول'), () => toast('تعذّر النسخ على هذا الجهاز')); return; }
  save(); render();
}
document.addEventListener('change', e => {
  const t = e.target, l = t.dataset.sbl; if(!l) return;
  const B = sbS(), id = t.dataset.id, f = t.dataset.f;
  if(l==='sp'){ const m = sbMat(UI.sbV), o = ['s','i','d'].filter(x => x!==f).reduce((s,x) => s + m.sp[x], 0), P = sbTot(UI.sbV).p;
    let v = sbNum(t.value); if(t.dataset.u==='a') v = P > 0 ? v/P*100 : 0; m.sp[f] = Math.round(Math.min(v, 100-o)*10000)/10000; }
  else if(l==='inc' || l==='exp'){ const m = sbMat(UI.sbV), it = m[l].find(x => x.id===id); if(!it) return; const old = it[f];
    const v = f==='rep' ? t.checked : f==='n' ? t.value.trim() : sbNum(t.value); it[f] = v;
    sbLater(UI.sbV).forEach(mm => { const y = mm[l].find(x => x.id===id);
      if(f==='rep'){ if(v && !y) mm[l].push(sbClone(it)); if(!v && y) mm[l] = mm[l].filter(x => x.id!==id); }
      else if(y && y[f]===old) y[f] = v; }); }
  else if(l==='inst'){ const it = B.inst.find(x => x.id===id); if(!it) return; it[f] = f==='a' ? sbNum(t.value) : f==='e' ? (t.value || it.e) : t.value.trim(); if(it.e < it.s) it.e = it.s; }
  else if(l==='debt'){ const d = B.debts.find(x => x.id===id); if(!d) return; if(f==='n') d.n = t.value.trim() || d.n; if(f==='a') d.a = Math.max(sbNum(t.value), sbPaid(id)); }
  save(); render();
});
document.addEventListener('input', e => { if(e.target.dataset.sbpay) sbDraft[e.target.dataset.sbpay] = e.target.value; });
/* keep every edit: when the app is hidden or closed, commit the field being typed in and save */
const flushSave = () => { if(!SESSION) return; const a = document.activeElement; if(a && a.dataset && (a.dataset.sbl || a.dataset.sbpay) && a.blur) a.blur(); save(); };
document.addEventListener('visibilitychange', () => { if(document.visibilityState==='hidden') flushSave(); });
window.addEventListener('pagehide', flushSave);


/* تزكية: قيام الليل ومصادر الذكر */
const DZ_DEF = [['أذكار الصباح',1],['أذكار المساء',1],['الاستغفار',100],['الصلاة على النبي ﷺ',100],['التسبيح والتحميد والتكبير',100],['أذكار النوم',1]];
