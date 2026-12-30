/* Avisos animados de los logros y los trofeos. Los usa 00c-logro.js. Un solo objeto que se transforma:
   una luz por cada logro -> trofeo en 3D -> pastilla con el texto -> trofeo -> punto de luz.
   Todo el dibujo es función del tiempo: AvisoCien.pinta(t) da siempre el mismo fotograma. */
const AvisoCien = (() => {
  let W = 1100, H = 720; const SUELO = 170;            /* escenario en px; SUELO: del centro de la pastilla al borde inferior */
  /* Cinco versiones: los avisos corrientes; blanca, un logro normal; azul, el juego base; morada, un DLC, más breve y contenida; plateada, el 100 % de todo, la mayor */
  const JUEGO = {sonido:.35, llamadas:[.40,.64,.87], T:{golpe:1.11, disco:2.36, abre:2.6, texto:2.86, cambio:6.3, fuera:10.5, cierra:10.75, punto:11.3, fin:12.3}};
  const DLC = {sonido:.05, llamadas:[.20,.27,.34], T:{golpe:.45, disco:.42, abre:.95, texto:1.2, cambio:4.3, fuera:7.6, cierra:7.8, punto:8.3, fin:9.2}};
  const TOTAL = {sonido:0, llamadas:[.50,1.05,1.60], T:{golpe:2.35, disco:6.15, abre:6.37, texto:6.65, cambio:10.35, fuera:14.35, cierra:14.6, punto:15.15, fin:16.35}};
  /* Logro normal: la medalla de los logros, breve y sin fuegos. Al girar deja ver la imagen del logro */
  const LOGRO = {sonido:.05, llamadas:[.10,.14,.18], T:{golpe:.30, disco:.26, abre:.66, texto:.84, gira:1.75, cambio:99, vuelve:4.95, fuera:4.95, cierra:5.1, punto:5.5, fin:6.3}};
  /* Aviso corriente (amigos, mando, Steam…): todos iguales. Un punto de luz, el disco con su icono o su foto, y la pastilla */
  const AVISO = {sonido:.05, llamadas:[.06,.08,.1], T:{golpe:.16, disco:.12, abre:.40, texto:.52, cambio:99, gira:99, vuelve:99}};
  const PET = .65, PET2 = 1.30, GEMA = 2.00;      /* tras el golpe plateado: encaja la flor grande, encajan las dos pequeñas y se enciende la gema */
  let Z = 0, L = 0, O = 0, A = 0, tipo = 0, M = [], lleno = 0;               /* Z: versión plateada; L: logro normal (O: raro, con toques dorados), que parte de la de DLC (D); A: aviso corriente, que parte de la del logro. M: sus mensajes, uno detrás de otro; lleno: cuánto se lleva manteniendo el botón, 0..1 */
  let D = 0, LLAMADAS = JUEGO.llamadas, T = JUEGO.T;
  const cl = (x,a=0,b=1) => Math.min(b, Math.max(a, x)), mix = (a,b,k) => a+(b-a)*k, tr = (t,a,b) => cl((t-a)/(b-a));
  const sale = k => 1-(1-k)**4, entra = k => k**3, suave = k => k<.5 ? 4*k**3 : 1-(-2*k+2)**3/2;
  const muelle = (k, z=.42, w=11) => k<=0 ? 0 : k>=1 ? 1 : 1-Math.exp(-z*w*k)*Math.cos(w*Math.sqrt(1-z*z)*k)*(1-k**6);
  const az = n => { const s = Math.sin(n*127.1+11.7)*43758.5453; return s-Math.floor(s); };

  /* ── Trofeo del launcher, tallado en facetas ── */
  const CX = 9.09, CY = 12, CE = 8.24, PZ = [];
  function pieza(tris, c, dir, i){ PZ.push({ini:0, n:0, tris, c, dir, eje:[az(i)-.5, az(i+40)-.5, az(i+80)-.5]}); }
  { const P = [[17.33,8.24],[14.92,10.65],[14.92,14.07],[11.5,14.07],[9.09,16.48],[6.68,14.07],[3.26,14.07],[3.26,10.65],[.85,8.24],[3.26,5.83],[3.26,2.41],[6.68,2.41],[9.09,0],[11.5,2.41],[14.92,2.41],[14.92,5.83]].map(([x,y]) => [x-CX, CY-y]);
    const ey = CY-CE, aro = (p,r) => { const a = Math.atan2(p[1]-ey, p[0]); return [Math.cos(a)*r, ey+Math.sin(a)*r]; };
    for (let i = 0; i < 16; i += 2){ const pt = P[i], tri = [];
      for (const j of [15+i, 1+i]){ const nt = P[j%16], a = aro(pt,3.5), b = aro(nt,3.5);
        for (const s of [1,-1]){ const A = [...a,2.5*s], B = [...b,1.5*s], N = [...nt,.55*s], V = [...pt,.4*s]; tri.push([V,N,A],[N,B,A]);
          const A2 = [...aro(pt,3.05),1.2*s], B2 = [...aro(nt,3.05),.8*s]; tri.push([A,B,A2],[B,B2,A2]); }
        tri.push([[...pt,.4],[...pt,-.4],[...nt,.55]],[[...pt,-.4],[...nt,-.55],[...nt,.55]]); }
      const m = aro(pt,5.6), d = Math.atan2(m[1]-ey, m[0]); pieza(tri, [m[0],m[1],0], [Math.cos(d),Math.sin(d)], i); }
    [[[3.48,16.98],[5.66,21.51],[7.58,21.51],[7.58,18.16],[5.66,16.98]], [[14.7,16.98],[12.52,21.51],[10.6,21.51],[10.6,18.16],[12.52,16.98]], [[3,22.64],[15.18,22.64],[15.18,24],[3,24]]].forEach((q,k) => {
      const v = q.map(([x,y]) => [x-CX, CY-y]), c = v.reduce((s,p) => [s[0]+p[0]/v.length, s[1]+p[1]/v.length], [0,0]), tri = [], g = k===2 ? .9 : 1.5;
      v.forEach((p,i) => { const n = v[(i+1)%v.length]; for (const s of [1,-1]) tri.push([[...p,.5*s],[...n,.5*s],[...c,g*s]]); tri.push([[...p,.5],[...p,-.5],[...n,.5]],[[...p,-.5],[...n,-.5],[...n,.5]]); });
      pieza(tri, [...c,0], k===0 ? [-.8,-.6] : k===1 ? [.8,-.6] : [0,-1], 20+k); }); }

  /* ── Medalla de los logros de Steam: comparte la flor con el trofeo (sus ocho primeras piezas) y lleva dos cintas ── */
  const CINTAS = [[[4.95,16.94],[2.3,16.94],[0,20.9],[2.76,20.9],[4.4,24],[7.2,19.2]],[[13.23,16.94],[15.88,16.94],[18.18,20.9],[15.42,20.9],[13.78,24],[10.98,19.2]]].map(q => {
    const v = q.map(([x,y]) => [x-CX,CY-y]), c = v.reduce((s,p) => [s[0]+p[0]/6,s[1]+p[1]/6],[0,0]), tris = []; v.forEach((p,i) => { const n = v[(i+1)%6]; for (const s of [1,-1]) tris.push([[...p,.4*s],[...n,.4*s],[...c,1.35*s]]); tris.push([[...p,.4],[...p,-.4],[...n,.4]],[[...p,-.4],[...n,-.4],[...n,.4]]); }); return {ini:0, n:0, tris}; });
  /* ── Trofeo del 100 %, «Relieve»: la silueta del original, con dos flores escalonadas por delante y por detrás, gema, hojas talladas y base de tres escalones.
        Los aros no son parte del trofeo: solo salen en la animación ── */
  const PS = [], ANILLOS = []; const EY = CY-CE;
  { const C = Math.cos, S = Math.sin, TAU = Math.PI*2, FR = 8.4, FR2 = 6.1, Q = Math.PI/8, pza = (tris, mat = 1) => ({tris, mat});
    /* cuerpo torneado con n caras; perfil: [[y, radio]…] */
    function torno(perfil, n, {x = 0, z = 0, giro = .5, mat = 1, tinte, fz = 1, tapas = true} = {}){ const t = [], p = (i,k) => { const a = (i+giro)/n*TAU; return [x+C(a)*perfil[k][1], perfil[k][0], z+S(a)*perfil[k][1]*fz]; };
      for (let k = 0; k < perfil.length-1; k++) for (let i = 0; i < n; i++){ const A = p(i,k), B = p(i+1,k), D = p(i,k+1), E = p(i+1,k+1); t.push([A,B,D],[B,E,D]); }
      if (tapas) for (const k of [0,perfil.length-1]) if (perfil[k][1]>0) for (let i = 0; i < n; i++) t.push([p(i,k),p(i+1,k),[x,perfil[k][0],z]]); return pza(t,mat,tinte); }
    const gema = (x,y,z,r,tinte,k = 1) => torno([[y-r*k,0],[y-r*.62*k,r*.62],[y-r*.12,r],[y+r*.12,r],[y+r*.62*k,r*.66],[y+r*.86*k,r*.34],[y+r*k,0]],10,{x,z,mat:2,tinte});
    const gemaFrente = (x,y,z,r,tinte) => { const g = gema(0,0,0,r,tinte); g.tris = g.tris.map(q => q.map(p => [x+p[0],y+p[2],z+p[1]*.85])); return g; };
    /* la flor del launcher, de frente: ocho pétalos con arista alrededor de un hueco */
    function flor(x,y,z,R,{gem = [1,1,1], hondo = 1, giro = 0} = {}){ const e = R/8.4, Q = Math.PI/8, L = [], q = (a,r,h) => [x+C(a)*r*e, y+S(a)*r*e, z+h*e*hondo];
      for (let i = 0; i < 8; i++){ const a = i*Math.PI/4+giro, t = []; for (const l of [1,-1]) for (const s of [1,-1]){ const V = q(a,8.4,.3*s), N = q(a+l*Q,6.2,.55*s), B = q(a+l*Q,3.45,1.9*s), A = q(a,3.45,2.9*s), M = q(a,5.9,2.3*s), a2 = q(a,3,1.4*s), b2 = q(a+l*Q,3,1*s); t.push([V,N,M],[N,B,M],[B,A,M],[A,B,a2],[B,b2,a2]); if (s>0) t.push([V,N,q(a,8.4,-.3)],[N,q(a+l*Q,6.2,-.55),q(a,8.4,-.3)]); } L.push(pza(t)); }
      if (gem) L.push(gemaFrente(x,y,z,2.95*e,gem)); return L; }
    /* placa tallada: canto, bisel y una meseta que remata en arista */
    function placa(v, canto, alto, {z = 0, k = .5, mat = 1, tinte} = {}){ const n = v.length, c = v.reduce((a,p) => [a[0]+p[0]/n,a[1]+p[1]/n],[0,0]), t = [], e = (p,h,s) => [p[0],p[1],z+h*s], m = v.map(p => [c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k]);
      for (let i = 0; i < n; i++){ const j = (i+1)%n; for (const s of [1,-1]) t.push([e(v[i],canto,s),e(v[j],canto,s),e(m[i],alto,s)],[e(v[j],canto,s),e(m[j],alto,s),e(m[i],alto,s)],[e(m[i],alto,s),e(m[j],alto,s),e(c,alto*1.18,s)]); t.push([e(v[i],canto,1),e(v[i],canto,-1),e(v[j],canto,1)],[e(v[i],canto,-1),e(v[j],canto,-1),e(v[j],canto,1)]); } return pza(t,mat,tinte); }
    /* cada pieza sabe hacia dónde sale despedida y cuándo encaja */
    const pon = (p, ini) => { let c = [0,0,0], n = 0; for (const t of p.tris) for (const v of t){ c = c.map((k,i) => k+v[i]); n++; } c = c.map(k => k/n); const x = c[0], y = c[1]-EY, l = Math.hypot(x,y), dir = l>.5 ? [x/l,y/l] : [0,0]; PS.push({ini:0, n:0, tris:p.tris, c, dir, lock:ini, mat:p.mat, eje:[az(PS.length+7)-.5, az(PS.length+57)-.5, az(PS.length+97)-.5]}); };
    const barra = (y0,y1,r) => torno([[y0,r],[y0+(y1-y0)*.62,r],[y1,r*.95]],8,{fz:.62}), HOJA = [[5.61,-4.98],[3.43,-9.51],[1.51,-9.51],[1.51,-6.16],[3.43,-4.98]];
    pon(barra(-12.3,-11.5,7.0),.05); pon(barra(-11.5,-10.9,5.7),.13); pon(barra(-10.9,-10.4,4.4),.21);
    for (const l of [1,-1]) pon(placa(HOJA.map(([x,y]) => [x*l,y]),.8,2.3),.34);
    flor(0,EY,0,FR,{gem:null, hondo:1}).forEach((p,i) => pon(p,PET+i*.02));
    for (const z of [1,-1]) flor(0,EY,z*2.1,FR2,{hondo:1.15, giro:Q}).forEach((p,i) => pon(p,p.mat===2 ? GEMA-.18 : PET2+i*.02));
    const aro = (R,r) => { const t = [], n = 72, k = 6, p = (i,j) => { const a = i/n*Math.PI*2, b = j/k*Math.PI*2, q = R+Math.cos(b)*r; return [Math.cos(a)*q, Math.sin(a)*q, Math.sin(b)*r*1.7]; }; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++){ const A = p(i,j), B = p(i+1,j), C = p(i,j+1), E = p(i+1,j+1); t.push([A,B,C],[B,E,C]); } ANILLOS.push({ini:0, n:0, tris:t}); };
    aro(10.9,.20); aro(12.2,.13); }

  const VS2 = `#version 300 es
in vec2 a; out vec2 p; uniform vec2 uR; void main(){ p = a*uR*.5; gl_Position = vec4(a,0,1); }`;
  const FS2 = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
uniform float uT, uGlow, uBorde, uBarre, uDiscoA, uLlama, uTono, uLleno; uniform vec2 uC; uniform vec4 uP; uniform vec3 uO1, uO2, uO3; uniform vec2 uOrbe, uR; uniform float uAlc, uFlash, uFlare;
uniform float uOro; vec3 tono(vec3 c){ if (uTono > 2.5){ float l = dot(c,vec3(.24,.44,.32)); return mix(vec3(l)*mix(vec3(.86,.96,1.16), vec3(1.34,1.10,.54), uOro*smoothstep(.16,.62,l)), c, .16*(1.-uOro))*.86; } if (uTono > 1.5){ float l = dot(c,vec3(.24,.44,.32)); return mix(vec3(l)*vec3(.91,.98,1.10), c, .13)*1.12; } return mix(c, vec3(.52*c.r+.48*c.b, .37*c.r+.55*c.g+.08*c.b, c.b), uTono); }
float h1(float n){ return fract(sin(n*91.7)*43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); float k = i.x+i.y*57.; return mix(mix(h1(k),h1(k+1.),f.x),mix(h1(k+57.),h1(k+58.),f.x),f.y); }
float pn(float x, float N){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h1(mod(i,N)+3.),h1(mod(i+1.,N)+3.),f); }
float caja(vec2 q, vec2 b, float r){ vec2 d = abs(q)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
/* recorrido por el borde, 0..1 */
float hayZ(){ return step(1.5,uTono)*step(uTono,2.5); }
float vuelta(vec2 q, float w, float r){ float l = 2.*(w-r), c = 3.14159*r, L = 2.*l+2.*c;
  if (q.x > w-r) return (l+(1.5708-atan(q.y,q.x-w+r))*r)/L; if (q.x < -w+r){ float a = atan(q.y,-(q.x+w-r)); return (2.*l+c+(1.5708+a)*r)/L; }
  return q.y > 0. ? (q.x+w-r)/L : (l+c+(w-r-q.x))/L; }
vec3 onda(vec3 u, vec2 q){ float d = length(q)-u.x; float a = exp(-d*d/(u.y*u.y))+(d<0.?.10*exp(d/60.):0.); return vec3(.62,.86,1.)*a*u.z; }
void main(){
  vec3 c = vec3(0); float A = 0., kT = 1.;
  vec2 q = p-uP.xy; float hay = step(1.,uP.w), d = caja(q, uP.zw, uP.w);
  /* luz alrededor del trofeo */
  float r = length(p-uC); float g = exp(-r*r/9000.)*.55+exp(-r/34.)*.55; c += vec3(.16,.55,1.)*g*uGlow; A += g*uGlow*.30;
  float an = atan(p.y-uC.y,p.x-uC.x), gi = an/6.28318+uT*.018, ry = min(pow(pn(gi*53.,53.)*(.35+.65*pn(gi*23.-uT*.35,23.)),1.7),.34)*1.25*exp(-r/uAlc)*smoothstep(20.,60.,r); c += vec3(.5,.82,1.)*ry*uLlama*2.6; A += ry*uLlama*.6;
  /* sombra y cuerpo de la pastilla */
  if (hay > .5){
    float s = exp(-max(d,0.)/22.)*.55*smoothstep(0.,1.,max(d,0.)); vec3 pre = c; float B = clamp(A,0.,1.);
    c = pre*(1.-.0*s); A = max(B, s*smoothstep(0.,30.,uP.w)*.8);
    float in_ = clamp(.5-d,0.,1.), u = clamp((q.x+uP.z)/(2.*uP.z),0.,1.);
    vec3 f = mix(vec3(.059,.33,.60),vec3(.039,.102,.235),smoothstep(0.,.55,u)); f = mix(f,vec3(.047,.078,.19),smoothstep(.5,1.,u));
    f += vec3(.10,.22,.42)*max(n2(vec2(q.x*.011-uT*.35,q.y*.02+uT*.12))-.35,-.12)*.55;
    f += vec3(.35,.62,.9)*.13*smoothstep(uP.w,-uP.w*.2,uP.w-q.y);
    f += vec3(.16,.55,1.)*exp(-length(p-uC)/52.)*.55;
    float b = (q.x-uBarre)+q.y*.45; f += vec3(.55,.82,1.)*(exp(-b*b/900.)*.42+exp(-b*b/9000.)*.16);
    c = mix(c,f,in_); A = mix(A,1.,in_); kT = mix(1.,uTono>2.5 ? 1. : .42+.4*exp(-length(p-uC)/70.),in_);
    /* borde y dos cometas que lo recorren */
    float li = exp(-d*d/1.6), ha = exp(-abs(d)/7.), w = vuelta(q,uP.z,uP.w), k1 = fract(w-uT*.19), k2 = fract(w-uT*.19+.5), co = (pow(k1,12.)*smoothstep(1.,.982,k1)+pow(k2,12.)*smoothstep(1.,.982,k2))*step(uTono,2.5);
    c += vec3(.47,.76,1.)*li*.5*uBorde+vec3(.9,.97,1.)*(li*1.3+ha*.5)*co*uBorde; A += (li*.5+(li+ha*.4)*co)*uBorde; if (uLleno > 0.){ float ll = smoothstep(0.,.03,uLleno-w+.03*smoothstep(.9,1.,uLleno))*mix(smoothstep(0.,.03,w),1.,smoothstep(.9,1.,uLleno))*(li*1.5+ha*.45); c += vec3(1.)*ll; A += ll; } }
  /* disco del trofeo */
  if (uDiscoA > .001){ float z2 = step(1.5,uTono); float e = length(p-uC)-uOrbe.x, k = clamp(.5-e,0.,1.)*uDiscoA; vec2 z = (p-uC)/max(uOrbe.x,1.);
    vec3 t = mix(vec3(.36,.75,1.),vec3(.07,.42,.76),smoothstep(0.,1.25,length(z-vec2(-.35,.45)))); t = mix(t,mix(vec3(.30,.33,.40),vec3(.035,.04,.06),smoothstep(0.,1.2,length(z-vec2(-.3,.45)))),z2); t += vec3(.6,.85,1.)*pow(clamp(length(z),0.,1.),9.)*mix(.55,1.1,z2); t = mix(t,vec3(.93,.98,1.),uOrbe.y);
    c = mix(c,t,k); A = mix(A,1.,k); kT = mix(kT,1.,k); }
  vec3 on = onda(uO1,p-uC)+onda(uO2,p-uC)+onda(uO3,p-uC); float z3 = hayZ(); if (z3 < .5) c += on; A += on.b*.55;
  /* nunca se nota el corte del escenario */
  float m = smoothstep(uR.x*.5,uR.x*.5-120.,abs(p.x))*smoothstep(uR.y*.5-5.,uR.y*.5-130.,p.y); c *= m; A *= m; A = clamp(A,0.,1.); 
  c += (h1(dot(p,vec2(1.37,7.91)))-.5)/255.*step(.004,A); c = mix(max(c,0.),tono(max(c,0.)),mix(kT,1.,z3));
  if (z3 > .5){ /* ondas con el blanco abierto en colores, destello ancho y fogonazo */
    vec2 w = p-uC; vec3 ir = vec3(0); for (int i = 0; i < 3; i++){ vec3 U = i==0 ? uO1 : i==1 ? uO2 : uO3; vec3 dd = vec3(length(w))-U.x-vec3(-1.,0.,1.)*U.y*.20; ir += exp(-dd*dd/(U.y*U.y))*U.z*.72; }
    vec3 fl = vec3(.86,.93,1.)*(exp(-abs(w.y)/2.6)*exp(-abs(w.x)/330.)+.35*exp(-abs(w.y)/14.)*exp(-abs(w.x)/210.))*uFlare; vec3 fo = vec3(.93,.97,1.)*exp(-r/(60.+330.*uFlash))*uFlash*1.25;
    c += (ir+fl+fo)*m; A = clamp(A+(max(ir.g,0.)*.4+fl.b*.5+fo.b*.8)*m,0.,1.); }
  o = vec4(c,A);
}`;
  const VS3 = `#version 300 es
in vec3 a, n; uniform vec2 uR, uC; uniform mat3 uG, uL; uniform vec3 uPc, uOf; uniform float uS, uZ; out vec3 N, V;
void main(){ vec3 q = uG*(uL*(a-uPc)+uPc+uOf); N = uG*uL*n; vec3 s = q*uS+vec3(0,0,uZ); float k = 1./(1.-s.z/900.); V = s; gl_Position = vec4((uC+s.xy*k)/(uR*.5), -s.z/600., 1.); }`;
  const FS3 = `#version 300 es
precision highp float; in vec3 N, V; out vec4 o; uniform float uT, uCal, uA, uS, uTono, uMat;
uniform float uOro; vec3 tono(vec3 c){ if (uTono > 2.5){ float l = dot(c,vec3(.24,.44,.32)); return mix(vec3(l)*mix(vec3(.86,.96,1.16), vec3(1.34,1.10,.54), uOro*smoothstep(-.4,.35,l)), c, .16*(1.-uOro))*1.16; } if (uTono > 1.5){ float l = dot(c,vec3(.24,.44,.32)); return mix(vec3(l)*vec3(.91,.98,1.10), c, .13)*1.12; } return mix(c, vec3(.52*c.r+.48*c.b, .37*c.r+.55*c.g+.08*c.b, c.b), uTono); }

float foco(vec3 r, vec3 l, float k){ return pow(max(dot(r,normalize(l)),0.),k); }
void main(){ vec3 n = normalize(N), v = normalize(vec3(-V.xy/(uS*26.),1.)); if (dot(n,v)<0.) n = -n; vec3 r = reflect(-v,n);
  float dif = max(dot(n,normalize(vec3(-.45,.75,.6))),0.), g = uT*.9;
  float l = .20+.50*dif+.35*smoothstep(-.3,.9,r.y);
  vec3 c = mix(vec3(.05,.27,.62),vec3(.55,.80,1.),smoothstep(.15,.7,l)); c = mix(c,vec3(.97,.99,1.),smoothstep(.55,1.,l));
  c += vec3(1.)*foco(r,vec3(-.5,.6,.7),22.)*.9+vec3(.6,.9,1.)*foco(r,vec3(sin(g),.25,.75),40.)*1.1+vec3(.35,.5,1.)*foco(r,vec3(.8,-.5,.4),8.)*.35;
  if (uMat > .5){ /* plata pulida; la gema (2) abre la luz en colores */
    float h = r.y*.75+r.x*.28, b = .5+.5*sin(h*7.+g*.35+n.x*2.); float m = .02+.42*smoothstep(-.35,.8,h)+.50*smoothstep(.60,.97,b)+.26*dif*dif;
    c = mix(vec3(.055,.07,.11),vec3(.93,.955,1.),clamp(m,0.,1.)); c *= mix(vec3(1.),vec3(.86,.92,1.06),smoothstep(.2,-.6,n.y)*.8);
    vec3 pr = .5+.5*cos(6.2832*(h*1.6+n.x*.7+g*.06+vec3(0.,.33,.67))); float e = uMat>1.5 ? .55 : .10; c = mix(c,c*.55+pr*.75,e*smoothstep(.25,.9,m)); if (uMat>1.5) c += vec3(.16,.20,.28);
    c += foco(r,vec3(-.5,.6,.7),30.)*1.1+foco(r,vec3(sin(g*1.3),.25,.75),50.)*1.4+foco(r,vec3(.7,.1,.6),18.)*.45; }
  float f = pow(1.-max(dot(n,v),0.),3.); c += vec3(.5,.85,1.)*f*.6; c = mix(c,vec3(1.),uCal); o = vec4(uMat>.5 ? c : tono(c),1.)*uA; }`;
  const VSP = `#version 300 es
in vec4 a; in vec4 k; uniform vec2 uR; uniform float uD; out vec4 K; void main(){ K = k; gl_Position = vec4(a.xy/(uR*.5),0,1); gl_PointSize = a.z*uD; }`;
  const FSP = `#version 300 es
precision mediump float; in vec4 K; out vec4 o; uniform float uTono; uniform float uOro; vec3 tono(vec3 c){ if (uTono > 2.5){ float l = dot(c,vec3(.24,.44,.32)); return mix(vec3(l)*mix(vec3(.86,.96,1.16), vec3(1.34,1.10,.54), uOro*1.), c, .16*(1.-uOro))*1.; } if (uTono > 1.5){ float l = dot(c,vec3(.24,.44,.32)); return mix(vec3(l)*vec3(.91,.98,1.10), c, .13)*1.12; } return mix(c, vec3(.52*c.r+.48*c.b, .37*c.r+.55*c.g+.08*c.b, c.b), uTono); }
void main(){ float r = length(gl_PointCoord-.5)*2.; float g = exp(-r*r*7.)*.75+exp(-r*r*60.)*1.2; g *= smoothstep(1.,.7,r); float al = K.a; if (al > 1.5){ al -= 2.; vec2 e = abs(gl_PointCoord-.5)*2.; g = (exp(-e.x*4.5-e.y*42.)+exp(-e.y*4.5-e.x*42.))*1.3+exp(-r*r*70.)*1.2; g *= smoothstep(1.,.6,max(e.x,e.y)); } vec3 c = mix(K.rgb,vec3(1),smoothstep(.5,1.4,g))*g*al; o = vec4(tono(c),g*al*.45); }`;

  let roto = false, vista = null, tope = 1; let gl, cv, p2, p3, pp, vao2, vao3, vaop, bp, dpr = 1, el, txs = [], anchoT = 0, total = 10; const U = new Map();
  const prog = (v,f) => { const p = gl.createProgram(); for (const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){ const x = gl.createShader(t); gl.shaderSource(x,s); gl.compileShader(x); if (!gl.getShaderParameter(x,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p,x); } gl.linkProgram(p); U.set(p,{}); return p; };
  const u = (p,n) => U.get(p)[n] ??= gl.getUniformLocation(p,n);
  const f = (p,n,...v) => gl['uniform'+v.length+'f'](u(p,n),...v);
  function atr(p,n,s,paso,des){ const l = gl.getAttribLocation(p,n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,s,gl.FLOAT,false,paso,des); }
  function prepara(){
    gl = cv.getContext('webgl2',{alpha:true, premultipliedAlpha:true, antialias:true, preserveDrawingBuffer:true}); if (!gl) return false;
    cv.addEventListener('webglcontextlost', () => { roto = true; }); p2 = prog(VS2,FS2); p3 = prog(VS3,FS3); pp = prog(VSP,FSP);
    vao2 = gl.createVertexArray(); gl.bindVertexArray(vao2); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); atr(p2,'a',2,0,0);
    const d = []; let n = 0; for (const z of [...PZ,...PS,...ANILLOS,...CINTAS]){ z.ini = n; for (const [a,b,c] of z.tris){ const x = b.map((v,i) => v-a[i]), y = c.map((v,i) => v-a[i]); let m = [x[1]*y[2]-x[2]*y[1], x[2]*y[0]-x[0]*y[2], x[0]*y[1]-x[1]*y[0]]; const l = Math.hypot(...m)||1; m = m.map(v => v/l); for (const q of [a,b,c]) d.push(...q,...m); n += 3; } z.n = n-z.ini; }
    vao3 = gl.createVertexArray(); gl.bindVertexArray(vao3); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW); atr(p3,'a',3,24,0); atr(p3,'n',3,24,12);
    vaop = gl.createVertexArray(); gl.bindVertexArray(vaop); bp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,bp); atr(pp,'a',4,32,0); atr(pp,'k',4,32,16);
    return true;
  }
  const mul = (a,b) => { const r = []; for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) r[c*3+i] = a[i]*b[c*3]+a[3+i]*b[c*3+1]+a[6+i]*b[c*3+2]; return r; };
  const giraY = a => [Math.cos(a),0,-Math.sin(a),0,1,0,Math.sin(a),0,Math.cos(a)], giraX = a => [1,0,0,0,Math.cos(a),Math.sin(a),0,-Math.sin(a),Math.cos(a)], giraZ = a => [Math.cos(a),Math.sin(a),0,-Math.sin(a),Math.cos(a),0,0,0,1];

  let BASE = -(H/2-SUELO), ALTO = 74; const R = 50;    /* centro de la pastilla, su radio y cuánto más arriba se forja el trofeo */
  /* el ancho pasa de un mensaje al siguiente sin que la pastilla deje de estar centrada */
  const anchoA = t => M.reduce((w,m,j) => j ? mix(w,m.w,suave(tr(t,m.t-.06,m.t+.40))) : m.w, 0);
  function estado(t){
    if (Z) return estadoZ(t);
    const e = {}, g = t-T.golpe, sub = D ? 1 : suave(tr(t,2.12,2.74)), W2 = 50+(A ? anchoA(t) : anchoT)/2;
    const ab = muelle(tr(t,T.abre,T.abre+1.15),.62,10), ci = suave(tr(t,T.cierra,T.cierra+.5)), a = ab*(1-ci);
    e.r = R*sale(tr(t,T.disco,T.disco+.4))*(1-suave(tr(t,T.punto+.12,T.punto+.5))); e.w = Math.max(e.r, mix(e.r, W2, a)); if (e.r < 1) e.w = e.r;
    e.y = BASE+ALTO*(1-sub); e.x = -(e.w-e.r); e.a = a;
    e.disco = 42*muelle(tr(t,T.disco+.05,T.disco+.75),.5,10)*(1-suave(tr(t,T.punto+.05,T.punto+.42)));
    /* tamaño del trofeo: nace grande y se recoge en su sitio */
    const nace = D ? muelle(tr(g,0,.8),.6,9) : muelle(tr(g,0,.75),.38,12), rec = D ? 1 : suave(tr(t,2.08,2.7)), fin = suave(tr(t,T.punto-.1,T.punto+.38));
    e.s = mix(8.6,2.8,rec)*(1+.05*tr(g,.5,1.1)*(1-rec))*nace*(1-fin)*(1+.10*Math.exp(-(((t-T.cambio-.25)/.22)**2)));
    /* vueltas: una carrera que se frena, un giro al cambiar el texto y otro al irse */
    e.gy = (D ? 3 : 7)*Math.PI*(1-sale(tr(g,0,D ? 1.5 : 1.12)))+Math.sin((t-(D ? 2 : 3.7))*1.15)*.5*tr(t,D ? 1.9 : 3.3,D ? 3 : 4.5)-(D ? 0 : Math.PI*2*suave(tr(t,2.12,3.0)))*(1-tr(t,T.punto-.6,T.punto-.2))+Math.PI*2*suave(tr(t,T.cambio-.15,T.cambio+1.0))+Math.PI*4*entra(tr(t,T.punto-.45,T.punto+.38));
    e.gx = D ? 0 : .5*(1-sale(tr(g,0,1.0)));
    if (L){ const vuelta = Math.PI*(suave(tr(t,T.gira-.32,T.gira+.42))+suave(tr(t,T.vuelve-.05,T.vuelve+.55))); e.s = 2.8*nace*(1-fin); e.gy = 2*Math.PI*(1-sale(tr(g,0,1.15)))-vuelta+Math.sin((t-1.2)*1.3)*.22*tr(t,1.2,2.4)*(1-tr(t,T.vuelve-.5,T.vuelve)); e.gx = 0; }
    if (A){ e.nace = nace; e.gy = 2*Math.PI*(1-sale(tr(g,0,1.0)))-2*Math.PI*suave(tr(t,T.punto-.42,T.punto+.38)); }
    e.sep = D ? 0 : (1-muelle(tr(g,.04,.78),.5,9))*1.0; e.fin = fin;
    return e;
  }
  /* La plateada: todo gira siempre hacia la izquierda, y solo hacia los lados una vez en la pastilla */
  function estadoZ(t){
    const e = {}, g = t-T.golpe, sub = suave(tr(t,5.85,6.53)), W2 = 50+anchoT/2, a = muelle(tr(t,T.abre,T.abre+1.15),.62,10)*(1-suave(tr(t,T.cierra,T.cierra+.5)));
    e.r = R*sale(tr(t,T.disco,T.disco+.4))*(1-suave(tr(t,T.punto+.12,T.punto+.5))); e.w = Math.max(e.r,mix(e.r,W2,a)); if (e.r < 1) e.w = e.r;
    e.y = BASE+ALTO*(1-sub); e.x = -(e.w-e.r); e.a = a; e.fin = suave(tr(t,T.punto-.1,T.punto+.38)); e.rec = sub;
    e.disco = 43*muelle(tr(t,T.disco+.05,T.disco+.75),.5,10)*(1-suave(tr(t,T.punto+.05,T.punto+.42)));
    e.s = mix(10.4*(1+.06*suave(tr(g,1.2,3.55))),2.75,sub)*(1-e.fin)*(1+.10*Math.exp(-(((t-T.cambio-.25)/.22)**2)));
    e.gy = 4*Math.PI*(1-sale(tr(g,0,3.4)))-Math.PI*2*suave(tr(t,5.67,6.8))+Math.sin((t-7.55)*1.15)*.5*tr(t,7.15,8.35)*(1-tr(t,T.punto-.6,T.punto-.2))-Math.PI*2*suave(tr(t,T.cambio-.15,T.cambio+1.0))-Math.PI*4*entra(tr(t,T.punto-.45,T.punto+.38));
    e.gx = .38*(1-suave(tr(g,0,2.75))); return e;
  }
  /* Lo ya ganado, el trofeo azul, el morado y la medalla de los logros: entran en espiral, se aceleran y chocan */
  const QUE = ['azul','morado','medalla'], TONO = {azul:0, morado:1, medalla:2}, ESTELA = {azul:[.12,.58,1], morado:[.62,.36,1], medalla:[.80,.88,1]}, NUCLEO = {azul:[.3,.72,1], morado:[.66,.42,1], medalla:[.9,.95,1]};
  const cuerpos = t => { const n = 3, ent = sale(tr(t,.05,1.25)), cae = entra(tr(t,1.62,T.golpe-.08)), rr = mix(620,185,ent)*(1-cae), an = .9*t+.95*t*t+cae*1.6; return Array.from({length:n},(_,i) => { const A = i/n*Math.PI*2+an+Math.PI; return {x:Math.cos(A)*rr, y:Math.sin(A)*rr*.40, z:-Math.sin(A)*rr*.75, que:QUE[i], giro:t*4.2+cae*6+i, cae}; }); };
  /* Luces de los logros: llegan en tres tandas, una por cada llamada de los metales */
  function luces(t, e, q){ if (A) return;
    const n = L ? 6 : Math.min(total,D ? 9 : 60), pon = (x,y,s,r,v,b,a) => { if (Z){ r = .84; v = .91; } if (a>.004 && s>.3) q.push(x,y,s,1,r,v,b,a); };
    const pos = (i,t) => { const l = LLAMADAS[i%3]+az(i)*.05, ini = (Z ? .1 : .02)+az(i+9)*(D ? .04 : Z ? .4 : .12), k = tr(t,ini,l), A = i/n*Math.PI*2+az(i+3)*.35, Rm = D ? 95+az(i+5)*55 : (Z ? 480 : 300)+az(i+5)*190, cae = entra(tr(t,T.golpe-.13,T.golpe-.005));
      const rr = mix(Rm, D ? 34 : Z ? 74 : 58, 1-(1-k)**2.1)*(1-cae), an = A+2.9*k*k+Math.max(0,t-l)*5.5+cae*1.5; return [Math.cos(an)*rr, e.y+Math.sin(an)*rr*mix(.62,1,k), k, t-l]; };
    if (t < T.golpe+.02) for (let i = 0; i < n; i++) for (let j = 0; j < 48; j++){ const tt = t-j*.004; if (tt < .03) break; const [x,y,k,ll] = pos(i,tt), des = ll>0 ? Math.exp(-ll*9) : 0, fu = 1-j/48;
      pon(x,y,(9+13*k+22*des)*(.5+.5*fu)*(n>30?.8:1), .25,.68,1, tr(t,.02,.22)*(j ? .17*fu*fu : .95+.6*des)); }
    /* chispas del golpe */
    const g = t-T.golpe; if (g>0 && g<(Z ? 3.4 : 1.9)) for (let i = 0; i < (L ? 12 : D ? 26 : Z ? 260 : 110); i++){ const a = az(i)*6.283, v = (130+560*az(i+200)**2)*(D ? .55 : Z ? 1.75 : 1), vi = (1.0+.85*az(i+400))*(Z ? 1.8 : 1), k = g/vi; if (k>1) continue; const cam = x => (1-Math.exp(-3.4*x))/3.4;
      for (let j = 0; j < 5; j++){ const gg = Math.max(0,g-j*.012), d = v*cam(gg)*1.15; pon(Math.cos(a)*d, BASE+(D ? 0 : ALTO)+Math.sin(a)*d-46*gg*gg, (5+13*az(i+600))*(1-k*.6)*(1-j*.13), .35,.75,1, (1-k)**1.5*(j ? .25 : .95)); } }
    /* motas que suben de la pastilla mientras se lee */
    const m = tr(t,D ? 1.9 : Z ? 7.05 : 3.1,D ? 2.7 : Z ? 7.85 : 3.9)*(1-tr(t,T.fuera,T.cierra+.2)); if (m>0 && !L) for (let i = 0; i < (D ? 12 : Z ? 46 : 34); i++){ const c = 2.2+az(i)*2, k = ((t+az(i+70)*c)%c)/c, x = (az(i+130)*2-1)*(e.w+20)+Math.sin(t*1.3+i)*7, ar = i%4 ? 1 : -1; pon(x, e.y+ar*(e.r*.85+k*(70+70*az(i+300))), 4+8*az(i+500), .45,.82,1, m*Math.sin(k*Math.PI)*(.5+.4*Math.sin(t*9+i*3))); }
    /* al irse, las luces vuelven a salir */
    const z = t-T.punto-.42; if (z>0 && z<.7) for (let i = 0; i < n; i++){ const a = i/n*6.283+az(i), d = (60+130*az(i+31))*sale(z/.7); pon(Math.cos(a)*d, e.y+Math.sin(a)*d, 13*(1-z/.7)+3, .35,.75,1, (1-z/.7)**1.6*.9); }
  }
  const M3 = (n,m) => gl.uniformMatrix3fv(u(p3,n),false,m);
  /* La imagen del logro es el reverso de la medalla: se ve cuando el giro la pone de cara */
  const cara = (t,e) => t>T.gira-.32 && t<T.punto+.4 && Math.cos(e.gy)<0;
  function imagen(t,e){ const i = el.querySelector('.ac-i'); const v = L && cara(t,e); i.style.visibility = v ? 'visible' : 'hidden'; if (!v) return; const k = Math.max(0,e.disco/42)*(1-e.fin); i.style.left = (W/2+e.x)+'px'; i.style.top = (H/2-e.y)+'px'; i.style.transform = `translate(-50%,-50%) perspective(900px) rotateY(${(e.gy+Math.PI).toFixed(4)}rad) scale(${k.toFixed(4)})`; i.style.filter = `brightness(${(.55+.45*Math.abs(Math.cos(e.gy))).toFixed(3)})`; }
  function pinta(t){
    if (!gl) return; const e = estado(t), g = t-T.golpe, on = (a,b) => t>=a && t<b;
    gl.viewport(0,0,cv.width,cv.height); gl.enable(gl.BLEND); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); if (t<0 || t>T.fin) { texto(t,e); return; }
    /* pastilla, disco y ondas */
    gl.useProgram(p2); gl.bindVertexArray(vao2); gl.disable(gl.DEPTH_TEST); f(p2,'uR',W,H); f(p2,'uT',t); f(p2,'uTono',tipo); f(p2,'uC',e.x,e.y); f(p2,'uP',0,e.y,e.w,e.r);
    const llam = LLAMADAS.reduce((s,l) => s+(t>l ? Math.exp(-(t-l)*7) : 0),0), carga = tr(t,.05,T.golpe), flash = g>0 ? Math.exp(-g*(Z ? 3 : 5))*(L ? .25 : D ? .45 : 1) : 0, gem = Z && g>GEMA ? Math.exp(-(g-GEMA)*2.4) : 0, pet = Z && g>PET ? Math.exp(-(g-PET)*4)+(g>PET2 ? 1.25*Math.exp(-(g-PET2)*4) : 0) : 0, late = .5+.5*Math.sin(t*2.4);
    f(p2,'uGlow', (A ? .32 : L ? .55 : 1)*(g<0 ? carga*.45+llam*.35 : (.55+1.5*flash+.12*late)*(1-tr(t,T.punto+.1,T.punto+.6))+ .9*Math.exp(-(((t-T.punto-.44)/.09)**2))));
    f(p2,'uAlc',Z ? mix(270,115,tr(t,5.85,6.65)) : 115); f(p2,'uFlash',Z ? flash+.32*gem+.16*pet : 0); f(p2,'uFlare',Z && g>0 ? 1.2*Math.exp(-g*2)+.75*gem+.3*pet+.55*Math.exp(-(((t-T.punto-.44)/.12)**2)) : 0);
    f(p2,'uLlama', g<0 ? 0 : Z ? 1.55*Math.exp(-g*1.6)+.3*pet+(.36*tr(g,1.0,1.7)+.45*gem)*(1-tr(t,5.85,6.65))+.27*tr(g,0,.3)*(1-tr(t,T.cierra,T.punto)) : L ? 0 : D ? .3*Math.exp(-g*2) : 1.5*Math.exp(-g*1.5)+.25*tr(g,0,.3)*(1-tr(t,T.cierra,T.punto))+.5*tr(g,.5,1.)*(1-tr(t,2.1,2.7)));
    f(p2,'uBorde', tr(t,T.disco+.1,T.disco+.6)*(1-tr(t,T.punto,T.punto+.3)));
    const ba = on(T.texto,T.cambio-.2) ? mix(-e.w-120,e.w+160,suave(tr(t,T.texto,T.texto+1.1))) : mix(-e.w-120,e.w+160,suave(tr(t,T.cambio-.1,T.cambio+.95))); f(p2,'uBarre', t<T.texto ? -9999 : ba);
    f(p2,'uDiscoA', e.disco>1 ? 1 : 0); f(p2,'uOrbe', Math.max(e.disco,0), .85*Math.exp(-Math.max(0,t-T.disco-.05)*5)+.9*tr(t,T.punto,T.punto+.35));
    const ola = (n,t0,v,g,a,d) => { const k = (t-t0)/d; f(p2,n, k>0&&k<1 ? v*sale(k) : 0, g*(1+k), k>0&&k<1 ? a*(1-k)**1.7 : 0); };
    const cual = LLAMADAS.filter(l => t>=l).pop(); if (Z){ if (t<T.golpe) ola('uO1',cual||0,120,7,cual ? .45 : 0,.5); else if (t<T.punto) ola('uO1',T.golpe,760,20,1.3,1.5); else ola('uO1',T.punto+.42,230,10,.9,.6); } else if (D){ if (t<T.punto) ola('uO1',T.golpe,125,8,L ? .4 : .6,.8); else ola('uO1',T.punto+.42,90,7,.45,.5); } else if (g<0 && cual) ola('uO1',cual,95,7,.55,.4); else if (t<T.punto) ola('uO1',T.golpe,350,15,1.2,1.15); else ola('uO1',T.punto+.42,170,9,.9,.55);
    if (Z){ if (t<T.disco) ola('uO2',T.golpe+PET,430,13,.8,1.1); else ola('uO2',T.disco+.42,190,11,.8,.85); } else if (D) f(p2,'uO2',0,9,0); else if (t<T.disco) ola('uO2',T.golpe+.09,250,7,.8,.9); else ola('uO2',T.disco+.42,190,11,.8,.85); if (Z){ if (g<GEMA) ola('uO3',T.golpe+PET2,520,14,.9,.7); else if (t<T.cambio-.3) ola('uO3',T.golpe+GEMA,620,15,1.0,1.4); else ola('uO3',T.cambio+.12,150,9,.55,.8); } else if (t<T.cambio-.3) ola('uO3',0,46,5,D ? .5 : .8,.45); else ola('uO3',T.cambio+.12,D ? 95 : 150,9,D ? .3 : .55,.8);
    f(p2,'uLleno',lleno); f(p2,'uOro',O); if (A) for (const n of ['uO1','uO2','uO3']) f(p2,n,0,9,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if (Z) plateado(t,e,g); else
    /* trofeo */
    if (!A && g>0 && e.s>.02){ gl.useProgram(p3); gl.bindVertexArray(vao3); gl.enable(gl.DEPTH_TEST); f(p3,'uR',W,H); f(p3,'uC',e.x,e.y); f(p3,'uS',e.s); f(p3,'uT',t); f(p3,'uTono',tipo); f(p3,'uOro',O); f(p3,'uMat',0); f(p3,'uZ',0); f(p3,'uA',1); f(p3,'uCal',cl(1.15*Math.exp(-g*3.6)+.8*entra(e.fin)));
      gl.uniformMatrix3fv(u(p3,'uG'),false,mul(giraX(e.gx),giraY(e.gy)));
      if (L){ if (!cara(t,e)){ M3('uL',[1,0,0,0,1,0,0,0,1]); f(p3,'uPc',0,0,0); f(p3,'uOf',0,0,0); for (const z of [...PZ.slice(0,8),...CINTAS]) gl.drawArrays(gl.TRIANGLES,z.ini,z.n); } } else PZ.forEach((z,i) => { const s = e.sep*(.8+.5*az(i+900)); gl.uniformMatrix3fv(u(p3,'uL'),false,mul(giraZ(s*z.eje[2]*7),mul(giraX(s*z.eje[0]*9),giraY(s*z.eje[1]*9)))); f(p3,'uPc',...z.c); f(p3,'uOf',z.dir[0]*s*11,z.dir[1]*s*11,z.eje[2]*s*12); gl.drawArrays(gl.TRIANGLES,z.ini,z.n); }); gl.disable(gl.DEPTH_TEST); }
    /* luces */
    const q = []; luces(t,e,q); if (Z) brillos(t,e,g,q);
    if (g<.05){ const k = tr(t,0,.3), a = (.9*sale(k)+.4*llam)*(1-tr(g,0,.05))*(Z ? tr(t,.7,1.7) : 1); q.push(0,e.y,26+30*carga+26*llam,1,Z ? .85 : .35,Z ? .92 : .75,1,a); }
    if (!Z && !A && e.s>.3 && g>.1 && !(L && cara(t,e))){ const c = Math.cos(e.gx)*(CY-CE)*e.s; q.push(e.x,e.y+c,e.s*11*(1+.25*late),1,.3,.72,1,.85*(1-e.fin)); }
    const zz = Math.exp(-(((t-T.punto-.44)/.07)**2)); if (zz>.02) q.push(0,e.y,(A ? 70 : 120)*zz,1,Z ? .9 : .5,Z ? .95 : .85,1,zz);
    if (!Z && !A && flash>.05) q.push(0,e.y,150+500*flash,1,.4,.75,1,flash*.9);
    if (q.length){ gl.useProgram(pp); gl.bindVertexArray(vaop); f(pp,'uR',W,H); f(pp,'uTono',Z ? 0 : tipo); f(pp,'uOro',O); f(pp,'uD',cv.width/W); gl.bindBuffer(gl.ARRAY_BUFFER,bp); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(q),gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS,0,q.length/8); }
    texto(t,e);
  }
  function plateado(t,e,g){
    gl.useProgram(p3); gl.bindVertexArray(vao3); gl.enable(gl.DEPTH_TEST); f(p3,'uR',W,H); f(p3,'uT',t); f(p3,'uA',1); const I = [1,0,0,0,1,0,0,0,1], por = (m,k) => m.map(v => v*k), M = (n,m) => gl.uniformMatrix3fv(u(p3,n),false,m);
    if (g<0){ M('uL',I); f(p3,'uPc',0,0,0); f(p3,'uOf',0,0,0); f(p3,'uMat',0); for (const c of cuerpos(t)){ f(p3,'uTono',TONO[c.que]); { const p = 1/(1-c.z/900); f(p3,'uC',c.x*p,e.y+c.y*p); } f(p3,'uZ',c.z); f(p3,'uS',4.9*tr(t,.05,.5)*(1-.55*c.cae)); f(p3,'uCal',c.cae*.95); M('uG',giraY(-c.giro)); for (const z of c.que==='medalla' ? [...PZ.slice(0,8),...CINTAS] : PZ) gl.drawArrays(gl.TRIANGLES,z.ini,z.n); } gl.disable(gl.DEPTH_TEST); return; }
    if (e.s<.02){ gl.disable(gl.DEPTH_TEST); return; } const G = mul(giraX(e.gx),giraY(e.gy)); M('uG',G); f(p3,'uC',e.x,e.y); f(p3,'uS',e.s); f(p3,'uZ',0); f(p3,'uTono',0);
    /* los fragmentos salen despedidos, flotan y encajan pieza a pieza, a compás de los tres golpes graves; la gema, con el acorde final */
    PS.forEach((z,i) => { const k = muelle(tr(g,z.lock,z.lock+.62),.6,9), lejos = sale(tr(g,0,.55))*(1-k), v = (g*2.6+1)*(1-Math.min(1,k)), d = 9+7*az(i+15), en = z.mat===2 ? cl(k,0,1.2) : mix(.55+.45*cl(k),1,tr(g,z.lock,z.lock+.3))*Math.min(1,g*9);
      const enc = Math.exp(-(((g-z.lock-.30)/.13)**2)); f(p3,'uMat',z.mat); f(p3,'uCal',cl(1.1*Math.exp(-g*3.2)+.6*enc+(z.mat===2 ? .7*Math.exp(-Math.max(0,g-GEMA)*3) : 0)+.10*e.rec+.8*entra(e.fin)));
      const ax = z.dir[0]||z.eje[0], ay = z.dir[1]||z.eje[1]; M('uL',por(mul(giraZ(v*z.eje[2]*3),mul(giraX(v*z.eje[0]*4),giraY(v*z.eje[1]*4))),Math.max(en,.0001))); f(p3,'uPc',...z.c); f(p3,'uOf',ax*lejos*d,ay*lejos*d,z.eje[2]*lejos*16); gl.drawArrays(gl.TRIANGLES,z.ini,z.n); });
    /* anillos: nacen con la gema y se recogen en ella antes de entrar en la pastilla */
    const an = muelle(tr(g,GEMA,GEMA+.9),.6,9)*(1-entra(tr(t,5.65,6.15))); if (an>.01){ f(p3,'uPc',0,0,0); f(p3,'uMat',1); f(p3,'uCal',.25+.6*Math.exp(-Math.max(0,g-GEMA)*3)); ANILLOS.forEach((z,i) => { const ab = 1-suave(tr(g,GEMA+.1,GEMA+1.25)); const m = mul(giraX((i ? 1.15 : -1.3)*ab+e.gx*(1-ab)),mul(giraZ(i ? .6*ab : -.4*ab),giraY((i ? 4.2 : -5.4)*ab)));   /* se abren hasta enmarcar la flor */ M('uG',m); f(p3,'uC',e.x,e.y+EY*e.s*Math.cos(e.gx)); f(p3,'uOf',0,0,0); M('uL',por(I,Math.max(.0001,an))); gl.drawArrays(gl.TRIANGLES,z.ini,z.n); }); }
    gl.disable(gl.DEPTH_TEST);
  }
  /* Estelas de los trofeos que se funden, brillo de la gema y destellos en las puntas */
  function brillos(t,e,g,q){
    if (g<.02) for (let j = 0; j < 90; j++){ const tt = t-j*.0065; if (tt<.05) break; cuerpos(tt).forEach(c => { const k = 1-j/90, p = 1/(1-c.z/900); q.push(c.x*p,e.y+c.y*p,(12+26*k)*p,1,...ESTELA[c.que],(j ? .15 : .5)*k*k*(1-.3*c.cae)); if (!j){ const s = 4.9*tr(t,.05,.5)*(1-.55*c.cae)*p; q.push(c.x*p,e.y+c.y*p+(CY-CE)*s,s*11,1,...NUCLEO[c.que],.8); } }); }
    if (g>GEMA-.05 && e.s>.3){ const y = e.y+EY*e.s*Math.cos(e.gx), la = .8+.2*Math.sin(t*2.6), h = Math.exp(-Math.max(0,g-GEMA)*2); q.push(e.x,y,e.s*(7+14*h),1,.85,.93,1,(.38*la+.5*h)*(1-e.fin)); q.push(e.x,y,e.s*(8+40*h),1,.95,.98,1,2+.9*Math.min(1,h*1.4)); }
    if (g>PET+.35 && e.s>.3) for (let i = 0; i < 16; i++){ const c = 1.5+az(i+3)*1.4, k = ((t+az(i+21)*c)%c)/c, b = Math.max(0,1-Math.abs(k-.12)/.12); if (b<=0) continue; const A = i*Math.PI/8, R1 = i%2 ? 6.1 : 8.4, X = Math.cos(A)*R1*e.s, cy = Math.cos(e.gy); if (Math.abs(cy)<.3) continue; q.push(e.x+X*cy,e.y+(EY+Math.sin(A)*R1)*e.s,mix(e.s*9,26,e.rec)*b,1,.9,.96,1,2+.85*b*(1-e.fin)); }
  }
  /* Lo que va en el disco: icono, foto o imagen. Gira como una moneda con la misma cara por los dos lados */
  function disco(t,e){ const d = el.querySelector('.ac-d'), k = A ? Math.max(0,e.disco/42)*Math.min(1.1,e.nace)*(1-e.fin) : 0; d.style.visibility = k>.01 ? 'visible' : 'hidden'; if (k<=.01) return;
    d.style.left = (W/2+e.x)+'px'; d.style.top = (H/2-e.y)+'px'; const c = Math.cos(e.gy), a = c<0 ? e.gy+Math.PI : e.gy; d.firstChild.style.transform = `perspective(900px) rotateY(${a.toFixed(4)}rad)`; d.style.transform = `translate(-50%,-50%) scale(${k.toFixed(4)})`; d.firstChild.style.filter = `brightness(${(.55+.45*Math.abs(c)).toFixed(3)})`;
    const m = d.querySelector('.ac-g'); if (m) m.style.transform = `scale(${Math.max(0,muelle(tr(t,T.texto+.15,T.texto+.8),.5,10)*(1-tr(t,T.cierra,T.cierra+.25))).toFixed(3)})`;
    const r = d.querySelector('.ac-r'); if (r) r.style.setProperty('--p',(r.dataset.p*sale(tr(t,T.texto,T.texto+.9))).toFixed(2)+'%'); const g = d.querySelector('.gira'); if (g) g.style.transform = `rotate(${(t*230%360).toFixed(1)}deg)`; }
  /* Mensajes de un aviso: el nuevo entra por abajo y empuja al anterior. Si el título es el mismo, no se mueve */
  function mensajes(t,fuera){ M.forEach((m,j) => { const n = M[j+1]; m.ls.forEach((l,i) => {
      const fijoA = i===0 && j && M[j-1].titulo===m.titulo, fijoB = i===0 && n && n.titulo===m.titulo, lado = l.classList.contains('ac-s');
      const a = fijoA ? +(t>=m.t) : sale(tr(t,m.t+i*.08,m.t+i*.08+.6)), s = n ? fijoB ? +(t>=n.t) : entra(tr(t,n.t-.2,n.t+.06)) : fuera;
      l.style.opacity = a*(1-s); l.style.filter = a>.99 && s<.01 ? 'none' : `blur(${((1-a)*6+s*5).toFixed(2)}px)`;
      l.style.transform = lado ? `scale(${(.7+.3*a).toFixed(3)})` : j ? `translate(${n ? 0 : (-14*fuera).toFixed(2)}px,${((1-a)*30-(n && !fijoB ? 28*s : 0)).toFixed(2)}px)` : `translate(${((1-a)*-40-(n ? 0 : 14*fuera)).toFixed(2)}px,${(n && !fijoB ? -28*s : 0).toFixed(2)}px)`; }); }); }
  /* Añade un mensaje al aviso a partir del momento t y calcula cuándo se va. ms: cuánto se queda; sin él, hasta que se llame a irse() */
  function sigue(o,t){ const m = document.createElement('div'); m.className = 'ac-m'; const x = (e,c,p) => { const n = document.createElement(e); n.className = c; p.append(n); return n; }, caja = x('div','ac-x',m), b = x('b','',caja); b.textContent = o.titulo; const ls = [b];
    if (o.texto){ const s = x('span','',caja); s.textContent = o.texto; ls.push(s); } else m.classList.add('uno');
    if (o.pila || o.pie){ const s = x('div','ac-s',m); if (o.pila) s.innerHTML = o.pila; else { s.classList.add('pie'); s.dataset.pie = o.pie; } ls.push(s); }
    ls.forEach(l => l.style.opacity = 0); el.querySelector('.ac-a').append(m); pies(); const sp = caja.querySelector('span'); if (sp){ const r = document.createRange(); r.selectNodeContents(sp); const q = [...r.getClientRects()], z = sp.getBoundingClientRect().width/sp.offsetWidth||1; if (q.length>1) sp.style.width = Math.ceil(Math.max(...q.map(k => k.width))/z)+2+'px'; }
    M.push({t, ls, titulo:o.titulo, w:m.offsetWidth+66}); irse(t+(o.ms ? o.ms/1000 : 1e5)); }
  /* Se va en el momento t */
  function irse(t){ T.fuera = t; T.cierra = t+.12; T.punto = t+.55; T.fin = t+1.3; }
  const pies = () => el.querySelectorAll('.ac-s.pie').forEach(s => { s.innerHTML = `<span>${uso==='mando' ? tx('Mantén {0}', CASA) : tx('Pulsa {0}', ATJ)}</span><i></i>`; s.lastChild.textContent = s.dataset.pie; });
  /* El texto sale de detrás del trofeo a medida que la pastilla se abre; el segundo empuja al primero */
  function texto(t,e){ imagen(t,e); disco(t,e);
    el.querySelector('.ac-a').style.display = A ? '' : 'none';
    const c = el.querySelector('.ac-c'); c.style.visibility = e.w-e.r>2 && t>=T.abre && t<T.punto ? 'visible' : 'hidden'; c.style.left = (W/2-e.w+2*e.r-4)+'px'; c.style.width = Math.max(0,2*(e.w-e.r)-14)+'px'; c.style.top = (H/2-e.y-e.r)+'px'; c.style.height = 2*e.r+'px';
    const fuera = entra(tr(t,T.fuera,T.fuera+.28)); if (A){ mensajes(t,fuera); return; }
    txs.forEach((ls,j) => ls.forEach((l,i) => { const en = j ? T.cambio+.12+i*.09 : T.texto+i*(L ? .08 : .12), a = sale(tr(t,en,en+.75)), s = j || L ? fuera : entra(tr(t,T.cambio-.12+i*.05,T.cambio+.2+i*.05));
      l.style.opacity = a*(1-s); l.style.filter = a>.99 && s<.01 ? 'none' : `blur(${((1-a)*7+s*6).toFixed(2)}px)`; l.style.transform = j ? `translate(${(-14*s).toFixed(2)}px,${((1-a)*38).toFixed(2)}px)` : `translate(${((1-a)*-46).toFixed(2)}px,${(-34*s).toFixed(2)}px)`; }));
  }
  function ajusta(){ const [vw,vh] = vista || [innerWidth,innerHeight], e = Math.min(1,vw/720,vh/440)*(A ? .72 : L ? .8 : 1); dpr = Math.min(Z ? 1.5 : 2,(devicePixelRatio||1)*tope); el.style.width = W+'px'; el.style.height = H+'px'; cv.width = Math.round(W*dpr*e); cv.height = Math.round(H*dpr*e); el.style.transform = `translateX(-50%) scale(${e})`; }
  /* Lo que hay que pulsar depende de lo que se esté usando, y cambia sobre la marcha */
  const CASA = '<kbd><i class="casa"></i></kbd>', ATJ = '<kbd class="te an">Shift</kbd> + <kbd class="te an">Tab</kbd>';
  let uso = 'mando'; function usa(m){ const otro = uso!==m; uso = m; if (!el) return; if (A){ if (otro) pies(); return; } const s = el.querySelector('.ac-t:last-child span'); if (s.dataset.uso===m) return; s.dataset.uso = m; s.innerHTML = m==='mando' ? tx('Mantén {0} para ver sus logros', CASA) : tx('Pulsa {0} para ver sus logros', ATJ); }
  /* Un aviso, con los campos que ya usa el launcher: titulo, texto, icono (SVG), imagen, marca (SVG pequeño sobre la foto), pila (SVG), barra (0 a 100), pie (lo que se consigue manteniendo el botón), ms, luego */
  function montaAviso(o,b){ b.style.display = 'none'; const d = el.querySelector('.ac-d>div'); d.replaceChildren(); d.className = o.imagen ? 'foto' : ''; const ico = () => { d.className = ''; const i = document.createElement('i'); i.className = 'ac-o'; i.innerHTML = o.icono || ''; d.prepend(i); };
    if (o.imagen){ const i = new Image(); i.alt = ''; i.onerror = () => { i.remove(); ico(); }; i.src = o.imagen; d.append(i); } else ico();
    if (o.barra>=0){ const r = document.createElement('i'); r.className = 'ac-r'; r.dataset.p = Math.min(100,o.barra); d.append(r); }
    const g = d.parentNode.querySelector('.ac-g'); if (g) g.remove(); if (o.marca){ const q = document.createElement('i'); q.className = 'ac-g'; q.innerHTML = o.marca; d.after(q); }
    sigue(o,T.texto); if (o.luego) sigue(o.luego,T.texto+1.5); return {sonido:AVISO.sonido, salida:null, get fin(){ return T.fin; }}; }
  /* o: {tipo:'juego'|'dlc'|'total'|'logro'|'raro', nombre, logros (o imagen, en un logro)}. Devuelve cuándo empieza cada sonido y cuándo acaba */
  function monta(donde, o){
    tipo = {juego:0, dlc:1, total:2, logro:3, raro:3, aviso:4}[o.tipo]; O = o.tipo==='raro' ? 1 : 0; A = tipo===4 ? 1 : 0; if (A) tipo = 3; L = tipo===3 ? 1 : 0; M = []; lleno = 0; D = tipo===1 || L ? 1 : 0; Z = tipo===2 ? 1 : 0; const V = A ? AVISO : [JUEGO,DLC,TOTAL,LOGRO][tipo]; [W,H] = A ? [1200,420] : Z ? [1700,940] : L ? [1100,420] : [1100,720]; BASE = -(H/2-SUELO); ALTO = Z ? 190 : 74; T = {...V.T}; LLAMADAS = V.llamadas;
    total = o.logros; vista = o.vista || null; if (roto){ el.remove(); removeEventListener('resize',ajusta); el = gl = null; U.clear(); roto = false; } if (!el){ el = document.createElement('div'); el.className = 'ac'; el.setAttribute('role','status'); el.innerHTML = '<canvas></canvas><img class="ac-i" alt=""><div class="ac-d"><div></div></div><div class="ac-c"><div class="ac-a"></div><div class="ac-t"><span></span><b></b></div><div class="ac-t"><b></b><span></span></div></div>'; donde.append(el); cv = el.querySelector('canvas'); prepara(); addEventListener('resize',ajusta); } if (!gl) return null; if (el.parentNode!==donde) donde.append(el);
    el.classList.toggle('ac-dlc',tipo===1); el.classList.toggle('ac-logro',!!L && !A); el.classList.toggle('ac-raro',!!O); el.classList.toggle('ac-aviso',!!A); el.classList.toggle('ac-total',!!Z); ajusta(); const [a,b] = el.querySelectorAll('.ac-t'); el.querySelector('.ac-a').replaceChildren(); a.style.display = A ? 'none' : ''; if (A) return montaAviso(o,b); a.children[0].textContent = o.titulo ? o.titulo : L ? O ? tx('Logro raro desbloqueado') : tx('Logro común desbloqueado') : Z ? tx('Has completado el 100 % del juego') : D ? tx('Has desbloqueado todos los logros del DLC') : tx('Has desbloqueado todos los logros del juego base'); a.children[1].textContent = o.nombre; b.children[0].textContent = `${Z ? tx('Trofeo mítico') : D ? tx('Trofeo épico') : tx('Trofeo legendario')} · ${tx('{0} de {1} logros', o.logros, o.logros)}`; usa(uso); if (L) el.querySelector('.ac-i').src = o.imagen; b.style.display = L ? 'none' : '';
    txs = (L ? [a] : [a,b]).map(x => [...x.children]); { const u0 = uso; anchoT = 0; for (const q of L ? [uso] : ['mando','teclado']){ usa(q); anchoT = Math.max(anchoT,...txs.flat().map(x => x.offsetWidth)); } if (!L) usa(u0); anchoT = Math.min(520,anchoT)+72; } return {sonido:V.sonido, salida:T.punto-.06, fin:T.fin, abre:T.abre, cambio:T.cambio, fuera:T.fuera, el};
  }
  /* calidad: resolución del dibujo, de 0 a 1. suelta: entre un aviso y otro no se guarda memoria de vídeo */
  return {monta, pinta, estado, usa, sigue, irse, llena:k => lleno = k, calidad(k){ if (k!==tope){ tope = k; if (el) ajusta(); } }, suelta(){ if (cv) cv.width = cv.height = 1; }};
})();
