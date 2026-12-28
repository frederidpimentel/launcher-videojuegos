/* Avisos animados de logros y trofeos: monta la animación (00b-animacion.js), la hace avanzar y la retira. Los usan la interfaz y aviso.html,
   la página que se dibuja encima de un juego. o: {tipo: logro, raro, dlc, juego o total · nombre, logros, imagen · pie: ofrece ver los logros ·
   control: 'mando' o 'teclado' · quieto: sin movimiento · encima: sobre un juego · vista: [ancho, alto] si no es toda la ventana} */
let logroA = null, logroMal = false, controlL = 'mando';
/* Con el movimiento reducido solo se ven dos momentos: el nombre y el recuento */
const FIJOS = {logro:[1.4,3.5], raro:[1.4,3.5], juego:[4.9,8.2], dlc:[3,6], total:[8.65,12.65]}, FIJO = 3.6;
/* Cuánto se oscurece lo de detrás */
function veloL(tipo, t, fin){
  const k = x => Math.min(1, Math.max(0, x)); return (tipo==='logro' || tipo==='raro' ? 0 : tipo==='dlc' ? .45 : tipo==='total' ? 1-.8*k((t-5.85)/.9) : 1)*k(t/.8)*k((fin-.3-t)/.9);
}
/* Deja lista la animación, sin empezarla. Devuelve en qué segundos entra cada cosa, o null si este equipo no puede dibujarla */
function prepararLogro(o){
  if (logroMal) return null;
  try {
    let e = document.getElementById('lesc'); if (!e){ e = nodoA('div'); e.id = 'lesc'; e.append(nodoA('div', 'velo'), nodoA('div', 'lhit')); } if (!e.isConnected) document.body.append(e);
    e.hidden = false; e.className = 'lz-'+o.tipo; e.dataset.casa = o.casa || 'otro'; e.style.opacity = ''; const r = AvisoCien.monta(e, o); if (!r){ e.remove(); logroMal = true; return null; }
    controlL = o.control || 'mando'; AvisoCien.usa(controlL); AvisoCien.llena(0); AvisoCien.pinta(0); logroA = {e, o, r, ll:0, prieta:false, corta:0};
    return o.quieto ? {sonido:0, salida:FIJO*2, fin:FIJO*2+.6, cambio:FIJO, fuera:FIJO*2} : {sonido:r.sonido, salida:r.salida, fin:r.fin, cambio:r.cambio, fuera:r.fuera};
  } catch (x){ console.warn(x); logroMal = true; logroA = null; const e = document.getElementById('lesc'); if (e) e.remove(); return null; }
}
/* Se resuelve cuando ha desaparecido */
function correrLogro(){
  const a = logroA; if (!a) return Promise.resolve(false); const {e, o, r} = a, velo = e.querySelector('.velo'), hit = e.querySelector('.lhit');
  return new Promise(listo => {
    let hecho = false, t0 = 0, ant = 0, n = 0, suma = 0, cal = 1; const fin = o.quieto ? FIJO*2+.6 : r.fin+.1;
    const acaba = () => { if (hecho) return; hecho = true; clearTimeout(guardia); if (logroA===a) logroA = null; e.hidden = true; r.el.style.clipPath = r.el.style.maskImage = ''; AvisoCien.suelta(); listo(true); };
    const guardia = setTimeout(acaba, fin*1000+2500);                       /* con la ventana tapada no se dibuja, pero la cola sigue */
    const paso = ahora => {
      if (hecho) return; if (!t0) t0 = ant = ahora; const t = (ahora-t0)/1000, dt = Math.min(.1, (ahora-ant)/1000); ant = ahora;
      try {
        /* Si el equipo no llega, se dibuja con menos detalle en vez de ir a tirones */
        if (!o.quieto && t>.12 && cal>.6){ n++; suma += dt; if (n===12){ if (suma/n>.027){ cal *= .72; AvisoCien.calidad(cal); } n = suma = 0; } }
        a.ll = Math.min(1, Math.max(0, a.ll+(a.prieta ? dt/.8 : -dt/.25))); AvisoCien.llena(a.ll); AvisoCien.usa(controlL);
        const x = o.quieto ? FIJOS[o.tipo][t<FIJO ? 0 : 1] : t; AvisoCien.pinta(x); velo.style.opacity = o.quieto ? veloL(o.tipo, x, 99) : veloL(o.tipo, x, r.fin);
        hit.hidden = !(o.pie && x>r.abre && x<r.fuera);
        if (o.encima && !o.quieto && FRANJA[o.tipo]) franja(r, o.tipo, t);
      } catch (z){ console.warn(z); logroMal = true; return acaba(); }
      if (o.quieto && t>fin-.4) e.style.opacity = Math.max(0, (fin-t)/.4);
      if (a.corta){ a.corta += dt; e.style.opacity = Math.max(0, 1-a.corta/.25); }
      if (t<fin && a.corta<.3) requestAnimationFrame(paso); else acaba();
    };
    requestAnimationFrame(paso);
  });
}
/* Encima de un juego, en cuanto queda la pastilla solo se redibuja esa parte de la pantalla: [arriba, a los lados, desde cuándo]. Los bordes se desvanecen */
const FRANJA = {dlc:[330,60,2.2], juego:[330,60,3.6], total:[500,300,7.2]};
function franja(r, tipo, t){
  const [y, x, ini] = FRANJA[tipo], k = Math.min(1, Math.max(0, Math.min((t-ini)/.6, (r.fuera+.25-t)/.4))), e = r.el.style; if (!k){ if (e.clipPath) e.clipPath = e.maskImage = ''; return; }
  const a = (y*k).toFixed(1), l = (x*k).toFixed(1), f = 100; e.clipPath = `inset(${a}px ${l}px 0)`; e.maskComposite = 'intersect';
  e.maskImage = `linear-gradient(90deg,transparent ${l}px,#000 ${+l+f}px,#000 calc(100% - ${+l+f}px),transparent calc(100% - ${l}px)),linear-gradient(transparent ${a}px,#000 ${+a+f}px)`;
}
/* La línea «Mantén…» o «Pulsa H…» está a la vista */
const pieL = () => !!logroA && !!logroA.o.pie && !logroA.e.querySelector('.lhit').hidden;
