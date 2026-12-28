'use strict';
/* Idioma y mando de los juegos. Todo se cambia con Steam cerrado, solo si el usuario lo confirma, y tocando nada más que esto:
   - registry.vdf: «language», el idioma de Steam.
   - appmanifest_<id>.acf de cada juego instalado: «language», el idioma con el que se lo pide a Steam.
   - localconfig.vdf de la cuenta: «UseSteamControllerConfig» de cada juego, que es su opción «Steam Input» (0 no, 1 lo que diga Steam, 2 sí).
   Antes se guarda una copia de cada archivo en la carpeta del launcher. */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { parseVdf, dig, isObj, ponerVdf } = require('./vdf'), { appinfo } = require('./kvbin'), { HERMANO, existe } = require('./idioma');
const pausa = ms => new Promise(r => setTimeout(r, ms)), lee = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const REG = ['Registry', 'HKCU', 'Software', 'Valve', 'Steam'];
function registroDe(root, home = os.homedir()){
  const l = /\/\.var\/app\/com\.valvesoftware\.Steam\//.test(root) ? ['.var/app/com.valvesoftware.Steam/.steam'] : /\/snap\/steam\//.test(root) ? ['snap/steam/common/.steam'] : ['.steam'];
  return path.join(home, l[0], 'registry.vdf');
}
/* Idiomas que ofrece un juego y los que ocupan archivos propios */
function idiomasDe(info){
  const c = (info && info.common) || {}, d = Object.values((info && info.depots) || {}).map(x => isObj(x) && isObj(x.config) && x.config.language).filter(Boolean);
  const l = Object.entries(isObj(c.supported_languages) ? c.supported_languages : {}).filter(([, v]) => !isObj(v) || String(v.supported) !== 'false').map(([k]) => k).concat(Object.entries(isObj(c.languages) ? c.languages : {}).filter(([, v]) => +v).map(([k]) => k));
  return { hay: [...new Set(l.concat(d).map(x => String(x).toLowerCase()))], aparte: new Set(d.map(x => String(x).toLowerCase())) };
}
/* El que le toca: el elegido, su otra variante, el inglés o el primero que tenga. Sin datos del juego, el elegido */
const mejor = (quiero, hay) => !hay.length || hay.includes(quiero) ? quiero : hay.includes(HERMANO[quiero]) ? HERMANO[quiero] : hay.includes('english') ? 'english' : hay[0];
/* El apunte del juego con el idioma puesto. Si ese idioma ocupa archivos propios, se deja dicho que hay que actualizar, para que Steam los descargue */
function cambiarApunte(t, id, idioma, aparte = new Set()){
  const a = dig(parseVdf(t), 'appstate'); if (!isObj(a) || a.appid !== String(id)) return null; const antes = dig(a, 'mountedconfig', 'language') || dig(a, 'userconfig', 'language') || '', baja = idioma !== antes && (aparte.has(idioma) || aparte.has(antes));
  let n = ponerVdf(t, ['AppState', 'UserConfig'], 'language', idioma); if (n && !baja && isObj(a.mountedconfig)) n = ponerVdf(n, ['AppState', 'MountedConfig'], 'language', idioma);
  if (n && baja && (+a.stateflags & 4)) n = ponerVdf(n, ['AppState'], 'StateFlags', String(+a.stateflags | 2));
  const b = n && dig(parseVdf(n), 'appstate'); return b && dig(b, 'userconfig', 'language') === idioma && b.appid === a.appid && b.installdir === a.installdir ? n : null;
}
function crearConfigurador({ lib, archivoLocal, sistema, copias, anotar = () => {}, home = os.homedir(), espera = 60000 }){
  const manifiestos = () => { const o = {}; for (const d of lib().dirs || []) try { for (const f of fs.readdirSync(d)){ const m = f.match(/^appmanifest_(\d+)\.acf$/); if (m) o[m[1]] = path.join(d, f); } } catch { /* disco desconectado */ } return o; };
  const steam = () => { const v = lib().root ? dig(parseVdf(lee(registroDe(lib().root, home)) || ''), ...REG.map(x => x.toLowerCase()), 'language') : ''; return typeof v === 'string' ? v : ''; };
  const infoDe = id => { try { return idiomasDe(appinfo(lib().root, id)); } catch { return { hay: [], aparte: new Set() }; } };
  const mandoDe = (v, id) => { const x = dig(v, 'userlocalconfigstore', 'apps', id, 'usesteamcontrollerconfig'); return x === '0' || x === '2' ? x : '1'; };
  /* Cómo está un juego ahora */
  function juego(id){ const f = manifiestos()[id], t = f && lee(f); if (!t) return null; const i = infoDe(id); return { idioma: dig(parseVdf(t), 'appstate', 'userconfig', 'language') || '', hay: i.hay.filter(existe), mando: mandoDe(parseVdf(lee(archivoLocal()) || ''), id) }; }
  function escribir(f, t){
    const c = path.join(copias, path.basename(f) + '.copia'); fs.mkdirSync(copias, { recursive: true }); fs.copyFileSync(f, c);
    const m = fs.statSync(f).mode; fs.writeFileSync(f + '.nuevo-launcher', t, { mode: m }); fs.renameSync(f + '.nuevo-launcher', f);
  }
  /* o: { idioma, mando } para todo, o { juegos: { id: { idioma, mando } } } para uno. Solo se llama con Steam cerrado */
  function aplicar({ idioma = '', mando = false, juegos = {} }){
    const r = { juegos: 0, bajan: 0, mandos: 0, fallos: 0 }, mf = manifiestos(), ids = lib().games.filter(g => mf[g.id]).map(g => g.id);
    const intento = (que, f) => { try { return f(); } catch (e){ r.fallos++; anotar(`${que}: ${e.code || e.message}`); return false; } };
    if (idioma) intento('idioma de Steam', () => {
      const f = registroDe(lib().root, home), t = lee(f); if (t === null || steam() === idioma) return; let n = ponerVdf(t, REG, 'language', idioma);
      for (const [k, x] of Object.entries(dig(parseVdf(t), 'registry', 'hkcu', 'software', 'valve') || {})) if (n && k !== 'steam' && isObj(x) && typeof x.language === 'string') n = ponerVdf(n, [...REG.slice(0, 4), k], 'language', idioma);      /* Steam lo repite en un bloque de al lado */
      if (!n) throw new Error('formato'); escribir(f, n);
    });
    for (const id of idioma ? ids : Object.keys(juegos).filter(x => mf[x] && juegos[x].idioma)) intento(`idioma de ${id}`, () => {
      const t = lee(mf[id]), i = infoDe(id), q = juegos[id] && juegos[id].idioma || mejor(idioma, i.hay), a = dig(parseVdf(t), 'appstate') || {}; if (dig(a, 'userconfig', 'language') === q) return;
      const n = cambiarApunte(t, id, q, i.aparte); if (!n) throw new Error('formato'); escribir(mf[id], n); r.juegos++; if (dig(parseVdf(n), 'appstate', 'stateflags') !== a.stateflags) r.bajan++;
    });
    const pon = mando ? Object.fromEntries(ids.map(id => [id, '2'])) : Object.fromEntries(Object.entries(juegos).filter(([, x]) => /^[012]$/.test(x.mando || '')).map(([id, x]) => [id, x.mando]));
    if (Object.keys(pon).length) intento('Steam Input', () => {
      const f = archivoLocal(), t = lee(f); if (!t || !dig(parseVdf(t), 'userlocalconfigstore')) throw new Error('formato'); let n = t; const v = parseVdf(t);
      for (const [id, x] of Object.entries(pon)){ const y = mandoDe(v, id); if (y === x || (mando && y === '0')) continue; n = ponerVdf(n, ['UserLocalConfigStore', 'apps', id], 'UseSteamControllerConfig', x); if (!n) throw new Error('formato'); r.mandos++; }   /* si lo había desactivado él, se respeta */
      if (n !== t){ if (Object.keys(dig(parseVdf(n), 'userlocalconfigstore')).length < Object.keys(dig(v, 'userlocalconfigstore')).length) throw new Error('formato'); escribir(f, n); }
    });
    anotar(`idioma y mando: ${idioma || '-'}; ${r.juegos} juegos (${r.bajan} con descarga), ${r.mandos} con Steam Input, ${r.fallos} fallos`); return r;
  }
  let va = false;
  async function poner(o){
    if (va) return { ok: false, error: 'ocupado' }; if (!lib().root) return { ok: false, error: 'steam' }; if (sistema.jugando()) return { ok: false, error: 'jugando' }; va = true; const estaba = sistema.vivo(), cmd = sistema.orden(lib().root);
    try {
      if (estaba){ await sistema.correr(cmd, '-shutdown'); const t = Date.now(); while (sistema.vivo()){ if (Date.now() - t > espera) return { ok: false, error: 'steam' }; await pausa(300); } await pausa(Math.min(800, espera)); }
      const r = aplicar(o); if (estaba) await sistema.correr(cmd, '-silent', ...(o.idioma ? ['-language', o.idioma] : [])); return { ok: !r.fallos, error: r.fallos ? 'disco' : '', ...r };
    } finally { va = false; }
  }
  return { steam, juego, poner, aplicar, mejorDe: (id, idioma) => mejor(idioma, infoDe(id).hay) };
}
module.exports = { crearConfigurador, cambiarApunte, idiomasDe, mejor, registroDe };
