const tkS = () => { S.tk ||= {}; const T = (S.tk[SESSION] ||= {q:{}, dl:{}, dz:null});
  if(!T.dz) T.dz = DZ_DEF.map(([n,g],i) => ({id:'z'+(i+1), n, g}));
  return T; };
const tkDz = (d, id) => ((tkS().dl[d]||{})[id]) || 0;
const tkDzDone = d => tkS().dz.filter(z => tkDz(d, z.id) >= z.g).length;
const tkStreak = test => { let d = ldate(), n = 0; if(!test(d)) d = isoAdd(d,-1); while(n<1000 && test(d)){ n++; d = isoAdd(d,-1); } return n; };
function viewTazkiya(){
  const d = ldate(), T = tkS(), q = T.q[d];
  const RK = [2,4,6,8,11,13];
  const last = [...Array(14)].map((_,i) => isoAdd(d, i-13));
  const qStreak = tkStreak(x => !!T.q[x]), q30 = [...Array(30)].filter((_,i) => T.q[isoAdd(d,-i)]).length;
  const dz = T.dz.map(z => { const c = tkDz(d, z.id), on = c >= z.g;
    return `<div class="tzrow ${on?'done':''}"><div class="grow"><b>${esc(z.n)}</b><small>${z.g>1 ? `${c} من ${z.g}` : (on ? 'الحمد لله' : 'مرة في اليوم')}</small>
      ${z.g>1 ? `<span class="blbar" style="display:block;margin-top:6px"><i style="width:${Math.min(100,Math.round(c/z.g*100))}%"></i></span>` : ''}</div>
      <span class="tkbtns">${z.g>1 && !on ? `<button class="tzbtn" data-act="tk_dz" data-v="${z.id}" data-n="${z.g>=100?10:1}" aria-label="أضف ${z.g>=100?10:1}">+${z.g>=100?10:1}</button>` : ''}
      ${on ? `<button class="tzdone" data-act="tk_dz0" data-v="${z.id}" aria-label="إلغاء">${I.check}</button>` : `<button class="tzbtn go" data-act="tk_dz" data-v="${z.id}" data-n="${z.g - c}">${z.g>1?'أتممت':'الحمد لله'}</button>`}</span></div>`; }).join('');
  return `${tzHead(d)}
    <h2 class="tzsec">قيام الليل</h2>
    <div class="tzcard" style="padding:12px 14px">
      ${q ? `<div class="row" style="justify-content:space-between;margin:0"><div><b style="color:#029966">الحمد لله، قمتَ الليلة</b><small class="muted" style="display:block">${q.r} ركعات</small></div>
          <button class="btn ghost" data-act="tk_q0">إلغاء</button></div>`
        : `<b>هل قمتَ الليلة؟</b><p class="small muted" style="margin:2px 0 8px">اختر عدد الركعات.</p>
          <div class="tkrk">${RK.map(r => `<button class="btn ghost" data-act="tk_q" data-v="${r}">${r}</button>`).join('')}</div>`}
      <div class="tkdots" aria-label="آخر 14 ليلة">${last.map(x => `<i class="${T.q[x]?'on':x===d?'tod':''}" title="${fd(x)}"></i>`).join('')}</div>
      <p class="small muted" style="margin:6px 0 0">${qStreak} ${mDayWord(qStreak)} متتالية · ${q30} ليلة في آخر 30 يومًا</p>
    </div>
    <h2 class="tzsec">مصادر الذكر <span style="font-weight:500">· ${tkDzDone(d)} من ${T.dz.length} اليوم</span></h2>
    <div class="tzcard">${dz || '<div class="empty">أضف ذكرًا تتابعه.</div>'}</div>
    <div class="row" style="margin-top:10px"><button class="btn ghost grow" data-act="tk_dznew">${I.plus} إضافة ذكر</button>${T.dz.length ? '<button class="btn ghost" data-act="tk_dzedit">تعديل القائمة</button>' : ''}</div>
    <p class="small muted" style="text-align:center;margin-top:14px">«أحبّ الأعمال إلى الله أدومها وإن قلّ»</p>`;
}

