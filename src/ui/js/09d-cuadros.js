/* ===== Imágenes cuadradas de la lista de Biblioteca 2 =====
   Se componen una vez con el arte apaisado y el logotipo de cada juego, y quedan guardadas (src/main/cuadros.js). Mientras llega, se ve la portada. */
const CUA = {}, cuaCola = []; let cuaVa = false, cuaV = 0;
const cuadroDe = id => CUA[id] || tsrc(id);
/* Solo se preparan los juegos que están a la vista en la lista: con una biblioteca grande no se baja el arte de todos de golpe */
const cuaOjo = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; cuaOjo.unobserve(e.target); const id = e.target.dataset.g; if (CUA[id]===undefined){ CUA[id] = ''; cuaCola.push(id); hacerCuadros(); } }), {rootMargin:'120px 0px'});
function mirarCuadros(){ cuaOjo.disconnect(); document.querySelectorAll('#det .dgi').forEach(e => { if (CUA[e.dataset.g]===undefined) cuaOjo.observe(e); }); }
const carga = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
/* Trozo cuadrado del arte con más que ver: contornos y color, sin contar el borde superior ni el inferior, que suelen quedar tapados */
function mejorTrozo(im){
  const H = 48, W = Math.max(H, Math.round(H*im.naturalWidth/im.naturalHeight)), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(im, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data, L = (i, j) => { const k = (j*W+i)*4; return .3*d[k]+.59*d[k+1]+.11*d[k+2]; }, col = new Float32Array(W);
  for (let i = 1; i < W-1; i++) for (let j = 4; j < H-6; j++){ const k = (j*W+i)*4, s = Math.max(d[k],d[k+1],d[k+2])-Math.min(d[k],d[k+1],d[k+2]); col[i] += Math.abs(L(i+1,j)-L(i-1,j)) + Math.abs(L(i,j+1)-L(i,j-1)) + s*.18 + L(i,j)*.05; }
  let suma = 0, mejor = -1, en = 0; for (let i = 0; i < W; i++){ suma += col[i]; if (i>=H) suma -= col[i-H]; if (i>=H-1){ const a = i-H+1, v = suma*(1-.12*Math.abs((a+H/2)/W-.5)*2); if (v>mejor){ mejor = v; en = a; } } } return en/W;
}
async function componer(id){
  const [a, l] = await Promise.all([carga(imagenDe(id, 'banner')), carga(`arte/${id}/logo`)]); if (!a) return ''; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  if (a.naturalWidth > a.naturalHeight*1.2){
    const h = a.naturalHeight; x.drawImage(a, Math.min(a.naturalWidth-h, mejorTrozo(a)*a.naturalWidth), 0, h, h, 0, 0, N, N);
    if (l && l.naturalWidth){ const g = x.createLinearGradient(0, N*.4, 0, N); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.78)'); x.fillStyle = g; x.fillRect(0, 0, N, N); const k = Math.min(N*.88/l.naturalWidth, N*.42/l.naturalHeight), w = l.naturalWidth*k, q = l.naturalHeight*k; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 10; x.drawImage(l, (N-w)/2, N*.94-q, w, q); }
  } else x.drawImage(a, 0, a.naturalHeight*.02, a.naturalWidth, a.naturalWidth, 0, 0, N, N);
  return c.toDataURL('image/jpeg', .9);
}
async function hacerCuadros(){
  if (cuaVa) return; cuaVa = true;
  while (cuaCola.length){
    const id = cuaCola.shift(); try { let k = await window.launcher.cuadro(id); if (!k){ const t = await componer(id); if (t && await window.launcher.cuadro(id, t)) k = 'p'; } if (k){ CUA[id] = `cuadro/${id}?${k}${cuaV}`; document.querySelectorAll(`#det .dgi[data-g="${id}"]>img`).forEach(i => { i.src = CUA[id]; }); } } catch { /* se queda la portada */ }
    await new Promise(r => setTimeout(r, 15));
  }
  cuaVa = false;
}
/* Al poner o quitar la clave de SteamGridDB se vuelven a elegir todas */
function otrosCuadros(){ cuaV++; vaciar(CUA); cuaCola.length = 0; }
/* ===== Ajustes › Pantalla ===== */
let sgdb = null, sgMsg = '';
const panelCuadros = () => { if (sgdb===null){ sgdb = false; window.launcher.cuadroClave().then(on => { sgdb = on; if (on) panelPantalla(); }).catch(() => {}); }
  return vrow(tx('Imágenes cuadradas de la Biblioteca'), sgMsg || (sgdb ? tx('Se usan las de SteamGridDB, hechas por su comunidad. Donde no haya, la compone el launcher.') : tx('El launcher las compone con el arte y el logotipo de cada juego. Con una clave gratuita de SteamGridDB se usan las que hace su comunidad. La clave se guarda solo en este PC.')),
    sgdb ? vbtn('sgquitar',tx('Quitar clave')) : `<label class="srch skey"><input id="sgkey" data-k="sgkey" type="password" maxlength="64" placeholder="${tx('Clave de SteamGridDB')}" aria-label="${tx('Clave de SteamGridDB')}" autocomplete="off" spellcheck="false"></label>${vbtn('sgponer',tx('Usar'))}${vbtn('sgclave',tx('Obtener clave'))}`); };
function panelPantalla(){ if (S.view!=='settings' || S.sec!=='look') return; const i = $('sgkey'), v = i ? i.value : ''; renderPanel(); if ($('sgkey')) $('sgkey').value = v; }
async function ponerSgdb(){
  const i = $('sgkey'), k = i ? i.value.trim() : ''; if (!/^[0-9a-f]{32}$/i.test(k)){ sgMsg = tx('La clave tiene 32 caracteres: números y letras de la A a la F.'); panelPantalla(); return; }
  sgMsg = tx('Comprobando la clave…'); panelPantalla(); const r = await window.launcher.cuadroClave(k).catch(() => 'red'); sgMsg = r==='si' ? '' : r==='no' ? tx('SteamGridDB rechazó la clave. Comprueba que esté completa.') : tx('No hay conexión con SteamGridDB.'); if (r==='si'){ sgdb = true; otrosCuadros(); } if ($('sgkey') && r==='si') $('sgkey').value = ''; panelPantalla();
}
