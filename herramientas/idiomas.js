'use strict';
/* Textos que hay que traducir: los de tx() y txp() en el código, los de index.html y las listas del proceso principal.
   node herramientas/idiomas.js          → comprueba que cada idioma los tenga todos, con los mismos huecos {0}
   node herramientas/idiomas.js claves   → los escribe en pantalla, uno por línea (JSON) */
const fs = require('node:fs'), path = require('node:path'), raiz = path.join(__dirname, '../src'), { LISTA, traducido } = require('../src/main/idioma');
const CAD = String.raw`'((?:[^'\\]|\\.)*)'`, des = s => s.replace(/\\n/g, '\n').replace(/\\(.)/g, '$1');
function claves(){
  const k = new Set(), js = d => fs.readdirSync(path.join(raiz, d)).filter(f => f.endsWith('.js')).sort().map(f => [f, fs.readFileSync(path.join(raiz, d, f), 'utf8')]);
  for (const [f, s] of [...js('ui/js'), ...js('main')]){ if (f === '00d-idioma.js' || f === 'idioma.js') continue;
    for (const m of s.matchAll(new RegExp(String.raw`\b(?:tx|trozosA)\(` + CAD, 'g'))) k.add(des(m[1]));
    for (const m of s.matchAll(new RegExp(String.raw`\btxp\([^']*?,\s*` + CAD + String.raw`,\s*` + CAD, 'g'))) k.add(des(m[1]) + '|' + des(m[2])); }
  const h = fs.readFileSync(path.join(raiz, 'ui/index.html'), 'utf8').replace(/<title>.*?<\/title>/, ''); for (const m of h.matchAll(/>([^<>\n]*[a-záéíóú]{3}[^<>\n]*)<|(?:aria-label|placeholder)="([^"]+)"/g)) k.add((m[1] || m[2]).trim());
  const t = fs.readFileSync(path.join(raiz, 'main/tienda.js'), 'utf8').match(/const GENEROS = ([\s\S]*?);\n/)[1], n = fs.readFileSync(path.join(raiz, 'main/mandos.js'), 'utf8').match(/const NOMBRES = ([\s\S]*?);\n/)[1];
  for (const m of t.matchAll(/, '([^']+)'\]/g)) k.add(m[1]); for (const m of n.matchAll(/: '([^']+)'/g)) if (/Mando/.test(m[1])) k.add(m[1]);
  for (const q of ['Steam', '']) k.delete(q); return [...k];
}
const huecos = t => [...new Set(t.match(/\{\d\}/g) || [])].sort().join();
function revisar(){
  const l = claves(), mal = [];
  for (const { id } of LISTA){ if (id === 'spanish') continue; let d; try { d = JSON.parse(fs.readFileSync(path.join(raiz, 'idiomas', id + '.json'), 'utf8')); } catch { if (id === 'english') mal.push('english: sin archivo'); continue; }
    for (const k of l) if (typeof d[k] !== 'string' || !d[k]) mal.push(`${id}: falta «${k}»`); else for (const f of k.includes('|') ? d[k].split('|') : [d[k]]) if (huecos(f) !== huecos(k.split('|').pop())) mal.push(`${id}: huecos distintos en «${k}» → «${f}»`);
    for (const k of Object.keys(d)) if (!l.includes(k)) mal.push(`${id}: sobra «${k}»`); }
  return mal;
}
module.exports = { claves, revisar };
if (require.main === module){ if (process.argv[2] === 'claves') for (const k of claves()) console.log(JSON.stringify(k)); else { const m = revisar(); console.log(m.length ? m.slice(0, 60).join('\n') + `\n${m.length} fallos` : `Completos: ${LISTA.filter(x => traducido(x.id)).map(x => x.id).join(', ')}. Sin traducir (se ven en inglés): ${LISTA.filter(x => !traducido(x.id)).map(x => x.id).join(', ') || 'ninguno'}`); process.exitCode = m.length ? 1 : 0; } }
