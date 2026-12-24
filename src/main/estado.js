'use strict';
/* Preferencias, fijados, favoritos, colecciones y portadas propias. Escritura atómica: un corte a medias no estropea el archivo. */
const fs = require('node:fs');
const path = require('node:path');
function leer(file){ try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } }
function guardar(file, text){
  JSON.parse(text);                                             /* no se guarda nada que luego no pueda leerse */
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp'; fs.writeFileSync(tmp, text); fs.renameSync(tmp, file);
}
module.exports = { leer, guardar };
