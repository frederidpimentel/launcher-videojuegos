'use strict';
/* Sesión de la tienda de Steam. La clave de la API solo sirve para leer; para cambiar la lista de deseos hace falta la sesión de la cuenta.
   El usuario la inicia en la página oficial de Steam, dentro de una ventana aparte. El launcher no lee ni guarda la contraseña: solo usa
   la sesión que Steam deja en esa ventana, igual que un navegador. */
const TIENDA = 'https://store.steampowered.com/', LOGIN = 'https://login.steampowered.com/';
const DE_STEAM = /^https:\/\/([\w-]+\.)*(steampowered\.com|steamcommunity\.com)(\/|$)/;

function crearSesion({ ses, BrowserWindow, externo = () => {}, padre = () => null, base = '' }){
  const real = u => base ? base + '/' + u.slice(8) : u, permitida = u => DE_STEAM.test(u) || (!!base && u.startsWith(base + '/'));
  ses.setPermissionRequestHandler((_w, _p, f) => f(false)); let ventana = null;
  async function galleta(n){ return (await ses.cookies.get({ url: real(TIENDA), name: n }))[0] || null; }
  /* Cuenta de la sesión y si sigue vigente. El valor es «id||credencial», y la credencial lleva su caducidad. */
  async function leer(){
    const c = await galleta('steamLoginSecure'); if (!c) return null;
    const v = decodeURIComponent(c.value), id = (v.match(/^(\d{17})\|\|/) || [])[1]; if (!id) return null;
    let vence = Infinity; try { vence = JSON.parse(Buffer.from(v.split('||')[1].split('.')[1], 'base64url')).exp * 1000 || Infinity; } catch { /* sin fecha */ }
    return { id, vigente: vence - 60000 > Date.now() };
  }
  /* Steam renueva la sesión cada día con esta dirección, la misma que usa su web */
  async function renovar(){ try { await ses.fetch(real(LOGIN + 'jwt/refresh?redir=' + encodeURIComponent(TIENDA)), { credentials: 'include', signal: AbortSignal.timeout(12000) }); } catch { /* sin conexión */ } }
  async function activa(){ let s = await leer(); if (s && s.vigente) return s; const [r] = await ses.cookies.get({ name: 'steamRefresh_steam' }); if (!s && !r) return null; await renovar(); s = await leer(); return s && s.vigente ? s : null; }

  function entrar(esperado){
    if (ventana){ ventana.focus(); return Promise.resolve({ ok: false, error: 'abierta' }); }
    return new Promise(fin => {
      const w = ventana = new BrowserWindow({ parent: padre() || undefined, modal: false, width: 960, height: 760, title: 'Iniciar sesión en Steam', backgroundColor: '#171a21', autoHideMenuBar: true, webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false } });
      let hecho = false; const cerrar = r => { if (hecho) return; hecho = true; clearInterval(reloj); ventana = null; if (!w.isDestroyed()) w.destroy(); fin(r); };
      const mirar = async () => { const s = await leer().catch(() => null); if (hecho || !s || !s.vigente) return; if (esperado && s.id !== esperado){ await salir(); return cerrar({ ok: false, error: 'otra' }); } cerrar({ ok: true }); };
      const reloj = setInterval(mirar, 700);
      /* El título muestra siempre en qué sitio se está escribiendo */
      w.on('page-title-updated', e => { e.preventDefault(); let h = ''; try { h = new URL(w.webContents.getURL()).host; } catch { /* página en blanco */ } w.setTitle(`Iniciar sesión en Steam · ${h}`); });
      const guardia = (e, u) => { if (!permitida(u)){ e.preventDefault(); externo(u); } };
      w.webContents.on('will-navigate', guardia); w.webContents.on('will-redirect', guardia);
      w.webContents.setWindowOpenHandler(({ url }) => { if (permitida(url)) w.loadURL(url); else externo(url); return { action: 'deny' }; });
      w.webContents.on('did-fail-load', (_e, c, _d, _u, principal) => { if (principal && c !== -3) cerrar({ ok: false, error: 'red' }); });
      w.on('closed', () => cerrar({ ok: false, error: 'cancelado' }));
      w.loadURL(real(TIENDA + 'login/?redir=&redir_ssl=1')).catch(() => {});
    });
  }
  /* Añade o quita un juego de la lista de deseos, con la misma petición que hace el botón de la tienda */
  async function deseo(id, poner){
    const s = await activa(); if (!s) return { ok: false, error: 'sesion' };
    let c = await galleta('sessionid');
    if (!c){ const v = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''); await ses.cookies.set({ url: real(TIENDA), name: 'sessionid', value: v, secure: !base }); c = { value: v }; }
    let r; try { r = await ses.fetch(real(`${TIENDA}api/${poner ? 'addtowishlist' : 'removefromwishlist'}`), { method: 'POST', credentials: 'include', signal: AbortSignal.timeout(12000), headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8', 'x-requested-with': 'XMLHttpRequest' }, body: new URLSearchParams({ sessionid: c.value, appid: String(id) }).toString() }); } catch { return { ok: false, error: 'red' }; }
    if (r.status === 401 || r.status === 403) return { ok: false, error: 'sesion' };
    let j = null; try { j = await r.json(); } catch { /* Steam respondió con una página */ }
    return j && (j.success === true || j.success === 1) ? { ok: true } : { ok: false, error: 'rechazo' };
  }
  async function salir(){ await ses.clearStorageData(); await ses.cookies.flushStore(); }
  return { leer, activa, entrar, deseo, salir };
}
module.exports = { crearSesion };
