'use strict';
/* Puente con nativo/ayudante.c: captura del juego, puntero oculto y pausa de procesos. Si no se puede usar, todo sigue funcionando sin ello */
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');
function rutaDe(){ return [process.resourcesPath && path.join(process.resourcesPath, 'ayudante'), path.join(__dirname, '../../nativo/ayudante')].find(f => f && fs.existsSync(f)) || ''; }
function crearAyudante({ anotar = () => {}, ruta = rutaDe() } = {}){
  let c = null;
  function vivo(){
    if (c || !ruta) return c;
    const p = c = spawn(ruta, ['vigila'], { stdio: ['pipe', 'ignore', 'ignore'] }); const fin = () => { if (c === p) c = null; };
    p.on('error', e => { anotar('ayudante: ' + e.code); fin(); }); p.on('exit', fin); p.stdin.on('error', () => {}); return p;
  }
  const di = t => { const p = vivo(); if (!p) return false; p.stdin.write(t + '\n'); return true; };
  return {
    puntero: on => { if (on || c) di('puntero ' + (on ? 1 : 0)); }, mando: () => { if (c) c.stdin.write('mando\n'); },
    parar: pids => pids.length > 0 && di('parar ' + pids.join(' ')), seguir: () => { if (c) c.stdin.write('seguir\n'); },
    /* {ancho, alto, datos (BGRA)} o null */
    captura: id => new Promise(r => { if (!ruta) return r(null); execFile(ruta, ['captura', id], { encoding: 'buffer', maxBuffer: 2 ** 27, timeout: 1500 }, (e, b) => { if (e || b.length < 12) return r(null); const ancho = b.readUInt32LE(0), alto = b.readUInt32LE(4), datos = b.subarray(8); r(datos.length === ancho * alto * 4 ? { ancho, alto, datos } : null); }); }),
    /* Enseña una imagen (BGRA) abajo, sobre el juego. Se resuelve al desaparecer */
    aviso: ({ ancho, alto, datos }, ms, sobre) => new Promise(r => { if (!ruta) return r(false); const p = spawn(ruta, ['aviso', String(ancho), String(alto), String(ms), ...(sobre ? [String(sobre)] : [])], { stdio: ['pipe', 'ignore', 'ignore'] }); p.on('error', () => r(false)); p.on('exit', k => r(k === 0)); p.stdin.on('error', () => {}); p.stdin.end(datos); }),
    cerrar: () => { if (c) c.stdin.end(); }
  };
}
module.exports = { crearAyudante, rutaDe };
