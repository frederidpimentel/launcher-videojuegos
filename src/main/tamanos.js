'use strict';
/* Tamaño de los juegos sin instalar, según los datos que Steam guarda en este PC. Se calcula poco a poco, sin frenar la ventana, y se guarda. */
const fs = require('node:fs');
const path = require('node:path');
const { appinfo, paraInstalar } = require('./kvbin');
const { herramienta } = require('./instalar');

function crearTamanos({ dir, avisar = () => {}, pausa = 15 }){
  const file = path.join(dir, 'tamanos.json'); let d = {}, cola = [], andando = false, raiz = '';
  try { d = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch { /* primera vez */ }
  const DIA = 864e5;
  async function andar(){
    if (andando) return; andando = true; let n = 0;
    while (cola.length){
      const id = cola.shift(); await new Promise(r => setTimeout(r, pausa));
      const b = raiz && paraInstalar(appinfo(raiz, id), !!herramienta(raiz, id).propia); d[id] = { t: Date.now(), b: b ? b.tam : 0 }; if (++n % 25 === 0) avisar();
    }
    andando = false; try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file + '.tmp', JSON.stringify(d)); fs.renameSync(file + '.tmp', file); } catch { /* se recalculará */ }
    if (n) avisar();
  }
  return {
    /* Tamaño conocido (0 si no se sabe). Lo que falta se apunta para calcularlo */
    de(root, id){ raiz = root || ''; const c = d[id]; if ((!c || Date.now() - c.t > (c.b ? 7 * DIA : DIA / 4)) && raiz && !cola.includes(id)){ cola.push(id); setImmediate(andar); } return c ? c.b : 0; }
  };
}
module.exports = { crearTamanos };
