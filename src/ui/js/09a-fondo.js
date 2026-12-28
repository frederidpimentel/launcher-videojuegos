/* ===== Fondo de pantalla del usuario (imagen o vídeo) y colores de la interfaz tomados de él ===== */
const FONDO_T = {poco:[.18,.5], medio:[.4,.68], mucho:[.62,.84]};
const fondoImg = () => S.fondo ? `mia/0/fondo?v=${S.fondo.v}` : '';
/* Color dominante: se reparten los píxeles por tono, dando más peso a los vivos, y gana el grupo mayor */
function paleta(src){
  const c = document.createElement('canvas'); c.width = 64; c.height = 36; const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(src, 0, 0, 64, 36);
  const d = x.getImageData(0, 0, 64, 36).data, G = Array.from({length:24}, () => [0,0,0,0]); let vivo = 0;
  for (let i = 0; i < d.length; i += 4){
    const r = d[i]/255, g = d[i+1]/255, b = d[i+2]/255, mx = Math.max(r,g,b), mn = Math.min(r,g,b), k = mx-mn; if (k < .06 || mx < .12) continue;
    const h = ((mx===r ? (g-b)/k : mx===g ? 2+(b-r)/k : 4+(r-g)/k)*60+360)%360, w = k*Math.sqrt(mx), q = G[Math.floor(h/15)%24]; q[0] += w*Math.cos(h*Math.PI/180); q[1] += w*Math.sin(h*Math.PI/180); q[2] += w*k/mx; q[3] += w; vivo += w;
  }
  if (vivo < 25) return deTono(215, .16);                       /* imagen casi gris: acentos grises azulados */
  const s = i => G[(i+23)%24][3]*.6 + G[i][3] + G[(i+1)%24][3]*.6, i = G.map((_,k) => k).reduce((a,b) => s(b)>s(a) ? b : a), q = G[i];
  return deTono((Math.atan2(q[1],q[0])*180/Math.PI+360)%360, Math.max(.5, Math.min(.92, q[2]/q[3]*1.15)));
}
function rgbDe(h, s, l){ const f = n => { const k = (n+h/30)%12; return Math.round(255*(l - s*Math.min(l,1-l)*Math.max(-1, Math.min(k-3, 9-k, 1)))); }; return [f(0),f(8),f(4)]; }
const lumin = c => { const [r,g,b] = c.map(v => { v /= 255; return v<=.03928 ? v/12.92 : ((v+.055)/1.055)**2.4; }); return .2126*r+.7152*g+.0722*b; };
function deTono(h, s){
  let l = .58; while (1.05/(lumin(rgbDe(h,s,l))+.05) < 3 && l > .3) l -= .02;   /* el texto blanco encima siempre se lee */
  let l2 = .74; while (lumin(rgbDe(h,s,l2)) < .42 && l2 < .92) l2 += .02;
  return {acc:rgbDe(h,s,l).join(), acc2:rgbDe(h, Math.min(1,s+.05), l2).join(), mn:rgbDe(h, Math.min(.4,s), .085).join()};
}
function ponerFondo(){
  const h = document.documentElement, f = S.fondo; let e = $('fondo');
  h.classList.toggle('fondo', !!f); const st0 = h.style, p = f && cfg('fondoCol') && f.pal;
  for (const [k, v] of [['--acc', p && `rgb(${p.acc})`], ['--acc2', p && `rgb(${p.acc2})`], ['--mn', p && p.mn], ['--panel', p && `rgba(${p.mn},.62)`]]) if (v) st0.setProperty(k, v); else st0.removeProperty(k);
  const az = AZUL; AZUL = p ? `rgba(${p.acc},.42)` : AZUL0; if (az!==AZUL){ luzK = ''; ponerLuz(AZUL); }
  if (!f){ if (e) e.remove(); st0.removeProperty('--fimg'); return; }
  const [a, b] = FONDO_T[cfg('fondoOsc')] || FONDO_T.medio; st0.setProperty('--fa1', a); st0.setProperty('--fb1', b); st0.setProperty('--fimg', `url("app://launcher/${fondoImg()}")`);
  if (!e){ e = document.createElement('div'); e.id = 'fondo'; e.setAttribute('aria-hidden','true'); document.body.prepend(e); }
  const v = e.querySelector('video');
  if (f.t!=='video'){ if (v) v.remove(); return; }
  if (v && v.dataset.v===String(f.v)){ moverFondo(); return; } if (v) v.remove();
  const n = document.createElement('video'); Object.assign(n, {muted:true, loop:true, playsInline:true, src:'fondo/video?v='+f.v}); n.dataset.v = f.v; n.onerror = () => n.remove(); e.appendChild(n); moverFondo();
}
/* El vídeo se detiene cuando no se ve o el launcher no está delante, para no gastar nada mientras se juega */
function moverFondo(){ const v = document.querySelector('#fondo video'); if (!v) return; const on = document.hasFocus() && !document.hidden && !S.det && !reduce(); if (on && v.paused) v.play().catch(() => {}); else if (!on && !v.paused) v.pause(); }
['focus','blur'].forEach(n => window.addEventListener(n, () => setTimeout(moverFondo, 60))); document.addEventListener('visibilitychange', moverFondo); setInterval(moverFondo, 1500);
async function fondoNuevo(f, lienzo){ S.fondo = {...f, pal:paleta(lienzo)}; if (f.t==='img') window.launcher.fondoVideo(null).catch(() => {}); ponerFondo(); save(); }
function quitarFondo(){ window.launcher.imagenPropia('0', 'fondo', null); window.launcher.fondoVideo(null); delete S.fondo; ponerFondo(); save(); }
/* que: número (Wallpaper Engine) o 'elegir'. De un vídeo se guarda además un fotograma, para los colores y para cuando está parado */
async function fondoVideo(que){
  const ok = await window.launcher.fondoVideo(que).catch(() => false); if (!ok){ if (que!=='elegir') renderCover(tx('No se pudo usar ese vídeo.')); return; }
  const v = document.createElement('video'), t = Date.now(); Object.assign(v, {muted:true, src:'fondo/video?v='+t});
  const c = await new Promise(fin => {
    const x = setTimeout(() => fin(null), 12000); v.onerror = () => { clearTimeout(x); fin(null); }; v.onloadeddata = () => { v.currentTime = Math.min(2, (v.duration||4)/3); };
    v.onseeked = () => { clearTimeout(x); const k = Math.min(1, 1920/v.videoWidth), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth*k); c.height = Math.round(v.videoHeight*k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); fin(c); };
  });
  v.removeAttribute('src'); v.load();
  if (!c || !await window.launcher.imagenPropia('0', 'fondo', c.toDataURL('image/jpeg', .85)).catch(() => false)){ window.launcher.fondoVideo(null); if (S.fondo && S.fondo.t==='video'){ delete S.fondo; ponerFondo(); save(); } renderCover(tx('Este vídeo no se puede reproducir aquí. Prueba con un MP4 (H.264) o un WebM.')); return; }
  await fondoNuevo({t:'video', v:t}, c); renderCover(tx('Fondo en vídeo puesto. Se detiene solo cuando juegas.'));
}
