/* ===== PIN del perfil: se pide al entrar y se gestiona en Ajustes › Cuenta. Lo comprueba src/main/pin.js ===== */
let conPin = false;
const BORRA = '<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 5.5H20v13H8.5L3 12zM11.5 9.5l5 5M16.5 9.5l-5 5"/></svg>';
const TECLAS = ['1','2','3','4','5','6','7','8','9','','0','<'];
const teclado = attr => `<div class="pks">${TECLAS.map(k => k ? `<button ${attr}="${k}" aria-label="${k==='<' ? 'Borrar' : k}">${k==='<' ? BORRA : k}</button>` : '<span></span>').join('')}</div>`;
const puntos = n => `<div class="pds" aria-label="${n} de 4 cifras">${[0,1,2,3].map(i => `<i class="${i<n ? 'on' : ''}"></i>`).join('')}</div>`;
const falloPin = r => r.espera ? `Demasiados intentos. Espera ${r.espera} s.` : `PIN incorrecto.${r.quedan<=2 ? ` ${r.quedan===1 ? 'Queda 1 intento' : `Quedan ${r.quedan} intentos`} antes de esperar.` : ''}`;
const bootAyudas = (a, b) => boot.el.querySelectorAll('.bkeys .pi em').forEach((e,i) => { if (i) e.textContent = i===1 ? a : b; });
/* Al entrar en el perfil */
function bootPin(){
  bootStage(4); SND.play('open'); let e = boot.el.querySelector('.bpin'); if (!e){ e = document.createElement('div'); e.className = 'bpin'; boot.el.appendChild(e); }
  const q = PROFILES[0]; e.innerHTML = `<i class="bpa">${pface(q)}</i><h2>${q.n}</h2><p>Introduce tu PIN</p>${puntos(0)}<p class="bpe" role="status"></p>${teclado('data-pk')}`; boot.pin = ''; boot.va = false; bootAyudas('Pulsar','Borrar'); pinFoco(0);
}
function pinFoco(i){ const b = [...boot.el.querySelectorAll('.pks>*')]; if (!b[i] || b[i].tagName!=='BUTTON') return; boot.pi = i; b.forEach((x,k) => x.classList.toggle('on', k===i)); b[i].focus({preventScroll:true}); bootPlace(); }
async function pinTecla(k){
  if (!boot || boot.st!==4 || boot.va) return; const e = boot.el.querySelector('.bpin'), er = e.querySelector('.bpe'), pon = () => { e.querySelector('.pds').outerHTML = puntos(boot.pin.length); };
  if (k==='<'){ if (!boot.pin){ SND.play('close'); if (cfg('askp')) bootProfiles(); return; } boot.pin = boot.pin.slice(0,-1); SND.play('back'); pon(); return; }
  if (boot.pin.length>=4) return; boot.pin += k; er.textContent = ''; SND.play('nav'); pon(); if (boot.pin.length<4) return;
  boot.va = true; const b = boot, r = await window.launcher.pin('probar', b.pin).catch(() => ({ok:false, quedan:5})); if (boot!==b) return; b.va = false;
  if (r.ok){ b.pinOk = true; b.st = 2; bootEnter(); return; }
  b.pin = ''; pon(); er.textContent = falloPin(r); SND.play('close'); if (!reduce()) e.querySelector('.pds').animate([{translate:'0'},{translate:'-12px'},{translate:'12px'},{translate:'-7px'},{translate:'0'}], {duration:340});
}
function pinKey(key){
  if (/^[0-9]$/.test(key)){ pinFoco(TECLAS.indexOf(key)); pinTecla(key); return; } if (key==='Backspace' || key==='Escape'){ pinTecla('<'); return; }
  if (key==='Enter' || key===' '){ pinTecla(TECLAS[boot.pi]); return; }
  const i = boot.pi, f = Math.floor(i/3), c = i%3; let n = key==='ArrowRight' ? f*3+(c+1)%3 : key==='ArrowLeft' ? f*3+(c+2)%3 : key==='ArrowDown' ? ((f+1)%4)*3+c : key==='ArrowUp' ? ((f+3)%4)*3+c : i;
  if (n===9) n = key==='ArrowLeft' ? 11 : 10; if (n!==i){ SND.play('nav'); pinFoco(n); }
}
/* En Ajustes: crear, cambiar o quitar */
const PASOP = {actual:'Introduce tu PIN actual', nuevo:'Elige un PIN de cuatro cifras', otra:'Repítelo para confirmarlo'};
const vPin = () => `<div class="wses wpin"><h2>${vent.modo==='quitar' ? 'Quitar el PIN' : vent.modo==='cambiar' ? 'Cambiar el PIN' : 'Crear un PIN'}</h2><p class="wp">${PASOP[vent.paso]}</p>${puntos(vent.pin.length)}<p class="wn mal">${vent.error || ''}</p>${teclado('data-pt').replace(/data-pt="(.)"/g, 'data-pt="$1" data-w="pt:$1"')}</div><div class="wb"><button class="btn" data-w="no">Cancelar</button></div>`;
function pedirPin(modo){ abrirVentana({tipo:'pin', modo, paso:modo==='crear' ? 'nuevo' : 'actual', pin:'', actual:'', nuevo:'', volver:'#view [data-k="pin"],#view [data-k="pincambiar"]'}); const f = $('cmodal').querySelector('[data-pt="1"]'); if (f) f.focus({preventScroll:true}); }
async function teclaVent(k){
  const v = vent; if (v.va) return; if (k==='<'){ v.pin = v.pin.slice(0,-1); v.error = ''; pintarVentana(); return; } if (v.pin.length>=4) return; v.pin += k; v.error = ''; pintarVentana(); if (v.pin.length<4) return;
  v.va = true; const p = v.pin, sigue = (paso, e) => { v.pin = ''; v.error = e || ''; if (paso) v.paso = paso; v.va = false; if (vent===v) pintarVentana(); }, fin = async t => { conPin = await window.launcher.pin('hay'); if (vent===v) cerrarVentana(); renderPanel(); const b = document.querySelector('#view [data-k="pin"],#view [data-k="pincambiar"]'); if (b) b.focus({preventScroll:true}); vtoast(t); };
  await new Promise(r => setTimeout(r, 160));
  if (v.paso==='actual'){ const r = await window.launcher.pin('probar', p); if (!r.ok) return sigue('', falloPin(r)); v.actual = p; if (v.modo==='quitar'){ await window.launcher.pin('poner', p, null); return fin('PIN quitado.'); } return sigue('nuevo'); }
  if (v.paso==='nuevo'){ v.nuevo = p; return sigue('otra'); }
  if (p!==v.nuevo) return sigue('nuevo', 'No coinciden. Vuelve a elegirlo.'); const r = await window.launcher.pin('poner', v.actual, p); if (!r.ok) return sigue('nuevo', 'No se pudo guardar.'); fin('PIN guardado. Se pedirá al entrar en tu perfil.');
}
document.addEventListener('click', e => { const b = typeof vent!=='undefined' && vent && vent.tipo==='pin' && e.target.closest && e.target.closest('#cmodal [data-pt]'); if (b) teclaVent(b.dataset.pt); });
