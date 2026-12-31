'use strict';
/* Trae al frente la ventana de Steam. GNOME no deja que una aplicación se ponga delante por su cuenta («Steam está preparado»),
   pero sí atiende a wmctrl, que pide activar la ventana como lo haría la barra de tareas. */
const { execFile, spawn } = require('node:child_process');
const pausa = ms => new Promise(r => setTimeout(r, ms));
const correr = (...a) => new Promise(r => execFile('wmctrl', a, { timeout: 3000 }, (e, t) => r(e ? null : String(t))));

/* Ventanas de Steam: [{id, titulo}] o null si no se pueden consultar */
async function lista(){
  const t = await correr('-l', '-x'); if (t === null) return null;
  return t.split('\n').map(x => x.match(/^(0x[0-9a-f]+)\s+(-?\d+)\s+(\S+)\s+\S+\s?(.*)$/i)).filter(m => m && /^(steam|steamwebhelper)\./i.test(m[3])).map(m => ({ id: '0x' + parseInt(m[1], 16).toString(16), titulo: m[4] }))      /* mismo formato que xprop, sin ceros delante */;
}
/* Trae al frente la ventana del launcher */
const propia = titulo => correr('-F', '-a', titulo);
const activar = id => correr('-i', '-a', id);
/* La ventana que interesa: un diálogo o un chat recién abierto, si se espera uno, o la principal */
const elegir = (l, antes, dialogo) => (dialogo && l.filter(v => !antes.has(v.id)).pop()) || l.find(v => /^Steam$/i.test(v.titulo)) || l.find(v => !/^(Friends List|Lista de amigos)/i.test(v.titulo)) || l[0];

/* seguir(): falso en cuanto deja de tener sentido insistir, por ejemplo porque Steam ya está delante */
async function alFrente({ antes, abrir, seguir, tope = 60000, dialogo = false }){
  const previas = new Set((antes || []).map(v => v.id)), t0 = Date.now(); let pedida = false, puesta = '';
  while (Date.now() - t0 < tope){
    await pausa(puesta ? 700 : 250); if (puesta && !seguir()) return true;
    const l = await lista(); if (l === null) return false;
    const v = l.length ? elegir(l, previas, dialogo) : null, nueva = v && !previas.has(v.id);
    /* Un diálogo tarda un poco en salir: se le da un segundo y medio antes de conformarse con la ventana principal */
    if (v && (nueva || !dialogo || Date.now() - t0 > 1500)){ if (v.id === puesta && Date.now() - t0 > 6000) return true; puesta = v.id; await activar(v.id); }
    else if (!l.length && !pedida && Date.now() - t0 > 2500){ pedida = true; abrir(); }        /* Steam está en la bandeja, sin ventana */
  }
  return false;
}

