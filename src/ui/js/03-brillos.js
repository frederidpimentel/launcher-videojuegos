/* Destellos muy tenues en la luz de la esquina superior izquierda: los mismos de la pantalla de inicio, pero pocos y despacio.
   Se detienen cuando el launcher no está en primer plano, para no gastar nada mientras se juega. */
const BRILLOS = 26;
(() => {
  const spr = [.15,.5,.8].map(h => { const q = document.createElement('canvas'); q.width = q.height = 64; const g = q.getContext('2d'), r = g.createRadialGradient(32,32,0,32,32,32); r.addColorStop(0,'rgba(255,255,255,1)'); r.addColorStop(h,'rgba(255,255,255,.75)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0,0,64,64); return q; });
  const rnd = (a,b) => a+Math.random()*(b-a);
  const ps = Array.from({length:BRILLOS}, (_,i) => { const big = i%6===0; return {x:Math.random(), y:Math.random(), vx:rnd(.003,.009), vy:rnd(-.003,.003), r:big ? rnd(6,11) : rnd(1.2,3.4), a:big ? rnd(.08,.15) : rnd(.3,.62), p:rnd(0,6.28), w:rnd(.35,1), s:big ? 0 : 1+(i%2)}; });
  const col = [26,140,222]; let last = 0, limpio0 = false;
  const lienzo = () => { const h = S.tro ? $('tro') : $('luz'); if (S.tro && !h.firstChild) return null; let c = h.querySelector(':scope>canvas'); if (!c){ c = document.createElement('canvas'); c.className = 'brillos'; c.setAttribute('aria-hidden','true'); h.prepend(c); } return c; };
  const paso = t => {
    requestAnimationFrame(paso);
    if (t-last < 40) return; const dt = Math.min(.1, (t-last)/1000); last = t;
    if (boot || S.det || document.hidden || !document.hasFocus() || !abierto) return;
    const ver = !reduce() && cfg('glowbg'), c = lienzo(); if (!c || (!ver && limpio0)) return;
    const W = Math.round(Math.min(innerWidth*.7, 1150)), H = Math.round(Math.min(innerHeight*.75, 560)), x = c.getContext('2d'); if (c.width!==W || c.height!==H){ c.width = W; c.height = H; }
    x.globalCompositeOperation = 'source-over'; x.clearRect(0,0,W,H); limpio0 = !ver; if (!ver) return;
    const m = luzA.match(/[\d.]+/g); if (m) for (let i=0;i<3;i++) col[i] += (+m[i]-col[i])*Math.min(1, dt*3);
    const T0 = t/1000, cx = innerWidth*.22, cy = innerHeight*.08;
    ps.forEach(q => {
      q.x += q.vx*dt; q.y += q.vy*dt; if (q.x>1.05) q.x = -.05; if (q.y>1.05) q.y = -.05; if (q.y<-.05) q.y = 1.05;
      const X = q.x*W, Y = q.y*H + Math.sin(T0*q.w*.5+q.p)*7, d = Math.hypot((X-cx)/(W*.62), (Y-cy)/(H*.95)), f = Math.max(0, 1-d*d); if (!f) return;
      x.globalAlpha = q.a*f*(.55+.45*Math.sin(T0*q.w+q.p)); x.drawImage(spr[q.s], X-q.r, Y-q.r, q.r*2, q.r*2);
    });
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${col.map(v => Math.round(v+(255-v)*.55)).join(',')})`; x.fillRect(0,0,W,H);
  };
  requestAnimationFrame(paso);
})();