function blAct(a, v, el){
  const t = ldate();
  if(a==='bl_mode'){ UI.blMode = v; try{ localStorage.setItem('tz_blmode', v); }catch(e){} }
  else if(a==='bl_f'){ UI.blF = v || null; }
  else if(a==='bl_w'){ UI.blW = v==='0' ? 0 : (UI.blW||0) + Number(v); }
  else if(a==='bl_view'){ pushNav(); UI.tab = 'blagh'; UI.blid = v; window.scrollTo(0,0); }
  render();
}
function mhAct(a, v, el){
  const t = ldate(), x = v ? myT().find(y => y.id===v) : null;
  if(a==='mh_f'){ UI.mF = v || null; }
  else if(a==='mh_new'){ mhForm(null); const q = $('#mqt'); if(q && q.value.trim()) $('#sf').elements.title.value = q.value.trim(); return; }
  else if(a==='mh_edit'){ if(x) mhForm(x); return; }
  else if(a==='mh_menu'){ if(!x) return;
    infoSheet(x.title, `<div style="display:flex;flex-direction:column;gap:8px">
      <button class="btn amber block" data-act="mh_edit" data-v="${x.id}">تعديل المهمة</button>
      <button class="btn ghost block" data-act="mh_open" data-v="${x.id}">فتح صفحة المهمة</button>
      <button class="btn bad block" data-act="mh_del" data-v="${x.id}">حذف المهمة</button></div>`);
    return; }
  else if(a==='mh_open'){ closeSheet(); pushNav(); UI.tab = 'task'; UI.mid = v; window.scrollTo(0,0); }
  else if(a==='mh_day'){ const y = myT().find(z => z.id===UI.mid); if(!y) return;
    const c = y.checks ||= []; const i = c.indexOf(v); if(i>=0) c.splice(i,1); else { c.push(v); c.sort(); if(v===t) toast('بارك الله فيك'); } save(); }
  else if(a==='mh_del'){
    if(el.dataset.arm!=='1'){ el.dataset.arm = '1'; el.textContent = 'تأكيد الحذف؟ اضغط مرة أخرى'; return; }
    S.mh[SESSION] = myT().filter(y => y.id!==v); closeSheet(); save(); toast('حُذفت المهمة');
    if(UI.mid===v){ UI.mid = null; goBack(); return; }
  }
  else if(a==='mh_tick'){ if(!x) return;
    if(!el.dataset.all && mDaily(x) && mIn(x, t)){ const c = x.checks ||= []; const i = c.indexOf(t); if(i>=0) c.splice(i,1); else { c.push(t); c.sort(); toast('بارك الله فيك'); } }
    else { x.done = !x.done; x.st = 'auto'; if(x.done){ x.doneAt = t; toast('أحسنت'); } }
    save();
  }
  render();
}
function tkAct(a, v, el){
  const d = ldate(), T = tkS();
  if(a==='tk_q'){ T.q[d] = {r:+v}; toast('تقبّل الله'); }
  else if(a==='tk_q0'){ delete T.q[d]; }
  else if(a==='tk_dz'){ const z = T.dz.find(y => y.id===v); if(!z) return; const D = (T.dl[d] ||= {}); D[v] = Math.min(z.g, (D[v]||0) + (+el.dataset.n || 1)); }
  else if(a==='tk_dz0'){ const D = T.dl[d]; if(D) delete D[v]; }
  else if(a==='tk_dznew'){
    sheet('إضافة ذكر', `<label class="field"><span>الذكر</span><input name="n" required placeholder="مثال: سيد الاستغفار"></label>
      <label class="field"><span>العدد في اليوم</span><input name="g" type="number" min="1" max="10000" value="1" inputmode="numeric"></label>`,
      f => { const n = (f.n||'').trim(); if(!n) return false; T.dz.push({id:nid('z'), n, g:Math.max(1, Math.min(10000, +f.g || 1))}); });
    return;
  }
  else if(a==='tk_dzedit'){
    infoSheet('تعديل قائمة الذكر', T.dz.map(z => `<div class="row" style="justify-content:space-between"><span class="grow">${esc(z.n)} <small class="muted">(${z.g})</small></span>
      <button class="btn bad" style="flex:none;min-height:36px" data-act="tk_dzrm" data-v="${z.id}">حذف</button></div>`).join(''));
    return;
  }
  else if(a==='tk_dzrm'){ T.dz = T.dz.filter(z => z.id!==v); save(); el.closest('.row').remove(); render(); return; }
  save(); render();
}
document.addEventListener('submit', e => {
  if(e.target.id!=='mq') return; e.preventDefault();
  const title = $('#mqt').value.trim(); if(!title){ mhForm(null); return; }
  myT().push({id:nid('m'), type:UI.mF || 'general', title, date:ldate(), end:'', time:'', place:'', prio:'', notes:'', done:false, checks:[]});
  save(); render(); toast('أُضيفت المهمة'); setTimeout(() => { const q = $('#mqt'); if(q) q.focus(); }, 30);
});
try{ UI.blMode = localStorage.getItem('tz_blmode') || 'table'; }catch(e){}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if(!el) return;
  const a = el.dataset.act, v = el.dataset.v;
  if(a==='closesheet'){ if(e.target===el || el.tagName==='BUTTON') closeSheet(); return; }
  if(SESSION && onlyTab() && !a.startsWith(onlyTab()+'_') && !['logout','closesheet','goback'].includes(a)) return;
  const NAVS = ['goli','golc','tab','open','goincomplete','gostage','goinv','opencust','openreq','gohome','goreqstage','goinvsec','openprod','gojsec','gojsub']; // sub-tabs and filters are not pages
  if(NAVS.includes(a)){ if(a==='tab' && UI.tab===v && !UI.cust && !UI.req && !UI.stageF && !UI.incF && !UI.reqStage && !UI.invSec && !UI.prod && !UI.jsec && !UI.lc && !UI.blid && !UI.mid && !UI.sbD) return; pushNav(); }
  if(a==='goback'){ goBack(); return; }
  if(a.startsWith('ws_')){ wsAct(a, v, el); return; }
  if(a.startsWith('bl_')){ blAct(a, v, el); return; }
  if(a.startsWith('mh_')){ mhAct(a, v, el); return; }
  if(a.startsWith('tk_')){ tkAct(a, v, el); return; }
  if(a.startsWith('sb_')){ sbAct(a, v, el); return; }
  if(a==='tab' || a==='open'){ UI.tab=v; UI.cust=null; UI.req=null; UI.reqStage=null; UI.blid=null; UI.mid=null; UI.sbD=null; UI.sbE=null; if(v==='cust' || v==='tz'){ UI.stageF=''; UI.incF=false; UI.cityF=''; UI.q=''; UI.jsec=null; UI.jsub=null; } if(v==='inv'){ UI.invSec=null; UI.prod=null; UI.wsid=null; } if(v==='learn'){ UI.lc=null; UI.li=null; UI.lq=''; } }
  else if(a==='golc'){ UI.tab='learn'; UI.lc=v; UI.li=null; UI.liq=''; }
  else if(a==='goli'){ UI.tab='learn'; UI.li=v; }
  else if(a==='gojsec'){ UI.tab='tz'; UI.cust=null; UI.jsec=v; UI.jsub=null; }
  else if(a==='gojsub'){ UI.tab='tz'; UI.jsub=v; }
  else if(a==='gohome'){ if(UI.tab==='home'){ NAV.pop(); return; } UI.tab='home'; UI.cust=null; UI.req=null; }
  else if(a==='logout'){ UI.staffLogin=true; SESSION=null; NAV.length=0; UI.tab='home'; try{ localStorage.removeItem(SKEY); }catch(e){} closeSheet(); render(); return; }
  else if(a==='newlc'){
    sheet('محتوى جديد', `<label class="field"><span>عنوان المحتوى</span><input name="n" required placeholder="مثال: دورة تدريبية"></label>`, d => {
      const L=myL(), n=d.n.trim(); if(L.c.some(x=>nrm(x.n)===nrm(n))){ toast('هذا المحتوى موجود'); return false; }
      L.c.push({id:nid('lc'), n, lbl:'العنوان', items:[], d:today()}); UI.lq=''; toast('أُضيف المحتوى'); });
    return;
  }
  else if(a==='addlnote'){
    const c = myL().c.find(x=>x.id===UI.lc), it = c && c.items.find(x=>x.id===v);
    const ta = document.getElementById('ln-'+v), txt = (ta&&ta.value||'').trim();
    if(!txt){ toast('اكتب الملحوظة أولًا'); return; }
    (it.notes ||= []).push({d:today(), txt}); save(); render(); toast('حُفظت الملحوظة'); return;
  }
  else if(a==='editlnote'){
    const c = myL().c.find(x=>x.id===UI.lc), it = c && c.items.find(x=>x.id===v), n = it && it.notes[+el.dataset.i];
    if(!n) return;
    sheet('تعديل الملحوظة', `<label class="field"><span>الملحوظة</span><textarea name="txt" rows="5" required>${esc(n.txt)}</textarea></label>`, d => {
      const txt = d.txt.trim(); if(!txt){ toast('الملحوظة فارغة'); return false; }
      n.txt = txt; n.e = today(); toast('حُفظ التعديل'); });
    return;
  }
  else if(a==='newitem'){
    const c = myL().c.find(x=>x.id===v);
    sheet(c.lbl||'العنوان', `<label class="field"><span>${esc(c.lbl||'العنوان')}</span><input name="n" required></label>`, d => {
      const n=d.n.trim(); if(c.items.some(x=>nrm(x.n)===nrm(n))){ toast('موجود في '+c.n); return false; }
      c.items.push({id:nid('li'), n, d:today()}); UI.liq=''; toast('أُضيف إلى '+c.n); });
    return;
  }
  else if(a==='pray'){
    const P = prDay();
    if(P[v]){ toast('سُجّلت هذه الصلاة اليوم'); return; }
    const nm = PRAYERS.find(x=>x[0]===v)[1];
    if(v==='qiyam'){ P.qiyam='q'; save(); render(); toast('سُجّل قيام الليل: 5 درجات'); return; }
    infoSheet('صلاة '+nm, `<div class="row" style="gap:10px"><button class="btn block jbtn" data-act="praym" data-v="${v}" data-m="j">جماعة · 5 درجات</button>
      <button class="btn ghost block" style="min-height:54px" data-act="praym" data-v="${v}" data-m="f">فرادى · درجة</button></div>`);
    return;
  }
  else if(a==='praym'){
    const P = prDay(); if(!P[v]){ P[v]=el.dataset.m; }
    closeSheet(); save(); render(); toast('سُجّلت الصلاة: '+(el.dataset.m==='j'?'جماعة، 5 درجات':'فرادى، درجة واحدة')); return;
  }
  else if(a==='tzgo'){
    const J = tzJ(), d = ldate(), now = new Date().toISOString(), op = el.dataset.op;
    if(op==='e'){ const r = (J.tz[el.dataset.d]||{})[v]; if(r) r.e = now; toast('الحمد لله، تقبّل الله منك'); }
    else { (J.tz[d] ||= {})[v] = op==='s' ? {s:now} : {t:now}; toast(op==='s' ? 'بسم الله، أعانك الله' : 'الحمد لله، تقبّل الله منك'); }
    save(); render(); return;
  }
  else if(a==='tzundo'){
    const x = tzItems(ldate()).find(y => y.k===v) || {n:(FARD.find(y=>y[0]===v)||[,''])[1]};
    infoSheet('إلغاء التسجيل', `<p style="margin-top:0">هل تريد إلغاء تسجيل «${esc(x.n)}»؟</p>
      <button class="btn bad block" data-act="tzundoyes" data-v="${v}" data-d="${el.dataset.d||ldate()}">إلغاء التسجيل</button>`);
    return;
  }
  else if(a==='tzundoyes'){
    const J = tzJ(), d = el.dataset.d;
    if(J.tz[d]) delete J.tz[d][v];
    if(J.pr && J.pr[d]) delete J.pr[d][v];
    closeSheet(); save(); render(); toast('أُلغي التسجيل'); return;
  }
  else if(a==='tzfast'){
    const F = tzJ().fast;
    sheet('برنامج الصيام', `<label class="field"><span>تاريخ أول يوم</span><input type="date" name="s" required value="${esc(F.start)}"></label>
      <label class="field"><span>عدد الأيام</span><input type="number" name="n" min="1" max="365" required value="${F.n}"></label>`, d => {
      F.start = d.s; F.n = Math.max(1, Math.min(365, +normDigits(String(d.n))||40)); toast('حُفظ برنامج الصيام'); });
    return;
  }
  else if(a==='jdone'){
    const sec=v, sub=el.dataset.sub===''?null:+el.dataset.sub;
    sheet('تسجيل إنجاز', `<p style="margin-top:0">${esc(sub==null?jSec(sec).n:myJ().subs[sub])}</p>
      <label class="field"><span>ملاحظة (اختياري)</span><textarea name="note" rows="3" placeholder="مثال: قرأت سورة الكهف"></textarea></label>`, d => {
      myJ().e.push({sec, sub, d:new Date().toISOString(), note:(d.note||'').trim()}); toast('سُجّل إنجازك، بارك الله فيك'); });
    const sb=document.querySelector('#sf button[type=submit]'); sb.textContent='أنجزت';
    return;
  }
  else if(a==='renamesub'){
    const i=+v, J=myJ();
    sheet('تعديل اسم الخانة', `<label class="field"><span>الاسم</span><input name="nm" required value="${esc(J.subs[i])}"></label>`, d => { J.subs[i]=d.nm.trim(); toast('حُفظ الاسم'); });
    return;
  }
  else if(a==='copy'){ copyText(el.dataset.txt); return; }
  else if(a==='settings'){
    sheet('الإعدادات', `
      <p class="small" style="margin-top:0">المستخدم الحالي: <b>${esc(SESSION)}</b></p>
      <button type="button" class="btn bad block" style="margin-bottom:14px" data-act="logout">تسجيل الخروج</button>
      <p class="small muted">بياناتك محفوظة على هذا الجهاز فقط.</p>
      <label class="field"><span>تعديل التاريخ الهجري (بالأيام، لما بعد جدول تقويم عُمان فقط)</span><select name="hadj">${[-2,-1,0,1,2].map(n=>`<option value="${n}" ${(S.hAdj ?? 0)===n?'selected':''}>${n>0?'+'+n:n}</option>`).join('')}</select></label>
      <label class="row small" style="margin-bottom:12px"><input type="checkbox" name="reset"> إعادة البيانات إلى حالتها الأولى</label>`, d => {
      if(d.reset){ S=seed(); UI={...UI,cust:null,req:null}; toast('أُعيدت البيانات'); return; }
      S.hAdj = +d.hadj; toast('حُفظت الإعدادات'); });
    return;
  }
  render(); window.scrollTo(0,0);
});
document.addEventListener('change', e => {
  const k = e.target.dataset.change; if(!k) return;
  UI[k] = e.target.value;
  render();
});
document.addEventListener('input', e => {
  const k = e.target.dataset.input; if(k){ UI[k] = e.target.value; const pos = e.target.selectionStart; render(); const s=document.querySelector('[data-input="'+k+'"]'); if(s){ s.focus(); try{s.setSelectionRange(pos,pos);}catch(_){} } }
});
document.addEventListener('keydown', e => { if(e.key==='Escape') closeSheet(); });
wInit();
render();

/* offline support: a service worker keeps a copy of the app files (see /sw.js) */
if('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost','127.0.0.1'].includes(location.hostname))){
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
