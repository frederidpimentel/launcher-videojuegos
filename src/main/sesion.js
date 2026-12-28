'use strict';
/* Sesión de la tienda de Steam. La clave de la API solo sirve para leer; para cambiar la lista de deseos hace falta la sesión de la cuenta.
   El usuario la inicia en la página oficial de Steam, dentro de una ventana aparte. El launcher no lee ni guarda la contraseña: solo usa
   la sesión que Steam deja en esa ventana, igual que un navegador. */
const TIENDA = 'https://store.steampowered.com/', COMUNIDAD = 'https://steamcommunity.com/', LOGIN = 'https://login.steampowered.com/';
const DE_STEAM = /^https:\/\/([\w-]+\.)*(steampowered\.com|steamcommunity\.com)(\/|$)/;

function crearSesion({ ses, BrowserWindow, externo = () => {}, padre = () => null, base = '' }){
  const real = u => base ? base + '/' + u.slice(8) : u, permitida = u => DE_STEAM.test(u) || (!!base && u.startsWith(base + '/'));
  ses.setPermissionRequestHandler((_w, _p, f) => f(false)); let ventana = null;
  async function galleta(n, sitio = TIENDA){ return (await ses.cookies.get({ url: real(sitio), name: n }))[0] || null; }
  /* Cuenta de la sesión y si sigue vigente. El valor es «id||credencial», y la credencial lleva su caducidad. */
  async function leer(sitio = TIENDA){
    const c = await galleta('steamLoginSecure', sitio); if (!c) return null;
    const v = decodeURIComponent(c.value), id = (v.match(/^(\d{17})\|\|/) || [])[1]; if (!id) return null;
    let vence = Infinity; try { vence = JSON.parse(Buffer.from(v.split('||')[1].split('.')[1], 'base64url')).exp * 1000 || Infinity; } catch { /* sin fecha */ }
    return { id, vigente: vence - 60000 > Date.now() };
  }
  /* Steam renueva la sesión cada día con esta dirección, la misma que usa su web */
  async function renovar(sitio = TIENDA){ try { await ses.fetch(real(LOGIN + 'jwt/refresh?redir=' + encodeURIComponent(sitio)), { credentials: 'include', signal: AbortSignal.timeout(12000) }); } catch { /* sin conexión */ } }
  async function activa(){ let s = await leer(); if (s && s.vigente) return s; const [r] = await ses.cookies.get({ name: 'steamRefresh_steam' }); if (!s && !r) return null; await renovar(); s = await leer(); return s && s.vigente ? s : null; }

  function entrar(esperado){
    if (ventana){ ventana.focus(); return Promise.resolve({ ok: false, error: 'abierta' }); }
    return new Promise(fin => {
      const w = ventana = new BrowserWindow({ parent: padre() || undefined, modal: false, width: 960, height: 760, title: tx('Iniciar sesión en Steam'), backgroundColor: '#171a21', autoHideMenuBar: true, webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false } });
      let hecho = false; const cerrar = r => { if (hecho) return; hecho = true; clearInterval(reloj); ventana = null; if (!w.isDestroyed()) w.destroy(); fin(r); };
      const mirar = async () => { const s = await leer().catch(() => null); if (hecho || !s || !s.vigente) return; if (esperado && s.id !== esperado){ await salir(); return cerrar({ ok: false, error: 'otra' }); } cerrar({ ok: true }); };
      const reloj = setInterval(mirar, 700);
      /* El título muestra siempre en qué sitio se está escribiendo */
      w.on('page-title-updated', e => { e.preventDefault(); let h = ''; try { h = new URL(w.webContents.getURL()).host; } catch { /* página en blanco */ } w.setTitle(`${tx('Iniciar sesión en Steam')} · ${h}`); });
      const guardia = (e, u) => { if (!permitida(u)){ e.preventDefault(); externo(u); } };
      w.webContents.on('will-navigate', guardia); w.webContents.on('will-redirect', guardia);
      w.webContents.setWindowOpenHandler(({ url }) => { if (permitida(url)) w.loadURL(url); else externo(url); return { action: 'deny' }; });
      w.webContents.on('did-fail-load', (_e, c, _d, _u, principal) => { if (principal && c !== -3) cerrar({ ok: false, error: 'red' }); });
      w.on('closed', () => cerrar({ ok: false, error: 'cancelado' }));
      w.loadURL(real(TIENDA + 'login/?redir=&redir_ssl=1')).catch(() => {});
    });
  }
  const conSesion = () => ({ credentials: 'include', signal: AbortSignal.timeout(15000) });
  async function sessionid(sitio = TIENDA){
    let c = await galleta('sessionid', sitio);
    if (!c){ const v = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''); await ses.cookies.set({ url: real(sitio), name: 'sessionid', value: v, secure: !base }); c = { value: v }; }
    return c.value;
  }
  /* Credenciales de corta duración que acepta la API para la cuenta de la sesión. La primera es la de la propia sesión; Steam también las
     daba en una dirección de la tienda, que desde diciembre de 2026 responde a veces con una página en vez de con datos */
  const CREDENCIALES = [
    async () => { const c = await galleta('steamLoginSecure'); return c ? decodeURIComponent(c.value).split('||')[1] || '' : ''; },
    async () => { const r = await ses.fetch(real(TIENDA + 'pointssummary/ajaxgetasyncconfig'), conSesion()); return ((await r.json()).data || {}).webapi_token || ''; }
  ];
  /* Juegos que presta el grupo familiar. Las credenciales no se guardan ni salen de esta función, tampoco en los errores.
     anotar(texto) recibe solo el paso que falló y su código. Devuelve { ok, grupo, l } */
  async function familia(yo, anotar = () => {}){
    if (!await activa()) return { ok: false, error: 'sesion' };
    let fallo = '';
    for (const [n, dar] of CREDENCIALES.entries()){
      let t = '', donde = 'credencial'; try { t = await dar(); } catch { /* la siguiente */ } if (!t){ anotar(`credencial ${n + 1}: no disponible`); continue; }
      const pedir = async (paso, q) => {
        donde = paso; const x = new URL(`https://api.steampowered.com/IFamilyGroupsService/${paso}/v1/`); for (const [k, v] of Object.entries({ access_token: t, ...q })) x.searchParams.set(k, v);
        const r = await ses.fetch(real(x.toString()), conSesion()); if (!r.ok) throw new Error(String(r.status)); return (await r.json()).response || {};
      };
      try {
        const g = await pedir('GetFamilyGroupForUser', { steamid: yo }); if (!g.family_groupid || g.family_groupid === '0' || g.is_not_member_of_any_group) return { ok: true, grupo: false, l: [] };
        const l = (await pedir('GetSharedLibraryApps', { family_groupid: g.family_groupid, include_own: 'true', include_excluded: 'false', include_free: 'false', language: idioma.id })).apps || [];
        return { ok: true, grupo: true, l: l.filter(a => /^\d{1,10}$/.test(String(a.appid)) && a.name && !(a.owner_steamids || []).map(String).includes(yo) && !a.exclude_reason && (!a.app_type || a.app_type === 1))
          .map(a => ({ id: String(a.appid), name: String(a.name).replace(/[<>]/g, '').trim(), minutes: +a.rt_playtime || 0, last: +a.rt_last_played > 86400 ? +a.rt_last_played : 0, added: (+a.rt_time_acquired || 0) * 1000 })) };
      } catch (e){ const c = /^\d{3}$/.test(e.message) ? e.message : e.name === 'TimeoutError' ? 'sin respuesta' : e instanceof SyntaxError ? 'respuesta no válida' : 'sin conexión'; anotar(`credencial ${n + 1}: ${donde}: ${c}`); fallo = /^40[13]$/.test(c) ? 'permiso' : 'red'; }
    }
    return { ok: false, error: fallo || 'red' };
  }
  /* Pide algo a la API de Steam en nombre de la cuenta de la sesión. La credencial no se guarda ni sale de aquí, tampoco en los errores */
  async function llamar(metodo, q = {}, post = false){
    if (!await activa()) return { ok: false, error: 'sesion' };
    let fallo = { ok: false, error: 'red' };
    for (const dar of CREDENCIALES){
      let t = ''; try { t = await dar(); } catch { /* la siguiente */ } if (!t) continue;
      const x = new URL(`https://api.steampowered.com/${metodo}/v1/`), cuerpo = JSON.stringify(q); x.searchParams.set('access_token', t); if (!post) x.searchParams.set('input_json', cuerpo);
      try {
        const r = await ses.fetch(real(x.toString()), { ...conSesion(), ...(post ? { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: new URLSearchParams({ input_json: cuerpo }).toString() } : {}) }), e = +(r.headers.get('x-eresult') || 1);
        if (r.status === 401 || r.status === 403){ fallo = { ok: false, error: 'sesion', codigo: String(r.status) }; continue; } if (!r.ok || e !== 1){ fallo = { ok: false, error: r.status >= 500 ? 'red' : 'rechazo', codigo: `${r.status}/${e}` }; if (e === 15 || e === 5) continue; return fallo; }
        return { ok: true, v: (await r.json()).response || {} };
      } catch { fallo = { ok: false, error: 'red' }; }
    }
    return fallo;
  }
  /* País de la tienda, para que los precios sean los de la cuenta */
  async function pais(){ const c = await galleta('steamCountry').catch(() => null), m = c && decodeURIComponent(c.value).match(/^([A-Z]{2})\b/); return m ? m[1] : 'US'; }
  /* Todo lo que tiene la cuenta, DLC incluidos, como lo lee la web de la tienda para marcar «En la biblioteca». null: no se sabe */
  let mias = null, miasT = 0;
  async function propias(forzar = false){
    if (!forzar && mias && Date.now() - miasT < 5 * 6e4) return mias; if (!await activa()) return null;
    try { const j = await (await ses.fetch(real(`${TIENDA}dynamicstore/userdata/?v=${Date.now()}`), { ...conSesion(), cache: 'no-store' })).json(), l = (j.rgOwnedApps || []).map(String); if (!l.length) return null; mias = new Set(l); miasT = Date.now(); return mias; } catch { return null; }
  }
  /* Guarda el orden de la lista de deseos, como al arrastrar un juego en la web de Steam. ids: del primero al último */
  async function ordenar(ids){
    const s = await activa(); if (!s) return { ok: false, error: 'sesion' }; await sessionid();
    let r; try { r = await ses.fetch(real(TIENDA + 'wishlist/action'), { ...conSesion(), method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8', 'x-valve-request-type': 'mutationAction' }, body: JSON.stringify({ m: 'Reorder', mp: [ids.map((id, i) => ({ appid: +id, priority: i + 1 }))] }) }); } catch { return { ok: false, error: 'red' }; }
    if (r.status === 401 || r.status === 403) return { ok: false, error: 'sesion' };
    let j = null; try { j = await r.json(); } catch { /* Steam respondió con una página */ }
    return j && j.data && j.data.result === 1 ? { ok: true } : { ok: false, error: 'rechazo' };
  }
  /* Añade o quita un juego de la lista de deseos, con la misma petición que hace el botón de la tienda */
  async function deseo(id, poner){
    const s = await activa(); if (!s) return { ok: false, error: 'sesion' };
    const sid = await sessionid();
    let r; try { r = await ses.fetch(real(`${TIENDA}api/${poner ? 'addtowishlist' : 'removefromwishlist'}`), { method: 'POST', credentials: 'include', signal: AbortSignal.timeout(12000), headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8', 'x-requested-with': 'XMLHttpRequest' }, body: new URLSearchParams({ sessionid: sid, appid: String(id) }).toString() }); } catch { return { ok: false, error: 'red' }; }
    if (r.status === 401 || r.status === 403) return { ok: false, error: 'sesion' };
    let j = null; try { j = await r.json(); } catch { /* Steam respondió con una página */ }
    return j && (j.success === true || j.success === 1) ? { ok: true } : { ok: false, error: 'rechazo' };
  }
  /* Cambia la foto de perfil con la misma petición que hace la página «Editar perfil» de Steam. b: JPEG. Devuelve { ok, foto } o { ok:false, error, texto } */
  async function avatar(b){
    if (!await activa()) return { ok: false, error: 'sesion' }; let s = await leer(COMUNIDAD); if (!s || !s.vigente){ await renovar(COMUNIDAD); s = await leer(COMUNIDAD); } if (!s || !s.vigente) return { ok: false, error: 'sesion' };
    const f = new FormData(); for (const [k, v] of Object.entries({ MAX_FILE_SIZE: String(b.length), type: 'player_avatar_image', sId: s.id, sessionid: await sessionid(COMUNIDAD), doSub: '1', json: '1' })) f.append(k, v); f.append('avatar', new Blob([b], { type: 'image/jpeg' }), 'avatar.jpg');
    let r; try { r = await ses.fetch(real(COMUNIDAD + 'actions/FileUploader/'), { method: 'POST', credentials: 'include', signal: AbortSignal.timeout(40000), body: f }); } catch { return { ok: false, error: 'red' }; }
    if (r.status === 401 || r.status === 403) return { ok: false, error: 'sesion' };
    let j = null; try { j = await r.json(); } catch { /* Steam respondió con una página: la sesión no vale */ return { ok: false, error: r.ok ? 'sesion' : 'rechazo' }; }
    if (!j || !j.success) return { ok: false, error: 'rechazo', texto: String((j && j.message) || '').replace(/<[^>]*>/g, ' ').slice(0, 200) }; const u = String((j.images || {}).full || (j.images || {})['0'] || ''), m = (String(j.hash || '') + ' ' + u).match(/[0-9a-f]{40}/); return { ok: true, foto: m ? m[0] : '' };
  }
  async function salir(){ mias = null; await ses.clearStorageData(); await ses.cookies.flushStore(); }
  return { leer, activa, entrar, deseo, familia, ordenar, avatar, salir, llamar, pais, propias };
}
module.exports = { crearSesion };
