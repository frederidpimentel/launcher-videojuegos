/* Copia del menú Home que se dibuja encima de un juego. No decide nada: la interfaz (10c-home.js) manda cómo está el menú en cada momento y
   aquí solo se cambia lo que sea distinto, para que las transiciones se vean igual que dentro del launcher. */
let casa = null;
function despejar(){ document.body.replaceChildren(); casa = null; }
function igualar(a, b){
  if (a.nodeType!==b.nodeType || a.nodeName!==b.nodeName || (a.nodeType===1 && a.dataset.h!==b.dataset.h)){ a.replaceWith(b); return; }
  if (a.nodeType!==1){ if (a.nodeValue!==b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name); for (const x of b.attributes) if (a.getAttribute(x.name)!==x.value) a.setAttribute(x.name, x.value);
  const n = [...b.childNodes], v = [...a.childNodes]; n.forEach((x,i) => { if (v[i]) igualar(v[i], x); else a.append(x); }); v.slice(n.length).forEach(x => x.remove());
}
function ponerHome(t){
  const m = document.createElement('template'); m.innerHTML = t; const e = m.content.firstElementChild; if (!e) return false; const nueva = !casa || !casa.isConnected;
  document.documentElement.dataset.pad = e.dataset.pad || 'xbox'; document.documentElement.dataset.casa = e.dataset.casa || 'otro'; document.documentElement.dataset.modo = e.dataset.modo || 'mando'; if (nueva){ document.body.replaceChildren(e); casa = e; } else igualar(casa, e);
  casa.querySelectorAll('.hmtl img').forEach(i => { i.onerror = () => i.parentNode.remove(); }); const lg = casa.querySelector('.hmn1 img'); if (lg) lg.onerror = () => { lg.hidden = true; };
  casa.querySelectorAll('[data-sc]').forEach(x => { x.scrollTop = +x.dataset.y || 0; });
  const p = casa.querySelector('.hmp:not([hidden])'), b = p && casa.querySelector('.hmi.on'); if (b){ const r = b.getBoundingClientRect(), w = p.offsetWidth; p.style.left = Math.max(24, Math.min(innerWidth-w-24, r.left+r.width/2-w/2))+'px'; }
  if (nueva && casa.dataset.anima){ const A = (x, y, d) => x && x.animate([{opacity:0, translate:`0 ${y}px`},{opacity:1, translate:'0 0'}], {duration:340, delay:60+d, easing:'cubic-bezier(.22,.8,.3,1)', fill:'backwards'}); A(casa.querySelector('.hmb'), 40, 0); [...casa.querySelectorAll('.hmt')].forEach((x,i) => A(x, 46, 50+i*45)); A(casa.querySelector('.hmn1'), -26, 40); }
  return true;
}
