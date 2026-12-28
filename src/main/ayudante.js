'use strict';
/* Puente con nativo/ayudante.c: captura del juego y puntero oculto; ver también lienzo.js. Si no se puede usar, todo sigue funcionando sin ello */
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');
function rutaDe(){ return [process.resourcesPath && path.join(process.resourcesPath, 'ayudante'), path.join(__dirname, '../../nativo/ayudante')].find(f => f && fs.existsSync(f)) || ''; }
/* alTeclado(): se ha vuelto al ratón o al teclado · alH(): se ha pulsado H mientras se esperaba */
function crearAyudante({ anotar = () => {}, alTeclado = () => {}, alH = () => {}, ruta = rutaDe() } = {}){
  let c = null;
  function vivo(){
    if (c || !ruta) return c;
    const p = c = spawn(ruta, ['vigila'], { stdio: ['pipe', 'pipe', 'ignore'] }); const fin = () => { if (c === p) c = null; };
    p.on('error', e => { anotar('ayudante: ' + e.code); fin(); }); p.on('exit', fin); p.stdin.on('error', () => {});
    p.stdout.on('data', b => { for (const x of String(b).split('\n')) if (x === 't') alTeclado(); else if (x === 'h') alH(); }); return p;
  }
  const di = t => { const p = vivo(); if (!p) return false; p.stdin.write(t + '\n'); return true; };
  return {
    puntero: on => { if (on || c) di('puntero ' + (on ? 1 : 0)); }, mando: () => { if (c) c.stdin.write('mando\n'); }, espera: on => { if (on || c) di('h ' + (on ? 1 : 0)); },
    /* {ancho, alto, datos (BGRA)} o null */
    captura: id => new Promise(r => { if (!ruta) return r(null); execFile(ruta, ['captura', id], { encoding: 'buffer', maxBuffer: 2 ** 27, timeout: 1500 }, (e, b) => { if (e || b.length < 12) return r(null); const ancho = b.readUInt32LE(0), alto = b.readUInt32LE(4), datos = b.subarray(8); r(datos.length === ancho * alto * 4 ? { ancho, alto, datos } : null); }); }),
    cerrar: () => { if (c) c.stdin.end(); }
  };
}
module.exports = { crearAyudante, rutaDe };
