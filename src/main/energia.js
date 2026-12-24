'use strict';
/* Reposo y apagado. Un PC suspendido no descarga nada, así que, si hay una descarga, se apaga la pantalla, el PC sigue
   encendido y se suspende solo al terminar. */
const { spawn } = require('node:child_process');
const ejecutar = (c, a) => new Promise(r => { let t = ''; const p = spawn(c, a, { stdio: ['ignore', 'pipe', 'ignore'] }); p.stdout.on('data', x => { t += x; }); p.on('error', () => r({ ok: false, t })); p.on('close', k => r({ ok: k === 0, t })); });
const PANTALLA = m => ['call', '--session', '--dest', 'org.gnome.ScreenSaver', '--object-path', '/org/gnome/ScreenSaver', '--method', 'org.gnome.ScreenSaver.' + m];

/* bloqueo: { poner, quitar } evita que el sistema se suspenda por inactividad. descargas(): [{ fase }] sin terminar */
function crearEnergia({ descargas, bloqueo, correr = ejecutar, anotar = () => {}, paso = 15000, quieta = 10 * 6e4 }){
  let reloj = null, parada = 0;
  const fin = () => { clearInterval(reloj); reloj = null; bloqueo.quitar(); };
  async function mirar(){
    const v = await correr('gdbus', PANTALLA('GetActive')); if (!reloj) return;
    if (v.ok && /false/.test(v.t)){ fin(); anotar('reposo: hay alguien delante; se cancela'); return; }
    const l = descargas(); if (l.some(g => g.fase !== 'pausa')) parada = 0; else if (!parada) parada = Date.now();
    if (!l.length || (parada && Date.now() - parada > quieta)){ fin(); anotar('reposo: sin descargas en marcha; se suspende'); await correr('systemctl', ['suspend']); }
  }
  return {
    async reposo(){
      if (!descargas().length) return { ok: (await correr('systemctl', ['suspend'])).ok, modo: 'suspender' };
      if (reloj) fin(); bloqueo.poner(); parada = 0; const r = await correr('gdbus', PANTALLA('SetActive').concat('true')); anotar(`reposo: pantalla ${r.ok ? 'apagada' : 'sin apagar'}, esperando descargas`);
      reloj = setInterval(mirar, paso); return { ok: r.ok, modo: 'descargando' };
    },
    async apagar(){ return { ok: (await correr('systemctl', ['poweroff'])).ok }; },
    get esperando(){ return !!reloj; }
  };
}
module.exports = { crearEnergia };