/* ===== Mientras se abre un juego: qué ventanas aparecen y desaparecen (xprop) y ocultar las de Steam que sobran (xdotool) ===== */
const orden = (c, ...a) => new Promise(r => execFile(c, a, { timeout: 3000 }, (e, t) => r(e ? null : String(t))));
const datosDe = async id => { const t = await orden('xprop', '-id', id, 'WM_CLASS', '_NET_WM_PID', '_NET_WM_NAME', 'WM_NAME'); if (t === null) return null; const c = t.match(/WM_CLASS[^=]*= "([^"]*)"(?:, "([^"]*)")?/) || [], n = t.match(/_NAME[^=\n]*= "(.*)"/) || []; return { clase: c[1] || '', titulo: n[1] || '', pid: +(t.match(/_NET_WM_PID[^=\n]*= (\d+)/) || [])[1] || 0, steam: /^(steam|steamwebhelper)$/i.test(c[1] || '') }; };
/* cambio([id, …]) cada vez que cambia la lista de ventanas. Devuelve la función que deja de mirar */
function mirarLista(cambio){
  let c, resto = '', fin = false; try { c = spawn('xprop', ['-root', '-spy', '_NET_CLIENT_LIST'], { stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return () => {}; }
  c.on('error', () => {}); c.stdout.on('data', b => { const l = (resto + b).split('\n'); resto = l.pop(); if (!fin && l.length) cambio(l.at(-1).match(/0x[0-9a-f]+/gi) || []); });
  return () => { fin = true; c.kill(); };
}
/* Ocultar no cierra nada: Steam sigue con lo suyo y la ventana puede volver */
const ocultar = id => orden('xdotool', 'windowunmap', id);
const mostrar = async id => { if (await orden('xdotool', 'windowmap', id) === null) return false; await pausa(120); await activar(id); return true; };
const cerrar = async id => { await orden('xdotool', 'windowmap', id); await correr('-i', '-c', id); };
/* Ventana que está delante, con el mismo formato que mirarLista, o '' */
const activa = async () => { const t = await orden('xprop', '-root', '_NET_ACTIVE_WINDOW'), m = t && t.match(/0x[0-9a-f]+/i); return m && !/^0x0+$/.test(m[0]) ? m[0] : ''; };
/* Un juego en una ventana suelta: con marco y tamaño variable. Los diálogos, las pantallas de carga y los lanzadores de tamaño fijo se dejan como están */
function agrandable(t){
  const tam = q => (t.match(new RegExp(`specified ${q} size: (\\d+ by \\d+)`)) || [])[1], tipo = (t.match(/_NET_WM_WINDOW_TYPE[^=\n]*= (.*)/) || [])[1], m = (t.match(/_MOTIF_WM_HINTS[^=\n]*= (.*)/) || [])[1], h = m ? m.split(',').map(x => parseInt(x, 16)) : [];
  if (/_NET_WM_STATE_FULLSCREEN/.test(t)) return 'ya'; if (tam('maximum') && tam('maximum') === tam('minimum')) return 'no'; if (tipo && !/_NORMAL\b/.test(tipo)) return 'no'; if (/WM_TRANSIENT_FOR[^=\n]*(#|=)/.test(t)) return 'no'; return (h[0] & 2) && !h[2] ? 'no' : 'si';
}
/* La pone a pantalla completa, como haría el propio escritorio: el juego se entera del tamaño nuevo. Devuelve 'si' (se ha pedido), 'ya' o 'no' */
async function completa(id){ const t = await orden('xprop', '-id', id, '_NET_WM_STATE', 'WM_NORMAL_HINTS', '_NET_WM_WINDOW_TYPE', 'WM_TRANSIENT_FOR', '_MOTIF_WM_HINTS'); if (t === null) return 'no'; const r = agrandable(t); if (r === 'si') await correr('-i', '-r', id, '-b', 'add,fullscreen'); return r; }
const minimizar = id => orden('xdotool', 'windowminimize', id), pedirCierre = id => correr('-i', '-c', id);
/* Steam también atiende al botón central: abre Big Picture o pasa delante. Mientras dure seguir(), lo que saque se retira:
   Big Picture se oculta y se cierra, su ventana principal vuelve a la bandeja, y la que ya estaba abierta detrás se minimiza.
   antes: ids de las ventanas de Steam que había al pulsar · vuelve(): devolver el foco · quitar(): cerrar Big Picture */
async function contener({ antes, seguir, vuelve, quitar = () => {}, tope = 3500, paso = 90, listar = lista, act = activa, acc = { ocultar, minimizar, pedirCierre } }){
  const previas = new Set(antes), hechas = new Set(); let t = Date.now(), n = 0;
  while (Date.now() - t < tope && seguir()){
    const l = await listar(); if (l === null) return n; const a = await act(); let algo = false;
    for (const v of l){
      const grande = /big picture/i.test(v.titulo); if (!grande && !/steam/i.test(v.titulo)) continue;      /* los chats y los avisos se dejan */
      if (!previas.has(v.id)){ if (hechas.has(v.id) && a !== v.id) continue; if (grande){ await acc.ocultar(v.id); if (!hechas.has(v.id)) quitar(); } else await acc.pedirCierre(v.id); hechas.add(v.id); algo = true; }
      else if (a === v.id){ await acc.minimizar(v.id); algo = true; }
    }
    if (algo){ n++; t = Date.now(); await vuelve(); } await pausa(paso);
  }
  return n;
}
/* Oculta en el acto una ventana de Steam y se la cierra como con la X, que la deja en la bandeja */
const { rutaDe } = require('./ayudante');
const aBandeja = async id => { await ocultar(id); const r = rutaDe(); if (r) await orden(r, 'cierra', id); };
module.exports = { orden, agrandable, completa, aBandeja, contener, activa, minimizar, pedirCierre, lista, propia, activar, alFrente, elegir, mirarLista, datosDe, ocultar, mostrar, cerrar };
