/* ===== Prototipo: la misma interfaz de la app, sin Steam detrás =====
   Este archivo ocupa el lugar de src/preload.js y src/main: ofrece las mismas funciones (window.launcher) con datos de ejemplo.
   La interfaz se copia tal cual de src/ui (herramientas/prototipo.js), así que aquí solo se toca algo cuando cambia ese puente. */
(() => {
const mixc = (a, b, t) => '#' + [1,3,5].map(i => Math.round(parseInt(a.substr(i,2),16)*(1-t) + parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
const ARTC = new Map();
function art(g, w, h, v = 0){
  const key = [g.id,w,h,v].join('|'); if (ARTC.has(key)) return ARTC.get(key);
  let sd = (g.seed*7919 + v*104729) >>> 0; const R = () => { sd = (sd + 0x6D2B79F5) >>> 0; let t = sd; t = Math.imul(t ^ t>>>15, t|1); t ^= t + Math.imul(t ^ t>>>7, t|61); return ((t ^ t>>>14)>>>0)/4294967296; }, r = (a,b) => a + R()*(b-a);
  const [top, hor, lit, dark] = g.pal, u = Math.min(w,h), n = x => x.toFixed(1); let o = '';
  const sx = w*r(.56,.8), sy = h*r(.22,.42), sr = u*r(.09,.15);
  const stars = (c, y) => { for (let i=0;i<c;i++) o += `<circle cx="${n(r(0,w))}" cy="${n(r(0,h*y))}" r="${n(r(.4,1.7)*u/430)}" fill="#fff" opacity="${n(r(.2,.95))}"/>`; };
  const sun = (c = lit) => { o += `<circle cx="${n(sx)}" cy="${n(sy)}" r="${n(sr*4.5)}" fill="url(#s)"/><circle cx="${n(sx)}" cy="${n(sy)}" r="${n(sr)}" fill="${c}"/>`; };
  const line = (y, amp, rough) => { const p = [r(0,9),r(0,9),r(0,9),r(0,9)], a = []; for (let i=0;i<=64;i++){ const x = i/64*w/u, z = Math.sin(x*1.7+p[0])*.55 + Math.sin(x*3.9+p[1])*.28 + rough*((Math.abs(Math.sin(x*6.3+p[2]))-.5)*.7 + (Math.abs(Math.sin(x*14.1+p[3]))-.5)*.34 + r(-.07,.07)); a.push([i/64*w, y - z*amp]); } return a; };
  const fill = (a, c, op = 1) => { o += `<path d="M0 ${h}L${a.map(q => n(q[0])+' '+n(q[1])).join('L')}L${w} ${h}Z" fill="${c}" opacity="${op}"/>`; };
  const yAt = (a, x) => a[Math.max(0, Math.min(64, Math.round(x/w*64)))][1];
  const tone = t => mixc(hor, dark, t);
  const trees = (a, c, s) => { let d = ''; for (let x=-s; x<w+s; x += s*r(.35,.8)){ const y = yAt(a,x)+s*.2, k = s*r(.7,1.5); d += `M${n(x-k*.3)} ${n(y)}L${n(x)} ${n(y-k*1.7)}L${n(x+k*.3)} ${n(y)}Z`; } o += `<path d="${d}" fill="${c}"/>`; };
  const T = g.sc;
  if (T==='mount' || T==='snow'){ if (T==='snow') stars(60,.5); sun(); [.3,.52,.76,1].forEach((t,i) => fill(line(h*(.52+i*.13), u*(.26-i*.035), 1), tone(t))); if (T==='snow') for (let i=0;i<130;i++) o += `<circle cx="${n(r(0,w))}" cy="${n(r(0,h))}" r="${n(r(.8,3)*u/430)}" fill="#fff" opacity="${n(r(.2,.8))}"/>`; }
  else if (T==='desert'){ sun(); [.22,.45,.7,.95].forEach((t,i) => fill(line(h*(.6+i*.115), u*(.12-i*.012), 0), tone(t))); const bx = w*r(.18,.4); o += `<path d="M${n(bx)} ${n(h*.68)}l${n(u*.05)} ${n(-u*.34)}l${n(u*.05)} ${n(u*.34)}z" fill="${tone(.62)}"/>`; }
  else if (T==='forest' || T==='night'){ if (T==='night') stars(110,.6); sun(T==='night' ? '#eef3ff' : lit); [.3,.55,.8,1].forEach((t,i) => { const l = line(h*(.58+i*.125), u*.08, .2); fill(l, tone(t)); trees(l, tone(t), u*(.07+i*.045)); });
    if (T==='night'){ const x = w*r(.24,.4), y = h*.2; o += `<path d="M${n(x)} ${n(y)}L${n(x-u*.05)} ${n(h*.8)}M${n(x)} ${n(y)}L${n(x+u*.05)} ${n(h*.8)}M${n(x-u*.02)} ${n(h*.42)}h${n(u*.04)}M${n(x-u*.032)} ${n(h*.58)}h${n(u*.064)}" stroke="#05070c" stroke-width="${n(u*.009)}"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(u*.1)}" fill="#ff3b30" opacity=".25"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(u*.016)}" fill="#ff5a4d"/>`; } }
  else if (T==='city'){ sun(); [.3,.6,1].forEach((t,i) => { let x = -10; while (x < w){ const bw = u*r(.07,.17), bh = h*(r(.26,.6)-i*.06), y = h-bh; o += `<rect x="${n(x)}" y="${n(y)}" width="${n(bw)}" height="${n(bh)}" fill="${tone(t)}"/>`; if (i){ const c = i===2 ? [lit,'#ff4fa3','#5ce1ff'] : [lit]; for (let a=x+bw*.16; a<x+bw*.84; a+=u*.026) for (let b=y+u*.03; b<h; b+=u*.036) if (R()<.24) o += `<rect x="${n(a)}" y="${n(b)}" width="${n(u*.012)}" height="${n(u*.018)}" fill="${c[Math.floor(R()*c.length)]}" opacity="${n(r(.4,1))}"/>`; } x += bw + r(0,u*.02); } }); }
  else if (T==='space'){ stars(230,1); const px = w*r(.6,.76), py = h*r(.48,.62), pr = u*r(.26,.34); o += `<circle cx="${n(px)}" cy="${n(py)}" r="${n(pr*1.5)}" fill="url(#s)"/><circle cx="${n(px)}" cy="${n(py)}" r="${n(pr)}" fill="url(#p)"/><g transform="rotate(-18 ${n(px)} ${n(py)})" fill="none" stroke="${lit}"><path d="M${n(px-pr*1.75)} ${n(py)}a${n(pr*1.75)} ${n(pr*.36)} 0 0 0 ${n(pr*3.5)} 0" stroke-width="${n(u*.022)}" opacity=".75"/><path d="M${n(px-pr*1.98)} ${n(py)}a${n(pr*1.98)} ${n(pr*.45)} 0 0 0 ${n(pr*3.96)} 0" stroke-width="${n(u*.008)}" opacity=".5"/></g><circle cx="${n(w*r(.16,.34))}" cy="${n(h*r(.2,.36))}" r="${n(u*.035)}" fill="${lit}"/>`; }
  else if (T==='sea' || T==='ship'){ sun(); const y = h*.62; fill(line(y, u*.07, .7), tone(.45)); o += `<rect y="${n(y)}" width="${w}" height="${n(h-y)}" fill="${tone(.72)}"/>`; for (let i=0;i<46;i++){ const q = R(), yy = y + q*(h-y), ww = u*(.03+q*.2)*r(.4,1); o += `<rect x="${n(sx - ww/2 + r(-1,1)*u*(.05+q*.17))}" y="${n(yy)}" width="${n(ww)}" height="${n(u*.006)}" rx="2" fill="${lit}" opacity="${n(r(.25,.8))}"/>`; }
    const x = w*r(.22,.36); if (T==='sea') o += `<path d="M${n(x-u*.34)} ${h}Q${n(x-u*.16)} ${n(y-u*.05)} ${n(x)} ${n(y)}T${n(x+u*.4)} ${h}Z" fill="${dark}"/><path d="M${n(x-u*.036)} ${n(y+u*.03)}L${n(x-u*.022)} ${n(y-u*.32)}h${n(u*.044)}L${n(x+u*.036)} ${n(y+u*.03)}Z" fill="${dark}"/><path d="M${n(x)} ${n(y-u*.35)}L${w} ${n(y-u*.52)}V${n(y-u*.2)}Z" fill="${lit}" opacity=".24"/><circle cx="${n(x)}" cy="${n(y-u*.35)}" r="${n(u*.026)}" fill="${lit}"/>`;
    else o += `<path d="M${n(x-u*.24)} ${n(y+u*.02)}h${n(u*.5)}l${n(-u*.07)} ${n(u*.12)}h${n(-u*.34)}z" fill="${dark}"/><path d="M${n(x-u*.08)} ${n(y)}V${n(y-u*.4)}M${n(x+u*.1)} ${n(y)}V${n(y-u*.33)}" stroke="${dark}" stroke-width="${n(u*.012)}"/><path d="M${n(x-u*.2)} ${n(y-u*.05)}q${n(u*.05)} ${n(-u*.15)} 0 ${n(-u*.28)}h${n(u*.22)}q${n(u*.06)} ${n(u*.14)} 0 ${n(u*.28)}zM${n(x+u*.05)} ${n(y-u*.04)}q${n(u*.04)} ${n(-u*.12)} 0 ${n(-u*.23)}h${n(u*.15)}q${n(u*.05)} ${n(u*.11)} 0 ${n(u*.23)}z" fill="${tone(.86)}"/>`; }
  else if (T==='farm'){ sun(); [.18,.4,.62,.86].forEach((t,i) => { const l = line(h*(.6+i*.115), u*.09, 0); fill(l, tone(t)); if (i===2){ const x = w*r(.26,.4), y = yAt(l,x)+u*.02; o += `<path d="M${n(x)} ${n(y)}v${n(-u*.11)}l${n(u*.09)} ${n(-u*.08)}l${n(u*.09)} ${n(u*.08)}v${n(u*.11)}z" fill="${dark}"/><rect x="${n(x+u*.07)}" y="${n(y-u*.085)}" width="${n(u*.035)}" height="${n(u*.04)}" fill="${lit}"/><circle cx="${n(x+u*.3)}" cy="${n(y-u*.15)}" r="${n(u*.08)}" fill="${dark}"/><rect x="${n(x+u*.29)}" y="${n(y-u*.1)}" width="${n(u*.018)}" height="${n(u*.12)}" fill="${dark}"/>`; } }); }
  else if (T==='road'){ sun(); fill(line(h*.6, u*.2, 1), tone(.4)); fill(line(h*.67, u*.09, .4), tone(.7)); const y = h*.7, vx = w*.46; o += `<rect y="${n(y)}" width="${w}" height="${n(h-y)}" fill="${tone(.9)}"/><path d="M${n(vx-u*.02)} ${n(y)}h${n(u*.04)}L${n(vx+u*.75)} ${h}H${n(vx-u*.65)}Z" fill="${dark}"/>`; for (let i=0;i<5;i++){ const a = Math.pow(i/5,1.8), b = Math.pow((i+.5)/5,1.8), ya = y+(h-y)*a, yb = y+(h-y)*b; o += `<path d="M${n(vx+u*.05*a-u*.005)} ${n(ya)}h${n(u*(.006+.03*a))}L${n(vx+u*.05*b+u*.022*b)} ${n(yb)}h${n(-u*(.006+.04*b))}Z" fill="${lit}"/>`; } }
  else if (T==='map'){ const cs = Array.from({length:3}, () => [w*r(.1,.95), h*r(.1,.95)]); cs.forEach(([cx,cy]) => { for (let k=1;k<13;k++){ const p = r(0,.5)+1.7*cx, a = []; for (let i=0;i<=60;i++){ const t = i/60*6.2832, q = u*.075*k*(1+.16*Math.sin(t*3+p)+.09*Math.sin(t*5+p*2)); a.push(n(cx+Math.cos(t)*q*1.3)+' '+n(cy+Math.sin(t)*q)); } o += `<path d="M${a.join('L')}Z" fill="none" stroke="${lit}" stroke-width="${n(u*(k%4 ? .0028 : .007))}" opacity="${k%4 ? .42 : .75}"/>`; } }); let d = `M${n(w*.1)} ${n(h*.82)}`; for (let i=1;i<8;i++) d += `L${n(w*(.1+i*.11))} ${n(h*(.82-i*.075+r(-.07,.07)))}`; o += `<path d="${d}" fill="none" stroke="#ff6b4a" stroke-width="${n(u*.012)}" stroke-dasharray="${n(u*.035)} ${n(u*.025)}" stroke-linecap="round"/><circle cx="${n(w*.87)}" cy="${n(h*.3)}" r="${n(u*.03)}" fill="#ff6b4a"/>`; }
  else { const cx = w*.62, cy = h*.5; for (let k=11;k>0;k--){ const q = u*.085*k*(1+k*.06), a = []; for (let i=0;i<6;i++){ const t = i*1.0472+k*.09; a.push(n(cx+Math.cos(t)*q)+' '+n(cy+Math.sin(t)*q)); } o += `<path d="M${a.join('L')}Z" fill="${mixc(lit,dark,Math.min(1,.18+k*.082))}" stroke="${lit}" stroke-width="${n(u*.004)}" stroke-opacity=".5"/>`; } }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".72" stop-color="${hor}"/></linearGradient><radialGradient id="s"><stop offset="0" stop-color="${lit}" stop-opacity=".6"/><stop offset="1" stop-color="${lit}" stop-opacity="0"/></radialGradient><radialGradient id="p" cx=".32" cy=".28" r=".9"><stop offset="0" stop-color="${lit}"/><stop offset=".45" stop-color="${hor}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#k)"/>${o}</svg>`;
  const uri = 'data:image/svg+xml,' + encodeURIComponent(svg); ARTC.set(key, uri); return uri;
}
const SHOP = [
  {id:'marea', t:'Marea de Ceniza', dev:'Estudio Lindero', sc:'mount', seed:11, pal:['#1a0d1c','#c2452d','#ffcf8a','#0d0709'], glow:'rgba(206,84,52,.42)', p:39.99, off:40, tags:['Acción','RPG','Difícil'], rate:94, date:'12 sep 2026', size:'48 GB', lx:'v', d:'Escala un volcán que no deja de crecer y enfréntate a los gigantes que duermen en sus laderas.', hero:1},
  {id:'orbita', t:'Órbita Baja', dev:'Taller Perigeo', sc:'space', seed:4, pal:['#04060f','#3b4fae','#cfe0ff','#04050c'], glow:'rgba(84,108,206,.42)', p:24.99, off:0, tags:['Simulación','Espacio','Gestión'], rate:88, date:'3 dic 2026', size:'12 GB', lx:'n', d:'Dirige una estación con seis tripulantes, poco oxígeno y demasiadas averías.', nw:1, hero:1},
  {id:'faros', t:'Los Faros del Norte', dev:'Isla Menor', sc:'sea', seed:21, pal:['#16243f','#e58a5b','#ffe2a8','#0a1220'], glow:'rgba(220,140,92,.40)', p:19.99, off:25, tags:['Narrativo','Aventura','Relajante'], rate:97, date:'28 may 2026', size:'9 GB', lx:'v', d:'Una farera reconstruye la historia de su isla a través de las cartas que devuelve el mar.', hero:1},
  {id:'neon', t:'Neón Sur', dev:'Bajo Voltaje', sc:'city', seed:8, pal:['#120a2e','#a02f8f','#ffd36b','#07051a'], glow:'rgba(170,64,160,.42)', p:29.99, off:60, tags:['Acción','Cyberpunk','Sigilo'], rate:81, date:'14 feb 2025', size:'62 GB', lx:'j', d:'Una mensajera cruza de noche una ciudad que cobra peaje por cada recuerdo.', hero:1},
  {id:'raiz', t:'Raíz Profunda', dev:'Musgo Studio', sc:'forest', seed:15, pal:['#0f2a2c','#6fae8c','#f2ffd0','#061512'], glow:'rgba(92,168,132,.40)', p:14.99, off:0, tags:['Metroidvania','Plataformas','Indie'], rate:92, date:'9 dic 2026', size:'4 GB', lx:'n', d:'Desciende por un bosque que crece hacia abajo y aprende las habilidades de sus criaturas.', nw:1},
  {id:'dunas', t:'Dunas de Cobre', dev:'Caravana Games', sc:'desert', seed:6, pal:['#3a1d3b','#f0a05a','#fff0c2','#4a1f16'], glow:'rgba(236,160,92,.40)', p:34.99, off:30, tags:['Estrategia','Construcción'], rate:85, date:'20 ago 2025', size:'18 GB', lx:'v', d:'Levanta rutas comerciales sobre un desierto que cambia de forma con cada tormenta.'},
  {id:'invierno', t:'Invierno Largo', dev:'Cota Cero', sc:'snow', seed:33, pal:['#0d1830','#7c9cc4','#f3f8ff','#0b1424'], glow:'rgba(124,156,204,.42)', p:27.99, off:50, tags:['Supervivencia','Mundo abierto'], rate:79, date:'7 nov 2024', size:'35 GB', lx:'j', d:'Ocho exploradores, un campamento y ciento veinte días sin ver el sol.'},
  {id:'colina', t:'Colina Quieta', dev:'Té de las Cinco', sc:'farm', seed:19, pal:['#5fa8d8','#ffe3a6','#fff7d6','#2c4a2a'], glow:'rgba(196,196,120,.36)', p:17.99, off:0, tags:['Granja','Relajante','Cooperativo'], rate:96, date:'16 dic 2026', size:'3 GB', lx:'n', d:'Hereda una casa, cuida el huerto y conoce a los vecinos sin que nadie te meta prisa.', nw:1},
  {id:'cumbre', t:'Rally Cumbre', dev:'Tercera Marcha', sc:'road', seed:27, pal:['#24305e','#f27a54','#ffe08a','#17131f'], glow:'rgba(236,124,88,.40)', p:22.99, off:35, tags:['Carreras','Conducción'], rate:83, date:'2 mar 2026', size:'27 GB', lx:'v', d:'Tramos de montaña, barro y un copiloto que casi siempre tiene razón.'},
  {id:'carto', t:'Cartógrafo', dev:'Rosa Náutica', sc:'map', seed:13, pal:['#0e2b33','#1d5158','#e9d8a6','#0a1d22'], glow:'rgba(64,140,148,.40)', p:12.99, off:0, tags:['Puzles','Roguelike','Indie'], rate:90, date:'11 dic 2026', size:'1 GB', lx:'n', d:'Dibuja el mapa mientras avanzas: lo que no traces deja de existir.', nw:1},
  {id:'frec', t:'Última Frecuencia', dev:'Onda Muerta', sc:'night', seed:41, pal:['#050914','#2c4468','#dbe6ff','#04070d'], glow:'rgba(70,104,160,.42)', p:18.99, off:45, tags:['Terror','Narrativo'], rate:87, date:'31 oct 2025', size:'14 GB', lx:'v', d:'Una torre de radio en el bosque sigue emitiendo tu voz. Tú nunca has estado allí.'},
  {id:'sal', t:'Hierro y Sal', dev:'Babor Interactive', sc:'ship', seed:52, pal:['#1d2b4f','#d9705a','#ffd9a0','#0b1122'], glow:'rgba(212,116,96,.40)', p:44.99, off:0, tags:['RPG','Mundo abierto','Naval'], rate:84, date:'19 dic 2026', size:'71 GB', lx:'j', d:'Reúne una tripulación, elige una bandera y decide qué puertos dejas en pie.', nw:1},
  {id:'arena', t:'Arena Cero', dev:'Equipo Vértice', sc:'arena', seed:3, pal:['#150b2b','#5a2fb0','#c9a6ff','#0c0618'], glow:'rgba(130,84,220,.42)', p:0, off:0, tags:['Acción','Multijugador','Gratis'], rate:76, date:'5 jun 2026', size:'22 GB', lx:'v', d:'Combates de tres contra tres en un estadio que se pliega sobre sí mismo.'}
];const espera = ms => new Promise(f => setTimeout(f, ms)), seg = () => Math.floor(Date.now()/1000), DIA = 86400;
const memo = {lee(k){ try { return JSON.parse(localStorage.getItem('launcher2:'+k)); } catch { return null; } }, pon(k, v){ try { localStorage.setItem('launcher2:'+k, v); } catch { /* sin sitio: solo se pierde al recargar */ } }};

/* ===== Biblioteca de ejemplo ===== */
/* id, nombre, GB, horas, días desde la última sesión, instalado, de la familia, estudio, editor, fecha, géneros, resumen */
const JUEGOS = [
  [1001,'God of War',70,41,1,1,0,'Santa Monica Studio','Sony Interactive Entertainment','20 abr 2018',['Acción','Aventura'],'Kratos y su hijo Atreus recorren los reinos de la mitología nórdica.'],
  [1002,'Shadow of the Colossus',30,0,0,0,1,'Bluepoint Games','Sony Interactive Entertainment','6 feb 2018',['Aventura'],'Un joven se adentra en una tierra prohibida para abatir dieciséis colosos.'],
  [1003,'NieR:Automata',50,63,3,1,0,'PlatinumGames','Square Enix','23 feb 2017',['Acción','Rol'],'Unos androides luchan por recuperar una Tierra tomada por las máquinas.'],
  [1004,'Hades',15.2,48,14,1,0,'Supergiant Games','Supergiant Games','17 sep 2020',['Acción','Indie'],'El hijo de Hades intenta escapar una y otra vez del inframundo.'],
  [1005,'Blasphemous',2,0,0,0,0,'The Game Kitchen','Team17','10 sep 2019',['Metroidvania','Indie'],'El Penitente recorre la tierra maldita de Cvstodia.'],
  [1006,'Final Fantasy VII Remake',100,32,7,1,0,'Square Enix','Square Enix','10 abr 2020',['Rol','Acción'],'Cloud se une a Avalancha para enfrentarse a la corporación Shinra.'],
  [1007,'Zenless Zone Zero',55,120,0,1,0,'HoYoverse','HoYoverse','4 jul 2024',['Acción','Rol'],'Combates urbanos en Nueva Eridu y sus peligrosas Cavidades.'],
  [1008,'Days Gone',70,27,30,0,1,'Bend Studio','Sony Interactive Entertainment','26 abr 2019',['Acción','Supervivencia'],'Un motero sobrevive en un Oregón arrasado por una pandemia.'],
  [1009,'The Last of Us Part I',100,22,21,1,0,'Naughty Dog','Sony Interactive Entertainment','2 sep 2022',['Acción','Aventura'],'Joel escolta a Ellie a través de un país devastado.'],
  [1010,'Bloodborne',40,58,5,1,0,'FromSoftware','Sony Interactive Entertainment','24 mar 2015',['Acción','Rol'],'Un cazador se adentra en la ciudad maldita de Yharnam.'],
  [1011,'Ghost of Tsushima',75,44,2,0,1,'Sucker Punch','Sony Interactive Entertainment','17 jul 2020',['Acción','Aventura'],'Jin Sakai defiende Tsushima de la invasión mongola.']
].map(([id, name, tam, h, d, on, fam, dev, editor, fecha, gens, resumen], i) => ({id:String(id), name, tam:tam*1e9, minutes:h*60, last:h ? seg()-d*DIA-3600 : 0, on:!!on, family:!!fam, dev, editor, fecha, gens, resumen, added:seg()-(i*37%11)*9*DIA, baja:null}));
const juego = id => JUEGOS.find(g => g.id===String(id));
const LOGROS = [['Primeros pasos','Completa el prólogo.',92],['En marcha','Llega a la segunda zona.',78],['Explorador','Descubre todas las zonas del mapa.',61],['Buen oído','Encuentra una sala secreta.',47.3],['Coleccionista','Reúne 50 objetos coleccionables.',34],['Superviviente','Termina la historia sin rendirte.',27],['Sin un rasguño','Vence a un jefe sin recibir daño.',14.6],['Maestro del combate','Derrota a todos los jefes opcionales.',9],['Sin mirar atrás','Completa el juego en la dificultad máxima.',4],['Lo que nadie vio','Descubre el final oculto.',2.1,true]];
/* Un caso de cada: a Hades le falta un logro (al jugarlo llegan el azul y el plateado); a Bloodborne, uno de su DLC (el morado y el plateado); Final Fantasy VII tiene
   el DLC completo y el juego base no; a The Last of Us le añadieron un logro después de completarlo, y conserva sus trofeos;
   Days Gone tiene el juego base completo y un DLC (inventado) sin comprar: azul, pero sin plateado */
const HECHOS = {1001:7, 1003:6, 1004:9, 1006:5, 1007:8, 1008:10, 1009:9, 1010:10, 1011:10}, DE_DLC = {1010:['The Old Hunters',[['El sabueso','Derrota a Ludwig, la Espada Sagrada.',31],['Pesadilla marina','Llega a la aldea de pescadores.',24],['Relojes parados','Derrota a la señora de la torre.',21.4],['Arsenal prohibido','Reúne todas las armas del DLC.',4.2]],3], 1006:['Intermission',[['Infiltrada','Entra en el edificio Shinra con Yuffie.',38],['Fuerte Cóndor','Gana el torneo de Fuerte Cóndor.',12.5],['Sin salida','Vence al jefe final del DLC.',8.1]],3], 1008:['Caminos rotos',[['Otra ruta','Llega al campamento del norte.',22],['Sin gasolina','Recorre el DLC sin repostar.',5.4]],0]};
const deJuego = (id, n) => LOGROS.map(([n1, d, p, o], i) => ({k:'L'+i, n:n1, d, o:!!o, p, ok:i<n, u:i<n ? juego(id).last-(n-i)*2.4*DIA|0 : 0}));
const logros = {}; for (const [id, n] of Object.entries(HECHOS)) logros[id] = deJuego(id, n);
const conjuntos = {}; for (const [id, [n, l, h]] of Object.entries(DE_DLC)){ conjuntos[id] = [{g:1, n, d:id+'01', al:h>0, ok:false}]; logros[id].push(...l.map(([n1, d, p], i) => ({k:'D'+i, n:n1, d, o:false, p, c:1, ok:i<h, u:i<h ? juego(id).last-(h-i)*1.7*DIA|0 : 0}))); }
/* Zenless Zone Zero tiene el juego base dividido en dos conjuntos: cada uno da su azul */
const bases = {1007:[{g:0, n:'Historia'},{g:5, n:'Desafíos'}]}; logros[1007].forEach((a, i) => { if (i>4) a.s = 5; });
/* Los trofeos se deciden con el mismo código que en la app (src/main/trofeos.js) */
const trofeos = {1009:{a:seg()-40*DIA, m:{}, p:seg()-40*DIA}}, revisa = id => { const l = logros[id], t = q => q.length>0 && q.every(a => a.ok), c = (conjuntos[id] || []).map(x => ({...x, ok:t(l.filter(a => a.c===x.g))})), r = trofeos[id]; trofeos[id] = window.TROFEOS.evaluar({l, c, s:(bases[id] || []).map(x => ({...x, ok:t(l.filter(a => (a.s||0)===x.g))})), b:t(l.filter(a => !a.c)) || !!(r && r.a), fi:true}, r, Date.now()); };
Object.keys(logros).forEach(revisa);
const AMIGOS = [['01','Mateo','p','1004'],['02','Valeria','p','1007'],['03','Andrés','on'],['04','Camila','on'],['05','Sofía','off'],['06','Diego','off']].map(([k, n, s, j], i) => ({id:'765611980000000'+k, n, foto:'', s, j:j ? juego(j).name : '', jid:j || '', t:s==='off' ? seg()-(i-3)*20*3600 : 0}));

/* ===== Tienda de ejemplo: juegos inventados ===== */
const usd = v => 'US$ ' + v.toFixed(2).replace('.', ','), fin = g => Math.round(g.p*(100-g.off))/100;
SHOP.forEach((g, i) => { g.k = g.id; g.id = String(2001+i); });
const deLista = g => ({id:g.id, t:g.t, off:g.off, p:g.p ? usd(fin(g)) : 'Gratis', p0:g.off ? usd(g.p) : '', date:g.date, linux:g.lx==='n', rate:g.rate, d:g.d});
const tiendaDe = id => SHOP.find(g => g.id===String(id)), ETI = [...new Set(SHOP.flatMap(g => g.tags))].sort((a,b) => a.localeCompare(b,'es')).map((t, i) => [i+1, t]);
const fichaT = id => { const g = tiendaDe(id), j = juego(id), i = g ? SHOP.indexOf(g) : 0;
  if (g) return {...deLista(g), dev:g.dev, editor:g.dev, tags:g.tags, proximo:false, gratis:!g.p, tam:g.size, resenas:900+i*1370, caps:5, et:String(ETI.find(e => e[1]===g.tags[0])[0])};
  if (j) return {id:j.id, t:j.name, dev:j.dev, editor:j.editor, d:j.resumen, tags:j.gens, date:j.fecha, proximo:false, linux:false, gratis:false, off:0, p:usd(39.99), p0:'', tam:Math.round(j.tam/1e9)+' GB', resenas:48200, rate:94, caps:0, et:''}; return null; };
const RESU = r => r>=95 ? 'Extremadamente positivas' : r>=80 ? 'Muy positivas' : 'Mayormente positivas', MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'], ts = f => { const [d, m, a] = f.split(' '); return new Date(+a, MES.indexOf(m), +d).getTime()/1000; }, fechaDe = s => { const f = new Date(s*1000); return `${f.getDate()} ${MES[f.getMonth()]} ${f.getFullYear()}`; };
let deseos = ['2003','2006','2011','2005']; const deseosF = {2003:seg()-90*DIA, 2006:seg()-60*DIA, 2011:seg()-20*DIA, 2005:seg()-3*DIA};
const DLC = {1003:[['3C3C1D119440927',14.99,0,1]], 1005:[['Strife & Ruin',0,0,0]], 1006:[['Intermission',19.99,0,1],['Paquete de invocaciones',4.99,20,0]], 1010:[['The Old Hunters',19.99,0,1]], 1004:[['Banda sonora',9.99,25,0],['Libro de arte digital',6.99,0,0],['Aspectos del inframundo',4.99,0,0],['Voces del Estigia',2.99,50,0]], 1011:[['Isla de Iki',19.99,0,0]]};
const dlcs = {}; for (const [id, l] of Object.entries(DLC)) dlcs[id] = l.map(([t, p, off, tengo], i) => ({id:id+'0'+(i+1), t, d:'Contenido adicional de ejemplo.', gratis:!p, venta:!!p, p:p ? usd(Math.round(p*(100-off))/100) : 'Gratis', p0:off ? usd(p) : '', off, cent:Math.round(p*(100-off)), fecha:'12 mar 2024', n:900-i*200, tengo:!!tengo}));
const dlcDe = id => Object.values(dlcs).flat().find(x => x.id===String(id));
let carro = [], linea = 0;
const verCarro = () => ({ok:true, v:{items:carro, total:carro.length ? usd(carro.reduce((a, x) => a+x.v, 0)) : ''}});

/* ===== Imágenes: las rutas que en la app sirve src/main (arte/…, tienda/…, logro/…) ===== */
const PROPIAS = {}, CUADROS = {}, hechas = new Map(); let video = '';
const RUTA = /^(?:app:\/\/launcher\/)?(arte|mia|cuadro|tienda|logro|fondo|perfil|amigo|propia|we)\/([^"')\s]*)$/, NADA = 'data:,';
const blob = (k, svg) => { if (!hechas.has(k)) hechas.set(k, URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}))); return hechas.get(k); };
const paisaje = (g, w, h, v = 0) => blob([g.id,w,h,v].join(), decodeURIComponent(art(g, w, h, v).slice(19)));
const TAM = {cabecera:[460,215], portada:[600,900], banner:[1600,517]};
function deDlc(id){ return {...SHOP[(+id)%SHOP.length], id:'d'+id, seed:+id%97+3}; }
/* Portada de un juego de la biblioteca: la de prototipo/arte, si está, o una ilustración */
const portadaDe = (a, b) => window.PORTADAS[a+'_'+b] || (TAM[b] ? paisaje({...SHOP[(+a)%SHOP.length], id:'j'+a, seed:+a%97+7}, ...TAM[b]) : NADA);
function ruta(u){
  const m = String(u).match(RUTA); if (!m) return u; const [a, b, c] = m[2].split('?')[0].split('/');
  if (m[1]==='arte') return b==='logo' || !juego(a) ? NADA : portadaDe(a, b);
  if (m[1]==='mia') return PROPIAS[a+b] || NADA; if (m[1]==='cuadro') return CUADROS[a] || NADA; if (m[1]==='fondo') return video || NADA;
  if (m[1]==='logro') return blob('l'+a+b+c, `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="8" fill="${c==='1' ? `hsl(${(+a*47+ +b*31)%360} 45% 30%)` : '#262c38'}"/><path fill="none" stroke="${c==='1' ? '#fff' : '#7c869a'}" stroke-width="3" stroke-linejoin="round" d="M32 13l5.600 11.500 12.600 1.700-9.200 8.700 2.300 12.500L32 41.300l-11.300 6.100 2.300-12.500-9.200-8.700 12.600-1.700z"/></svg>`);
  if (m[1]==='tienda'){ if (juego(a) && TAM[b]) return portadaDe(a, b); const g = tiendaDe(a) || (dlcDe(a) && deDlc(a)); if (!g) return NADA; return b==='captura' ? paisaje(g, 960, 540, +c+1) : TAM[b] ? paisaje(g, ...TAM[b]) : NADA; }
  return NADA;
}
/* La interfaz escribe esas rutas en su HTML y en sus estilos: se cambian justo antes de llegar a la página */
const enHtml = t => typeof t!=='string' ? t : t.replace(/(\ssrc=")([^"]+)"/g, (x, p, u) => p+ruta(u)+'"').replace(/url\((['"]?)([^'")]+)\1\)/g, (x, q, u) => RUTA.test(u) ? `url(${q}${ruta(u)}${q})` : x);
const envolver = (o, k, f) => { const d = Object.getOwnPropertyDescriptor(o, k); if (d && d.set) Object.defineProperty(o, k, {...d, set(v){ d.set.call(this, f(v)); }}); };
envolver(Element.prototype, 'innerHTML', enHtml); envolver(Element.prototype, 'outerHTML', enHtml); envolver(HTMLImageElement.prototype, 'src', ruta); envolver(HTMLMediaElement.prototype, 'src', ruta);
{ const f = Element.prototype.insertAdjacentHTML; Element.prototype.insertAdjacentHTML = function(p, t){ return f.call(this, p, enHtml(t)); }; const g = CSSStyleDeclaration.prototype.setProperty; CSSStyleDeclaration.prototype.setProperty = function(k, v, ...r){ return g.call(this, k, enHtml(v), ...r); }; }
{ const st = CSSStyleDeclaration.prototype, d = Object.getOwnPropertyDescriptor(st, 'backgroundImage'); Object.defineProperty(st, 'backgroundImage', {configurable:true, get(){ return d && d.get ? d.get.call(this) : this.getPropertyValue('background-image'); }, set(v){ this.setProperty('background-image', v); }}); }
/* La música se baja entera antes de sonar, para poder saltar dentro de ella */
const Audio0 = window.Audio; let musica = null;
window.Audio = function(u){ if (!/audio\/menu/.test(u || '')) return u ? new Audio0(u) : new Audio0(); const a = new Audio0(); musica = musica || fetch('audio/menu.mp3').then(r => r.blob()).then(b => URL.createObjectURL(b)); musica.then(x => { a.src = x; }).catch(() => {}); return a; };

/* ===== Avisos hacia la interfaz ===== */
const oye = {}, manda = (c, x) => { if (oye[c]) oye[c](x); }, al = c => f => { oye[c] = f; };
let conectada = true, trabajando = false, sesion = true, autoinicio = false, abierto = '', relojJ = [], enlazado = false, vol = {v:60, mudo:false}, pin = memo.lee('pin') || '';
const ajustes = {enable_shader_precache:true, enable_shader_background_processing:false, controller_guide_button_focus_steam:true};
const libre = () => 512e9-JUEGOS.filter(g => g.on).reduce((a, g) => a+g.tam, 0);
function paquete(){
  return {version:window.VERSION_APP, steam:true, cuenta:conectada ? {nombre:'Frederid', foto:''} : null, disco:{total:512e9, libre:libre()}, familia:conectada ? sesion ? 'ok' : 'sesion' : '',
    juegos:JUEGOS.filter(g => g.on || g.baja || conectada).map(g => ({id:g.id, name:g.name, size:g.tam, minutes:g.minutes, last:g.last, family:g.family, added:g.added, installed:g.on, progress:0, ...(g.baja || (g.on ? {} : {fuera:true}))})),
    api:!conectada ? {conectada:false} : {conectada, trabajando, error:'', t:Date.now(), amigos:'', amigosLista:AMIGOS, deseos, deseosF, familia:sesion ? Date.now() : 0, logros:JSON.parse(JSON.stringify(logros)), bases, conjuntos:JSON.parse(JSON.stringify(conjuntos)), trofeos:JSON.parse(JSON.stringify(trofeos)), ficha:{t:Date.now(), nivel:24, insignias:11, xp:4120, creada:1583000000, pais:'', fondo:'', marco:'', estado:1, juego:''}}};
}
const cambio = () => manda('biblioteca', paquete());
/* Donde la app abriría Steam o el sistema, aquí solo se dice */
const aqui = t => { setTimeout(() => vtoast('Prototipo: '+t), 1400); return true; };

/* ===== Juego simulado: el arte a pantalla completa hace de juego ===== */
function pantallaJuego(){
  const L = lanz; if (!L || L.e.querySelector('.pjg')) return; const e = document.createElement('div'); e.className = 'pjg'; Object.assign(e.style, {position:'absolute', inset:0, background:'#05070d center/cover', opacity:0, transition:'opacity .8s'}); e.style.backgroundImage = `url('arte/${L.id}/banner')`;
  e.innerHTML = '<p style="position:absolute;left:50%;top:32px;translate:-50% 0;margin:0;padding:10px 20px;border-radius:99px;background:rgba(5,8,16,.78);color:#fff;font-size:17px;white-space:nowrap">Juego simulado. Pulsa Shift + Tab o el botón central del mando para abrir el menú Home</p>';
  L.e.insertBefore(e, L.e.querySelector('.lzp')); e.getBoundingClientRect(); e.style.opacity = 1; setTimeout(() => { const p = e.querySelector('p'); p.style.transition = 'opacity .6s'; p.style.opacity = 0; }, 6000);
}
async function jugar(id){
  const g = juego(id); if (!g || !g.on || abierto) return false; manda('juego', {id, estado:'paso', tipo:'Starting'}); await espera(1600); abierto = id; g.last = seg(); manda('juego', {id, estado:'abierto'});
  relojJ = [setTimeout(() => { manda('juego', {id, estado:'ventana', hay:true}); pantallaJuego(); }, 3900),
    setTimeout(() => { if (!logros[id]){ logros[id] = deJuego(id, 0); revisa(id); cambio(); } const a = (conjuntos[id] || []).length && logros[id].find(x => x.c && !x.ok) || logros[id].find(x => !x.ok); if (!a) return; a.ok = true; a.u = seg(); revisa(id); manda('aviso', {tipo:5, id, nombre:a.n, hecho:true, van:0, de:0}); setTimeout(cambio, 1200); }, 11000),
    setTimeout(() => { const f = AMIGOS[0], app = id==='1007' ? '1004' : '1007'; if (!enlazado || !juego(app).on) return; const t = seg(); CH[f.id].inv.unshift({t, app, juego:juego(app).name, vale:true, hecha:false}); manda('aviso', {tipo:8, quien:f.id, titulo:f.n, id:app, inv:app, invT:t}); }, 24000)];
  return true;
}
async function cerrar(){ if (!abierto) return false; const id = abierto; relojJ.forEach(clearTimeout); await espera(900); abierto = ''; const g = juego(id); g.minutes += 1; manda('juego', {id, estado:'cerrado'}); setTimeout(cambio, 300); return true; }

/* ===== Instalar y desinstalar ===== */
function instalar(id){
  const g = juego(id); if (!g || g.baja) return; const total = g.tam*.6, t0 = Date.now(), dura = 40000; g.baja = {installed:false, progress:0, fase:'preparando', bajado:0, total, vel:0}; cambio();
  g.reloj = setInterval(() => { const k = (Date.now()-t0-2000)/dura; if (k<0) return; if (k>=1){ clearInterval(g.reloj); g.baja = null; g.on = true; cambio(); return; } g.baja = k>.93 ? {installed:false, progress:99, fase:'instalando', bajado:total, total, vel:0} : {installed:false, progress:Math.floor(k/.93*99), fase:'descargando', bajado:total*k/.93, total, vel:total/dura*1000*(.9+Math.random()*.2)}; cambio(); }, 700);
}
function desinstalar(id){ const g = juego(id); setTimeout(() => { g.on = false; cambio(); }, 1200); return true; }

/* ===== Chat ===== */
const CH = {}; AMIGOS.forEach((f, i) => { CH[f.id] = {sin:0, ult:seg()-i*7200, inv:[], ms:[]}; });
Object.assign(CH[AMIGOS[0].id], {sin:1, ms:[{yo:false, t:seg()-3000, x:'¿Jugamos esta noche?'},{yo:true, t:seg()-2700, x:'Dale, a las nueve.'},{yo:false, t:seg()-600, x:'Te mando la invitación.'}], inv:[{t:seg()-500, app:'1007', juego:'Zenless Zone Zero', vale:true, hecha:false}]});
CH[AMIGOS[1].id].ms = [{yo:false, t:seg()-9000, x:'Ya pasé el jefe final.'}];
const RESPUESTAS = ['Perfecto.','Me parece bien.','Jajaja, dale.','Ahora te digo.'];
async function enlace(que, v){
  if (que==='on'){ if (abierto) return {ok:false, error:'jugando'}; for (const e of ['reiniciando','conectando']){ manda('enlace', {estado:e}); await espera(1100); } enlazado = true; manda('enlace', {estado:'listo'}); return {ok:true}; }
  if (que==='off'){ enlazado = false; manda('enlace', {estado:'no'}); return {ok:true}; }
  if (!enlazado) return {ok:false, error:'canal'};
  if (que==='ajustes') return {ok:true, v:{...ajustes}}; if (que==='ajustar'){ Object.assign(ajustes, v); return {ok:true}; }
  if (que==='charlas') return {ok:true, v:JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(CH).map(([k, { ms, ...o }]) => [k, o]))))};
  if (que==='charla'){ if (v.leida) CH[v.id].sin = 0; return {ok:true, v:[...CH[v.id].ms]}; }
  if (que==='decir'){ const c = CH[v.id]; c.ms.push({yo:true, t:seg(), x:v.texto}); c.ult = seg(); setTimeout(() => { c.ms.push({yo:false, t:seg(), x:RESPUESTAS[c.ms.length%4]}); c.ult = seg(); }, 2600); return {ok:true}; }
  if (que==='invitacion'){ const i = CH[v.id].inv.find(x => x.t===v.t) || CH[v.id].inv.find(x => x.vale); if (!i || !i.vale) return {ok:false}; i.vale = false; i.hecha = true; return {ok:true}; }
  if (que==='desinstalar') return {ok:desinstalar(v)}; return {ok:true};
}

/* ===== Puente: las mismas funciones que src/preload.js ===== */
const TIENDAS = {
  inicio:() => { const l = SHOP.map(deLista), por = f => SHOP.filter(f).map(deLista); return {rot:por(g => g.hero), ofertas:por(g => g.off), novedades:por(g => g.nw), vendidos:[...l].sort((a,b) => b.rate-a.rate), proximos:[], porque:por(g => g.tags.includes('Acción') || g.tags.includes('RPG')), porqueDe:'Zenless Zone Zero'}; },
  lista:k => k==='ofertas' ? SHOP.filter(g => g.off).map(deLista) : k==='novedades' ? SHOP.filter(g => g.nw).map(deLista) : SHOP.map(deLista),
  genero:t => { const e = ETI.find(x => String(x[0])===String(t)); return SHOP.filter(g => !e || g.tags.includes(e[1])).map(deLista); }, similares:t => TIENDAS.genero(t.split(',')[0]),
  buscar:q => [...SHOP.map(deLista), ...JUEGOS.map(j => fichaT(j.id))].filter(g => g.t.toLowerCase().includes(q.trim().toLowerCase())), recomendados:() => SHOP.filter(g => g.rate>=90 || g.tags.includes('Acción')).map(deLista), juego:fichaT, generos:() => ETI,
  deseos:() => deseos.map(id => { const g = tiendaDe(id) || {}, f = fichaT(id); return f && {...f, sale:g.date ? ts(g.date) : 0, res:RESU(f.rate), cent:g.p ? Math.round(fin(g)*100) : 0, et:g.tags || f.tags, anad:deseosF[id] || 0, anadT:deseosF[id] ? fechaDe(deseosF[id]) : ''}; }).filter(Boolean),
  marcas:() => Object.fromEntries(JUEGOS.map((j, i) => [j.id, {et:[...j.gens, 'Un jugador'], deck:i%3 ? 3 : 2}]))
};
window.launcher = {
  inicio:async () => ({...paquete(), idioma:await window.launcher.idioma('estado'), estado:memo.lee('estado'), autoinicio}), lista:() => manda('mandos', {evento:'inicio', lista:mandos()}), guardar:t => memo.pon('estado', t),
  steam:async (a, id) => { if (a==='jugar') return jugar(String(id)); if (a==='instalar'){ instalar(id); return true; } if (a==='desinstalar') return desinstalar(id); return aqui('en la app, aquí se abre Steam.'); },
  cuadro:async (id, t) => { if (t===undefined) return CUADROS[id] ? 'p' : ''; CUADROS[id] = t; return true; }, cuadroClave:async k => k===undefined ? false : k==='' ? true : 'red',
  actualizar:async que => { if (que==='buscar') await espera(900); return que==='reiniciar' ? false : {version:window.VERSION_APP, tipo:'', fase:'', pc:0, hay:'', bajada:false, lista:'', error:'', visto:que==='buscar'}; }, alVersion:() => {},
  dlc:async id => { await espera(350); return {ok:true, sesion, v:dlcs[id] || []}; },
  carrito:async (que, v) => { await espera(280); if (!sesion) return {ok:false, error:'sesion'}; if (que==='poner'){ const f = fichaT(v) || dlcDe(v), g = tiendaDe(v); if (!f || f.p==='Gratis') return {ok:false, error:'gratis'}; carro = [...carro, {linea:String(++linea), id:String(v), juegos:[], lote:false, t:f.t, p:f.p, p0:f.p0, off:f.off, regalo:false, vale:true, v:g ? fin(g) : f.cent ? f.cent/100 : 39.99}]; } if (que==='quitar') carro = carro.filter(x => x.linea!==String(v)); if (que==='vaciar') carro = []; return verCarro(); },
  responder:async () => true, enlace, copia:async () => ({carpeta:'Documentos/Launcher de videojuegos', t:Date.now(), error:''}), logro:async () => true, alSonar:al('sonar'), pintarAviso:async () => false, seguirAviso:async () => false, sobre:async () => true, avatar:async () => ({ok:false, texto:'el prototipo no se conecta con tu cuenta.'}),
  instalacion:async id => { const g = juego(id); return {id, tam:g.tam, bajada:g.tam*.6, proton:true, motivo:'', yaEsta:false, abierto:true, carpetas:[{i:0, nombre:'Unidad local (/)', libre:libre(), total:512e9},{i:1, nombre:'Juegos (/media/juegos)', libre:640e9, total:1e12}]}; },
  instalar:async id => { await espera(500); instalar(id); return {ok:true}; }, cancelar:async id => { const g = juego(id); await espera(1500); clearInterval(g.reloj); g.baja = null; cambio(); return {ok:true}; },
  ordenarDeseos:async l => { deseos = l; return {ok:true}; }, deseo:async (id, on) => { await espera(300); if (!sesion) return {ok:false, error:'sesion'}; deseos = deseos.filter(x => x!==id).concat(on ? [id] : []); if (on) deseosF[id] = seg(); return {ok:true}; },
  energia:async () => { aqui('en la app, el equipo se apaga.'); return {ok:true}; }, imagenPropia:async (id, tipo, t) => { if (t===null) delete PROPIAS[id+tipo]; else PROPIAS[id+tipo] = t; return true; }, imagenes:async () => [], fondos:async () => [],
  fondoVideo:q => q===null ? Promise.resolve(!(video = '')) : new Promise(f => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/mp4,video/webm'; i.onchange = () => { if (!i.files[0]) return f(false); video = URL.createObjectURL(i.files[0]); f(true); }; i.oncancel = () => f(false); i.click(); }),
  notificar:async () => true, informe:async que => { if (que==='guardar') return {ok:false}; const t = `Prototipo del launcher ${window.VERSION_APP}: datos de ejemplo, sin registros.`; try { await navigator.clipboard.writeText(t); } catch { /* el navegador no deja */ } return t; },
  /* Los idiomas funcionan igual que en la app; Steam y los juegos son de ejemplo */
  idioma:async (que, v) => {
    if (que==='estado') return {id:IDI.id, lista:window.IDIOMAS_LISTA.map(x => [x.id, x.nombre, x.trad]), steam:memo.lee('steamIdi') || IDI.id, elegido:true, mando:!!memo.lee('mandoIdi')};
    if (que==='recargar'){ location.reload(); return true; } if (que==='juego'){ const d = memo.lee('idj'+v) || {}; return {idioma:d.idioma || IDI.id, mando:d.mando || '1', hay:['english','spanish','latam','french','german','italian','brazilian','japanese','russian','schinese']}; }
    await espera(900); if (que==='ponerJuego'){ memo.pon('idj'+v.id, JSON.stringify({...(memo.lee('idj'+v.id) || {}), ...v})); return {ok:true}; }
    const otro = v.id!==IDI.id; memo.pon('idioma', JSON.stringify(v.id)); memo.pon('steamIdi', JSON.stringify(v.id)); if (v.mando!==undefined) memo.pon('mandoIdi', JSON.stringify(v.mando)); return {ok:true, otro, juegos:otro ? JUEGOS.filter(g => g.on).length : 0};
  },
  sesion:async () => sesion, entrar:async () => { await espera(1200); sesion = true; setTimeout(cambio, 200); return {ok:true}; }, salir:async () => { sesion = false; return true; }, familia:async () => { await espera(700); cambio(); return sesion ? 'ok' : 'sesion'; },
  ficha:async id => { await espera(40); const g = juego(id); return g && {dev:g.dev, editor:g.editor, fecha:g.fecha, generos:g.gens.slice(0,2), gens:g.gens, resumen:g.resumen, cats:[2, 22, 23, 28, ...(g.family ? [62] : []), ...(id==='1007' ? [1, 9] : [])], tam:Math.round(g.tam/1e9)+' GB', esp:+id%3 ? 1 : 2, lin:id==='1005'}; },
  conectar:async () => { await espera(900); conectada = true; setTimeout(cambio, 100); return {ok:true, cuenta:{nombre:'Frederid', foto:''}}; }, desconectar:async () => { conectada = false; cambio(); return true; }, sincronizar:async () => { trabajando = true; cambio(); setTimeout(() => { trabajando = false; cambio(); }, 1800); return true; }, amigos:async () => true,
  tienda:async (que, v) => { await espera(160); return TIENDAS[que] ? {ok:true, v:TIENDAS[que](v)} : {ok:false}; }, autoinicio:async on => (autoinicio = !!on),
  juego:async que => { if (que==='cerrar') return cerrar(); if (que==='volver') setTimeout(pantallaJuego, 60); return true; }, volumen:async v => { if (v==='mudo') vol.mudo = !vol.mudo; else if (v!==undefined) vol.v = Math.max(0, Math.min(100, +v || 0)); return {...vol}; },
  guia:async on => { if (on===undefined) return ajustes.controller_guide_button_focus_steam ? 'si' : 'no'; await espera(900); ajustes.controller_guide_button_focus_steam = !!on; return {ok:true}; },
  pin:async (que, a, b) => { if (que==='hay') return !!pin; if (que==='probar') return pin && a!==pin ? {ok:false, quedan:5} : {ok:true}; if (pin && a!==pin) return {ok:false, quedan:5}; pin = b || ''; memo.pon('pin', JSON.stringify(pin)); return {ok:true}; },
  mandos:async () => mandos(), alTecla:al('tecla'), alEnlace:al('enlace'), alAviso:al('aviso'), alHome:al('home'), alMandos:al('mandos'), alJugar:al('juego'), alCambiar:al('biblioteca')
};

/* ===== Mando: el navegador da el nombre y los botones; la batería es de ejemplo ===== */
const vivos = () => { try { return [...navigator.getGamepads()].filter(Boolean); } catch { return []; } }, unMando = p => { const ps = /054c|dualsense|dualshock|playstation/i.test(p.id), sw = /057e|nintendo|switch/i.test(p.id), st = /28de|steam/i.test(p.id), xb = !st && /045e|xbox|x-box|microsoft/i.test(p.id); return {id:'m'+p.index, nombre:ps ? 'Mando de PlayStation' : sw ? 'Mando de Nintendo' : st ? 'Mando de Steam' : xb ? 'Mando de Xbox' : 'Mando', poca:false, marca:ps ? 'ps' : sw ? 'switch' : st ? 'steam' : xb ? 'xbox' : 'otro', uso:p.timestamp, bat:{pc:62, n:3, carga:false}, leyendo:false, boton:true, central:p.buttons.length>16}; }, mandos = () => vivos().map(unMando);
window.addEventListener('gamepadconnected', e => { const m = unMando(e.gamepad); manda('mandos', {evento:'conectado', mando:{...m, bat:null}, lista:mandos()}); setTimeout(() => manda('mandos', {evento:'bateria', mando:{...m, primera:true}, lista:mandos()}), 900); });
window.addEventListener('gamepaddisconnected', e => manda('mandos', {evento:'desconectado', mando:unMando(e.gamepad), lista:mandos()}));
/* Botón central: un toque abre el menú; mantenerlo acepta lo que ofrece el aviso. Con el teclado, Shift + Tab lo lleva la propia interfaz */
let baja = 0, largo = 0;
const aprieta = () => { if (baja) return; baja = 1; largo = 0; manda('home', {pulsa:true}); baja = setTimeout(() => { largo = 1; manda('home', {mantener:true}); }, 800); }, suelta = toque => { if (!baja) return; clearTimeout(baja); baja = 0; manda('home', {pulsa:false}); if (!largo && toque) toque(); };
let antes = false; setInterval(() => { const p = vivos()[0], on = !!(p && p.buttons[16] && p.buttons[16].pressed) && document.hasFocus(); if (on!==antes){ antes = on; if (on) aprieta(); else suelta(() => manda('home', {})); } }, 40);

/* Aquí no hace falta ninguna clave: los campos se rellenan solos y no admiten texto, para que nadie escriba la suya */
new MutationObserver(() => { for (const id of ['skey','sgkey']){ const i = document.getElementById(id); if (i && !i.readOnly){ i.readOnly = true; i.value = '0'.repeat(32); i.title = 'El prototipo no usa claves'; } } }).observe(document.documentElement, {childList:true, subtree:true});
})();
