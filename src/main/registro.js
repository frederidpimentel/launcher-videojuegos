'use strict';
/* Anotaciones para resolver problemas: qué intentó el launcher con Steam y qué falló. Sin claves, sesiones ni datos de la cuenta. */
const fs = require('node:fs');
const path = require('node:path');
let file = '';
const abrir = dir => { file = path.join(dir, 'registro.txt'); };
function anotar(t){
  if (!file) return; const l = `[${new Date().toISOString().slice(0, 19).replace('T', ' ')}] ${String(t).replace(/\s+/g, ' ').slice(0, 400)}\n`;
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); if (fs.existsSync(file) && fs.statSync(file).size > 200000) fs.writeFileSync(file, ultimas(200)); fs.appendFileSync(file, l); } catch { /* no es imprescindible */ }
}
function ultimas(n = 60){ try { return fs.readFileSync(file, 'utf8').trimEnd().split('\n').slice(-n).join('\n') + '\n'; } catch { return ''; } }
module.exports = { abrir, anotar, ultimas };
