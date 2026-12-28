/* ===== PIN del perfil: se pide al entrar y se gestiona en Ajustes › Cuenta. Lo comprueba src/main/pin.js ===== */
let conPin = false;
const BORRA = '<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 5.5H20v13H8.5L3 12zM11.5 9.5l5 5M16.5 9.5l-5 5"/></svg>';
const TECLAS = ['1','2','3','4','5','6','7','8','9','','0','<'];
const teclado = attr => `<div class="pks">${TECLAS.map(k => k ? `<button ${attr}="${k}" aria-label="${k==='<' ? tx('Borrar') : k}">${k==='<' ? BORRA : k}</button>` : '<span></span>').join('')}</div>`;
/* Tantos puntos como cifras: se estrechan para que quepan siempre. El largo del PIN lo elige el usuario */
const PINMAX = 32;
const puntos = n => { const d = Math.max(5, Math.min(14, 200/Math.max(1,n) - 4)), g = Math.max(2, Math.min(14, (212-n*d)/Math.max(1,n))); return `<div class="pds" style="--d:${d.toFixed(1)}px;--g:${g.toFixed(1)}px" aria-label="${txp(n,'{0} cifra','{0} cifras')}">${'<i></i>'.repeat(n)}</div>`; };
const falloPin = r => r.espera ? `${tx('Demasiados intentos. Espera {0} s.', r.espera)}` : tx('PIN incorrecto.') + (r.quedan<=2 ? ' ' + txp(r.quedan,'Queda {0} intento antes de esperar.','Quedan {0} intentos antes de esperar.') : '');
const bootAyudas = (a, b) => boot.el.querySelectorAll('.bkeys .pi em').forEach((e,i) => { if (i) e.textContent = i===1 ? a : b; });
/* Al entrar en el perfil */
function bootPin(){
  bootStage(4); SND.play('open'); let e = boot.el.querySelector('.bpin'); if (!e){ e = document.createElement('div'); e.className = 'bpin'; boot.el.appendChild(e); }
  const q = PROFILES[0]; e.innerHTML = `<i class="bpa">${pface(q)}</i><h2>${q.n}</h2><p>${tx('Introduce tu PIN')}</p>${puntos(0)}<p class="bpe" role="status"></p>${teclado('data-pk')}<button class="pok" data-pk="ok">${tx('Entrar')}</button>`;
  boot.pin = ''; boot.va = boot.tecleo = false; bootAyudas(tx('Pulsar'),tx('Borrar')); pinPon(); pinFoco(0);
}
function pinPon(){ const e = boot.el.querySelector('.bpin'); e.querySelector('.pds').outerHTML = puntos(boot.pin.length); e.querySelector('.pok').classList.toggle('no', !boot.pin); }
/* Teclas 0 a 11 en cuatro filas de tres; la 12 es el botón de debajo */
function pinFoco(i){ const b = [...boot.el.querySelectorAll('.pks>*'), boot.el.querySelector('.pok')]; if (!b[i] || b[i].tagName!=='BUTTON') return; boot.pi = i; b.forEach((x,k) => x.classList.toggle('on', k===i)); b[i].focus({preventScroll:true}); bootPlace(); }
async function pinTecla(k){
  if (!boot || boot.st!==4 || boot.va) return; const e = boot.el.querySelector('.bpin'), er = e.querySelector('.bpe');
  if (k==='<'){ if (!boot.pin){ SND.play('close'); if (cfg('askp')) bootProfiles(); return; } boot.pin = boot.pin.slice(0,-1); SND.play('back'); pinPon(); return; }
  if (k!=='ok'){ if (boot.pin.length>=PINMAX) return; boot.pin += k; er.textContent = ''; SND.play('nav'); pinPon(); return; }
  if (!boot.pin){ er.textContent = tx('Escribe tu PIN.'); return; }
  boot.va = true; const b = boot, r = await window.launcher.pin('probar', b.pin).catch(() => ({ok:false, quedan:5})); if (boot!==b) return; b.va = false;
  if (r.ok){ b.pinOk = true; b.st = 2; bootEnter(); return; }
  b.pin = ''; pinPon(); pinFoco(0); b.tecleo = false; er.textContent = falloPin(r); SND.play('close'); if (!reduce()) e.animate([{translate:'0'},{translate:'-10px'},{translate:'10px'},{translate:'-6px'},{translate:'0'}], {duration:320});
}
/* Tras escribir con el teclado, Intro entra; tras moverse, pulsa la tecla elegida */
function pinKey(key){
  if (/^[0-9]$/.test(key)){ pinFoco(TECLAS.indexOf(key)); boot.tecleo = true; pinTecla(key); return; } if (key==='Backspace' || key==='Escape'){ pinTecla('<'); return; }
  if (key==='ok' || (key==='Enter' && boot.tecleo)){ pinFoco(12); pinTecla('ok'); return; } if (key==='Enter' || key===' '){ pinTecla(boot.pi===12 ? 'ok' : TECLAS[boot.pi]); return; }
  if (!key.startsWith('Arrow')) return; boot.tecleo = false; const i = boot.pi, f = Math.floor(i/3), c = i%3; let n = i;
  if (i===12) n = key==='ArrowUp' ? 10 : key==='ArrowDown' ? 1 : i;
  else { n = key==='ArrowRight' ? f*3+(c+1)%3 : key==='ArrowLeft' ? f*3+(c+2)%3 : key==='ArrowDown' ? (f===3 ? 12 : i+3) : f===0 ? 12 : i-3; if (n===9) n = key==='ArrowLeft' ? 11 : 10; }
  if (n!==i){ SND.play('nav'); pinFoco(n); }
}
/* En Ajustes: crear, cambiar o quitar. La ventana se dibuja una vez y después solo cambian los puntos, el texto y el botón */
const PASOP = {actual:tx('Introduce tu PIN actual'), nuevo:tx('Elige tu PIN, con las cifras que quieras'), otra:tx('Repítelo y guárdalo')};
const textoOk = v => v.paso==='actual' ? (v.modo==='quitar' ? tx('Quitar PIN') : tx('Continuar')) : v.paso==='nuevo' ? tx('Continuar') : tx('Guardar PIN');
const vPin = () => `<div class="wses wpin"><h2>${vent.modo==='quitar' ? tx('Quitar el PIN') : vent.modo==='cambiar' ? tx('Cambiar el PIN') : tx('Crear un PIN')}</h2><p class="wp"></p>${puntos(0)}<p class="wn mal" role="status"></p>${teclado('data-pt').replace(/data-pt="(.)"/g, 'data-pt="$1" data-w="pt:$1"')}</div><div class="wb"><button class="btn primary" data-pt="ok" data-w="pt:ok"></button><button class="btn" data-w="no">${tx('Cancelar')}</button></div>`;
function pinVent(){ const m = $('cmodal'), v = vent, b = m.querySelector('[data-pt="ok"]'); m.querySelector('.wp').textContent = PASOP[v.paso]; m.querySelector('.pds').outerHTML = puntos(v.pin.length); m.querySelector('.wn').textContent = v.error || ''; b.textContent = textoOk(v); b.classList.toggle('no', !v.pin); }
const focoPt = k => { const f = $('cmodal').querySelector(`[data-pt="${k}"]`); if (f) f.focus({preventScroll:true}); };
function pedirPin(modo){ abrirVentana({tipo:'pin', modo, paso:modo==='crear' ? 'nuevo' : 'actual', pin:'', actual:'', nuevo:'', volver:'#view [data-k="pin"],#view [data-k="pincambiar"]'}); pinVent(); focoPt('1'); }
/* Hecho: se ve en la propia ventana antes de que se cierre sola */
function pinHecho(v, t, d){
  window.launcher.pin('hay').then(x => { conPin = x; if (S.view==='settings') renderPanel(); }); if (vent!==v) return; v.hecho = true; SND.play('done');
  const q = $('cmodal').querySelector('.wdlg'), h = q.offsetHeight; q.style.minHeight = h+'px';
  q.innerHTML = `<div class="wlisto" role="status"><svg aria-hidden="true" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.4 12.4l3.1 3.1 6.1-6.6"/></svg><h2>${t}</h2><p class="wp">${d}</p></div><div class="wb"><button class="btn primary" data-w="no">${tx('Listo')}</button></div>`; q.querySelector('button').focus({preventScroll:true});
  setTimeout(() => { if (vent===v){ navT = performance.now(); cerrarVentana(); } }, 2600);
}
async function teclaVent(k, escrito){
  const v = vent; if (v.va || v.hecho) return; if (escrito){ v.tecleo = k!=='ok'; focoPt(k); SND.play(k==='<' ? 'back' : 'nav'); }
  if (k==='<'){ v.pin = v.pin.slice(0,-1); v.error = ''; pinVent(); return; } if (k!=='ok'){ if (v.pin.length<PINMAX) v.pin += k; v.error = ''; pinVent(); return; }
  if (!v.pin){ v.error = tx('Escribe al menos una cifra.'); pinVent(); return; }
  v.va = true; const p = v.pin, sigue = (paso, e) => { v.pin = ''; v.error = e || ''; if (paso) v.paso = paso; v.va = false; if (vent===v){ pinVent(); focoPt('1'); } }, mal = () => ({ok:false, quedan:5});
  if (v.paso==='actual'){ const r = await window.launcher.pin('probar', p).catch(mal); if (!r.ok) return sigue('', falloPin(r)); v.actual = p; if (v.modo==='quitar'){ await window.launcher.pin('poner', p, null); return pinHecho(v, tx('PIN quitado'), tx('Ya no se pedirá al entrar en tu perfil.')); } return sigue('nuevo'); }
  if (v.paso==='nuevo'){ v.nuevo = p; return sigue('otra'); }
  if (p!==v.nuevo) return sigue('nuevo', tx('No coinciden. Vuelve a elegirlo.')); const r = await window.launcher.pin('poner', v.actual, p).catch(mal); if (!r.ok) return sigue('nuevo', tx('No se pudo guardar.')); pinHecho(v, tx('PIN guardado'), tx('Se pedirá al entrar en tu perfil.'));
}
document.addEventListener('click', e => { const b = typeof vent!=='undefined' && vent && vent.tipo==='pin' && e.target.closest && e.target.closest('#cmodal [data-pt]'); if (b){ vent.tecleo = false; if (b.dataset.pt==='ok' && vent.paso==='otra') sndChg = performance.now(); teclaVent(b.dataset.pt); } });
window.addEventListener('keydown', e => { if (typeof vent!=='undefined' && vent && e.key.startsWith('Arrow')) vent.tecleo = false; }, true);
