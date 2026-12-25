'use strict';
/* Trae al frente la ventana de Steam. GNOME no deja que una aplicación se ponga delante por su cuenta («Steam está preparado»),
   pero sí atiende a wmctrl, que pide activar la ventana como lo haría la barra de tareas. */
const { execFile } = require('node:child_process');
const pausa = ms => new Promise(r => setTimeout(r, ms));
const correr = (...a) => new Promise(r => execFile('wmctrl', a, { timeout: 3000 }, (e, t) => r(e ? null : String(t))));

/* Ventanas de Steam: [{id, titulo}] o null si no se pueden consultar */
async function lista(){
  const t = await correr('-l', '-x'); if (t === null) return null;
  return t.split('\n').map(x => x.match(/^(0x[0-9a-f]+)\s+(-?\d+)\s+(\S+)\s+\S+\s?(.*)$/i)).filter(m => m && /^(steam|steamwebhelper)\./i.test(m[3])).map(m => ({ id: m[1], titulo: m[4] }));
}
/* Todas las ventanas abiertas: [{id, steam}] o null */
async function todas(){ const t = await correr('-l', '-x'); return t === null ? null : t.split('\n').map(x => x.match(/^(0x[0-9a-f]+)\s+-?\d+\s+(\S+)/i)).filter(Boolean).map(m => ({ id: m[1], steam: /^(steam|steamwebhelper)\./i.test(m[2]) })); }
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
module.exports = { lista, todas, propia, activar, alFrente, elegir };
