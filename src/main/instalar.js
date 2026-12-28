'use strict';
/* Instalación desde el propio launcher. Steam no ofrece una orden para instalar sin su ventana; lo que se hace es dejarle el mismo
   apunte que él crea al empezar una descarga (appmanifest «actualización pendiente») y Steam descarga el juego con normalidad.
   Es lo único que el launcher escribe en las carpetas de Steam. Nunca pisa un apunte existente y, si Steam no lo acepta, lo retira.
   Para cancelar una descarga sin terminar se hace lo contrario: con Steam cerrado se borran ese apunte y lo descargado a medias. */
const idioma = require('./idioma'), { tx } = idioma;
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { soltar } = require('./proceso');
const { appinfo, paraInstalar } = require('./kvbin');
const { parseVdf, dig, isObj } = require('./vdf');
const pausa = ms => new Promise(r => setTimeout(r, ms));
const existe = f => { try { fs.accessSync(f); return true; } catch { return false; } };

/* ===== Proceso de Steam ===== */
function procesos(){
  let l = []; try { l = fs.readdirSync('/proc').filter(x => /^\d+$/.test(x)); } catch { return []; }
  return l;
}
const vivo = () => procesos().some(p => { try { return path.basename(fs.readlinkSync(`/proc/${p}/exe`)) === 'steam'; } catch { return false; } });
/* Steam lanza los juegos con «reaper SteamLaunch AppId=…» */
const jugando = () => procesos().some(p => { try { return /\0SteamLaunch\0AppId=\d+/.test(fs.readFileSync(`/proc/${p}/cmdline`, 'latin1')); } catch { return false; } });
function orden(root){
  if (/\/com\.valvesoftware\.Steam\//.test(root)) return ['flatpak', 'run', 'com.valvesoftware.Steam'];
  if (/\/snap\/steam\//.test(root)) return ['snap', 'run', 'steam'];
  for (const d of [...(process.env.PATH || '').split(':'), '/usr/games', '/usr/bin']) if (d && existe(path.join(d, 'steam'))) return [path.join(d, 'steam')];
  return [path.join(root, 'steam.sh')];
}
const correr = (cmd, ...a) => soltar([...cmd, ...a]);
async function hasta(f, ms, paso = 400){ const t = Date.now(); while (Date.now() - t < ms){ if (f()) return true; await pausa(paso); } return f(); }

/* ===== Carpetas ===== */
function carpetas(dirs){
  return dirs.map(d => {
    let s; try { fs.accessSync(d, fs.constants.W_OK); s = fs.statfsSync(d); } catch { return null; }
    let m = d; try { const dev = fs.statSync(d).dev; while (m !== '/' && fs.statSync(path.dirname(m)).dev === dev) m = path.dirname(m); } catch { m = '/'; }
    const casa = m === '/' || m === '/home' || (process.env.HOME || '').startsWith(m + '/');
    return { dir: d, nombre: casa ? `${tx('Unidad local')} (${m})` : `${path.basename(m)} (${m})`, libre: s.bavail * s.bsize, total: s.blocks * s.bsize };
  }).filter(Boolean).map((c, _i, l) => l.filter(x => x.nombre === c.nombre).length > 1 ? { ...c, nombre: `${c.nombre} · ${path.basename(path.dirname(c.dir))}` } : c);
}
/* Un juego de Windows necesita que Proton ya esté instalado: si no, Steam falla al empezar */
function herramienta(root, id){
  let v = null; try { v = parseVdf(fs.readFileSync(path.join(root, 'config/config.vdf'), 'utf8')); } catch { /* sin configuración */ }
  const m = dig(v, 'installconfigstore', 'software', 'valve', 'steam', 'compattoolmapping') || {}, n = k => isObj(m[k]) ? String(m[k].name || '') : '';
  return { propia: n(id), general: n('0') };
}
function protonListo(root, dirs, tool){
  const hay = []; for (const d of dirs) try { for (const f of fs.readdirSync(d)) if (/^appmanifest_\d+\.acf$/.test(f)){ const a = dig(parseVdf(fs.readFileSync(path.join(d, f), 'utf8')), 'appstate') || {}; if (+a.stateflags & 4) hay.push(String(a.name || '')); } } catch { /* disco desconectado */ }
  if (!hay.some(n => /^Steam Linux Runtime/i.test(n))) return false;
  if (!tool) return hay.some(n => /^Proton\b/i.test(n));
  if (/^proton_experimental/.test(tool)) return hay.includes('Proton Experimental');
  if (/^proton_hotfix/.test(tool)) return hay.includes('Proton Hotfix');
  const v = tool.match(/^proton_(\d+)/); if (v){ const t = v[1].length === 1 || +v[1] < 30 ? v[1] : v[1][0] + '.' + v[1].slice(1); return hay.some(n => n === 'Proton ' + t || n.startsWith(`Proton ${t}.`) || n.startsWith(`Proton ${t}-`)); }
  return existe(path.join(root, 'compatibilitytools.d', tool)) || existe(path.join('/usr/share/steam/compatibilitytools.d', tool));
}

/* ===== Accesos directos, como los que crea Steam ===== */
const limpioD = t => t.replace(/[\r\n\\]/g, ' ').trim();
const nombreAtajo = n => (limpioD(n).replace(/[/\0]/g, '-').replace(/^\.+/, '') || 'Juego') + '.desktop';
function crearAtajos({ id, nombre, cmd, icono, escritorio, menu }){
  const t = `[Desktop Entry]\nName=${limpioD(nombre)}\nComment=${tx('Jugar en Steam')}\nExec=${cmd.map(c => /\s/.test(c) ? `"${c}"` : c).join(' ')} steam://rungameid/${id}\nIcon=${icono || 'steam'}\nTerminal=false\nType=Application\nCategories=Game;\n`, hechos = [];
  for (const d of [escritorio, menu]){ if (!d) continue; const f = path.join(d, nombreAtajo(nombre));
    try { fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(f, t, { mode: 0o755, flag: 'wx' }); hechos.push(f); if (d === escritorio) spawn('gio', ['set', f, 'metadata::trusted', 'true'], { stdio: 'ignore' }).on('error', () => {}); } catch { /* ya existía */ } }
  return hechos;
}

const q = s => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
const apunte = (id, nombre, dir, lengua = idioma.id) => `"AppState"\n{\n\t"appid"\t\t"${id}"\n\t"Universe"\t\t"1"\n\t"name"\t\t"${q(nombre)}"\n\t"StateFlags"\t\t"1026"\n\t"installdir"\t\t"${q(dir)}"\n\t"LastUpdated"\t\t"0"\n\t"SizeOnDisk"\t\t"0"\n\t"buildid"\t\t"0"\n\t"AutoUpdateBehavior"\t\t"0"\n\t"AllowOtherDownloadsWhileRunning"\t\t"0"\n\t"ScheduledAutoUpdate"\t\t"0"\n\t"UserConfig"\n\t{\n\t\t"language"\t\t"${lengua}"\n\t}\n}\n`;
/* Quita una carpeta solo si dentro no hay ningún archivo */
function quitarVacia(d){
  let l; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
  for (const e of l) if (e.isDirectory()) quitarVacia(path.join(d, e.name));
  try { fs.rmdirSync(d); } catch { /* tiene archivos: se deja como está */ }
}

/* tiempos: se acortan en las pruebas */
function crearInstalador({ lib, avisar = () => {}, anotar = () => {}, tiempos = {}, sistema = { vivo, jugando, orden, correr } }){
  const T = { abierto: 9000, cierre: 60000, arranque: 150000, firme: 12000, ...tiempos }; let ocupado = '', parar = false;
  function preparar(id, licencia = false){
    const l = lib(), g = l.games.find(x => x.id === id), fallos = [], info = l.root ? appinfo(l.root, id, x => fallos.push(x)) : null, h = l.root ? herramienta(l.root, id) : {};
    const b = info && paraInstalar(info, !!h.propia), cs = carpetas(l.dirs || []).map(({ dir, ...c }, i) => ({ i, ...c }));
    /* Motivos por los que hay que pasar por la ventana de Steam */
    const motivo = !b || !b.dir || /[/\\\0]|^\.+$/.test(b.dir) || !cs.length ? 'datos' : b.licencia && !licencia ? 'licencia' : b.usa === 'windows' && !protonListo(l.root, l.dirs, h.propia || h.general) ? 'proton' : '';
    if (motivo) anotar(`instalar ${id}: ${motivo}${motivo === 'datos' ? ` (${fallos.join('; ') || (b ? 'sin carpeta válida' : 'datos incompletos')})` : ''}`);
    return { id, tam: b ? b.tam : 0, bajada: b ? b.bajada : 0, proton: !!b && b.usa === 'windows', carpetas: cs, motivo, yaEsta: !!g, abierto: sistema.vivo() };
  }
  /* Señales de que Steam ha hecho suya la instalación: la carpeta de descarga, su registro o el apunte completado */
  const tamLog = root => { try { return fs.statSync(path.join(root, 'logs/content_log.txt')).size; } catch { return 0; } };
  function enRegistro(root, id, desde){
    try { const f = path.join(root, 'logs/content_log.txt'), t = fs.statSync(f).size, i = t < desde ? 0 : desde; if (t === i) return false;
      const h = fs.openSync(f, 'r'), b = Buffer.alloc(Math.min(t - i, 4e6)); try { fs.readSync(h, b, 0, b.length, i); } finally { fs.closeSync(h); } return new RegExp(`AppID ${id} (state|update|scheduler)`).test(b.toString('latin1')); } catch { return false; }
  }
  function mirar(f, d, id, root, desde){
    if (existe(path.join(d, 'downloading', id)) || enRegistro(root, id, desde)) return true;
    try { const a = dig(parseVdf(fs.readFileSync(f, 'utf8')), 'appstate') || {}; return !!(+a.stateflags & 4) || +a.bytestodownload > 0 || +a.sizeondisk > 0; } catch { return false; }
  }
  /* Retira el apunte solo si Steam no ha llegado a descargar nada */
  function retirar(f, d, id){ try { const a = dig(parseVdf(fs.readFileSync(f, 'utf8')), 'appstate') || {}; if ((+a.stateflags & 4) || +a.bytesdownloaded > 0 || existe(path.join(d, 'downloading', id))) return false; fs.unlinkSync(f); return true; } catch { return false; } }
  async function instalar(id, { carpeta = 0, nombre = '', licencia = false } = {}){
    if (ocupado) return { ok: false, error: 'ocupado' };
    const p = preparar(id, licencia); if (p.yaEsta) return { ok: false, error: 'ya' }; if (p.motivo) return { ok: false, error: p.motivo };
    const l = lib(), c = p.carpetas[carpeta], d = c && carpetas(l.dirs)[carpeta].dir; if (!d) return { ok: false, error: 'datos' };
    if (p.tam && p.tam > c.libre) return { ok: false, error: 'espacio' };
    if (sistema.jugando()) return { ok: false, error: 'jugando' };
    if (existe(path.join(d, 'downloading', id))) return { ok: false, error: 'steam' };      /* restos de otra descarga: que decida Steam */
    ocupado = id; parar = false; anotar(`instalar ${id}: empieza (Steam ${sistema.vivo() ? 'abierto' : 'cerrado'}${p.proton ? ', con Proton' : ''})`); const f = path.join(d, `appmanifest_${id}.acf`), b = paraInstalar(appinfo(l.root, id), p.proton), cmd = sistema.orden(l.root);
    try {
      try { fs.writeFileSync(f, apunte(id, b.nombre || nombre, b.dir, b.idioma), { flag: 'wx', mode: 0o644 }); } catch { return { ok: false, error: 'disco' }; }
      const desde = tamLog(l.root), listo = () => parar || mirar(f, d, id, l.root, desde); avisar(id, 'pidiendo');
      const estaba = sistema.vivo(); let bien = estaba && await hasta(listo, T.abierto);
      if (!bien){
        if (estaba){                                             /* Steam solo lee estos apuntes al arrancar */
          avisar(id, 'reiniciando'); if (sistema.jugando()){ retirar(f, d, id); return { ok: false, error: 'jugando' }; }
          await sistema.correr(cmd, '-shutdown'); if (!await hasta(() => !sistema.vivo(), T.cierre)){ retirar(f, d, id); return { ok: false, error: 'steam' }; }
        } else avisar(id, 'abriendo');
        if (parar) return { ok: false, error: 'cancelado' };
        await sistema.correr(cmd, '-silent'); bien = await hasta(listo, T.arranque / 2);
        /* Steam ha leído el apunte pero no arranca la cola: al abrir su lista de descargas la revisa */
        if (!bien && sistema.vivo()){ anotar(`instalar ${id}: Steam no empieza; se le pide revisar la cola`); await sistema.correr(cmd, 'steam://open/downloads'); }
        if (!bien) bien = await hasta(listo, T.arranque / 2);
      }
      /* Se comprueba que Steam sigue en pie: con un apunte que no entiende, se cierra a los pocos segundos */
      if (bien){ const t = Date.now(); while (Date.now() - t < T.firme && !parar){ await pausa(Math.min(500, T.firme)); if (!sistema.vivo()){ bien = false; break; } } }
      if (parar) return { ok: false, error: 'cancelado' };
      anotar(`instalar ${id}: ${bien ? 'Steam lo está descargando' : 'Steam no lo aceptó'}`); if (bien) return { ok: true };
      if (!sistema.vivo()){ try { fs.rmSync(path.join(d, 'downloading', id), { recursive: true, force: true }); } catch { /* nada que borrar */ } }
      retirar(f, d, id); return { ok: false, error: 'steam' };
    } finally { ocupado = ''; avisar(id, ''); }
  }
  /* Cancela una primera instalación sin terminar. Nunca toca un juego completo ni borra archivos que no sean de esa descarga */
  async function cancelar(id){
    if (ocupado && ocupado !== id) return { ok: false, error: 'ocupado' };
    if (ocupado === id){ parar = true; if (!await hasta(() => !ocupado, T.cierre + T.firme, 100)) return { ok: false, error: 'ocupado' }; }
    const l = lib(), g = l.games.find(x => x.id === id), d = g ? g.dir : (carpetas(l.dirs || []).find(c => existe(path.join(c.dir, `appmanifest_${id}.acf`))) || {}).dir; if (!d) return { ok: true };
    const f = path.join(d, `appmanifest_${id}.acf`), leer = () => { try { return dig(parseVdf(fs.readFileSync(f, 'utf8')), 'appstate') || {}; } catch { return null; } };
    let a = leer(); if (!a) return { ok: true }; if (+a.stateflags & 4) return { ok: false, error: 'completo' }; if (sistema.jugando()) return { ok: false, error: 'jugandoC' };
    ocupado = id; const cmd = sistema.orden(l.root), estaba = sistema.vivo(); anotar(`cancelar ${id}: empieza (Steam ${estaba ? 'abierto' : 'cerrado'})`); avisar(id, 'cancelando');
    try {
      if (estaba){ await sistema.correr(cmd, '-shutdown'); if (!await hasta(() => !sistema.vivo(), T.cierre)){ anotar(`cancelar ${id}: Steam no se cerró`); return { ok: false, error: 'steamC' }; } }
      a = leer(); let r = { ok: true };
      if (a && +a.stateflags & 4) r = { ok: false, error: 'completo' };      /* terminó justo ahora */
      else {
        try { if (a) fs.unlinkSync(f); } catch { r = { ok: false, error: 'disco' }; }
        if (r.ok){
          const borrar = p => { try { fs.rmSync(p, { recursive: true, force: true }); } catch { /* se queda para Steam */ } }, baja = path.join(d, 'downloading');
          borrar(path.join(baja, id)); borrar(path.join(d, 'temp', id));
          try { for (const x of fs.readdirSync(baja)) if (x.startsWith(`state_${id}_`)) borrar(path.join(baja, x)); } catch { /* sin carpeta de descargas */ }
          const n = a && String(a.installdir || ''); if (n && !/[/\\\0]|^\.+$/.test(n)) quitarVacia(path.join(d, 'common', n));
        }
      }
      if (estaba) await sistema.correr(cmd, '-silent');
      anotar(`cancelar ${id}: ${r.ok ? 'hecho' : r.error}`); return r;
    } finally { ocupado = ''; avisar(id, ''); }
  }
  return { preparar, instalar, cancelar, get ocupado(){ return ocupado; } };
}
module.exports = { vivo, correr, crearInstalador, crearAtajos, protonListo, herramienta, orden, jugando, apunte, nombreAtajo };
