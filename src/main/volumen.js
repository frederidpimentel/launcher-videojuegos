'use strict';
/* Volumen del sistema (PipeWire o PulseAudio) */
const { execFile } = require('node:child_process');
const orden = (c, ...a) => new Promise(r => execFile(c, a, { timeout: 2000, env: { ...process.env, LC_ALL: 'C' } }, (e, t) => r(e ? null : String(t))));
function crearVolumen({ correr = orden } = {}){
  async function leer(){
    const t = await correr('wpctl', 'get-volume', '@DEFAULT_AUDIO_SINK@'), m = t && t.match(/([\d.]+)/); if (m) return { v: Math.round(+m[1] * 100), mudo: /MUTED/.test(t) };
    const p = await correr('pactl', 'get-sink-volume', '@DEFAULT_SINK@'), q = p && p.match(/(\d+)%/); if (!q) return null; return { v: +q[1], mudo: /yes/i.test(await correr('pactl', 'get-sink-mute', '@DEFAULT_SINK@') || '') };
  }
  async function poner(v){
    if (v === 'mudo'){ if (await correr('wpctl', 'set-mute', '@DEFAULT_AUDIO_SINK@', 'toggle') === null) await correr('pactl', 'set-sink-mute', '@DEFAULT_SINK@', 'toggle'); return leer(); }
    v = Math.max(0, Math.min(100, Math.round(+v) || 0)); if (await correr('wpctl', 'set-volume', '@DEFAULT_AUDIO_SINK@', (v / 100).toFixed(2)) === null) await correr('pactl', 'set-sink-volume', '@DEFAULT_SINK@', v + '%'); return leer();
  }
  return { leer, poner };
}
module.exports = { crearVolumen };
