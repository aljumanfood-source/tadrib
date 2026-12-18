/* ---------- sheets ---------- */
function sheet(title, inner, onSubmit){
  $('#layer').innerHTML = `<div class="scrim" data-act="closesheet"><form class="sheet" id="sf" role="dialog" aria-label="${esc(title)}"><div class="grab"></div><h3>${esc(title)}</h3>${inner}
    <div class="row" style="margin-top:6px"><button type="submit" class="btn amber grow">حفظ</button><button type="button" class="btn ghost" data-act="closesheet">إلغاء</button></div></form></div>`;
  const f = $('#sf');
  f.addEventListener('submit', e => { e.preventDefault(); const fd_ = Object.fromEntries(new FormData(f)); const ok = onSubmit(fd_, f); if(ok!==false){ closeSheet(); save(); render(); } });
  const first = f.querySelector('input,select,textarea'); if(first) setTimeout(()=>first.focus(),50);
}
function infoSheet(title, inner){
  $('#layer').innerHTML = `<div class="scrim" data-act="closesheet"><div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="grab"></div><h3>${esc(title)}</h3>${inner}
    <button type="button" class="btn ghost block" style="margin-top:8px" data-act="closesheet">إغلاق</button></div></div>`;
}
async function copyText(txt){
  try{ await navigator.clipboard.writeText(txt); toast('نُسخ'); return; }catch(e){}
  try{ const i=document.createElement('textarea'); i.value=txt; i.style.position='fixed'; i.style.opacity='0'; document.body.appendChild(i); i.select(); const ok=document.execCommand('copy'); i.remove(); if(ok){ toast('نُسخ'); return; } }catch(e){}
  toast('اضغط مطولًا على النص لنسخه');
}
function closeSheet(){ $('#layer').innerHTML=''; }
function toast(t){ document.querySelectorAll('.toast').forEach(x=>x.remove()); const d=document.createElement('div'); d.className='toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),2400); }
