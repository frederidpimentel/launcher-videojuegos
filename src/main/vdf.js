'use strict';
/* Lector del formato de texto VDF/ACF de Valve. Devuelve objetos anidados; las claves se guardan en minúsculas
   porque Steam no es constante con ellas ("Valve"/"valve", "apps"/"Apps"). */
function parseVdf(text){
  const root = Object.create(null), stack = [root];
  const re = /"((?:\\.|[^"\\])*)"|([{}])|\/\/[^\n]*|([^\s{}"]+)/g;
  const un = s => s.replace(/\\(.)/g, (_, c) => c === 'n' ? '\n' : c === 't' ? '\t' : c);
  let key = null, m;
  while ((m = re.exec(text))){
    const top = stack[stack.length - 1];
    if (m[2] === '{'){
      if (key === null) continue;
      const o = Object.create(null); top[key] = o; stack.push(o); key = null;
    } else if (m[2] === '}'){
      if (stack.length > 1) stack.pop();
      key = null;
    } else {
      const v = m[1] !== undefined ? un(m[1]) : m[3];
      if (v === undefined) continue;                         /* comentario */
      if (key === null) key = v.toLowerCase(); else { top[key] = v; key = null; }
    }
  }
  return root;
}
const isObj = v => !!v && typeof v === 'object';
/* Acceso seguro a una ruta de claves: dig(o, 'a', 'b') */
const dig = (o, ...path) => path.reduce((a, k) => isObj(a) ? a[k] : undefined, o);
/* El mismo texto con un valor puesto, sin tocar nada más. ruta: los bloques por los que se llega; los que falten se crean. null si el primero no existe */
function ponerVdf(t, ruta, clave, valor){
  const re = /"((?:\\.|[^"\\])*)"|([{}])|\/\/[^\n]*|([^\s{}"]+)/g, q = s => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`, pila = [], igual = (a, b) => a !== undefined && a.toLowerCase() === b.toLowerCase(); let key = null, hondo = 0, m, sitio = null;
  while ((m = re.exec(t))){
    if (m[2] === '{'){ if (key === null) continue; pila.push(key); if (hondo === pila.length - 1 && hondo < ruta.length && igual(key, ruta[hondo])){ hondo++; sitio = { n: hondo, ini: m.index + 1 }; } key = null; }
    else if (m[2] === '}'){ if (sitio && hondo === pila.length){ sitio.fin = m.index; break; } pila.pop(); key = null; }      /* fin del bloque más hondo que existe: lo que falte va aquí */
    else { const v = m[1] !== undefined ? m[1] : m[3]; if (v === undefined) continue; if (key === null) key = v; else { if (hondo === ruta.length && pila.length === hondo && igual(key, clave)) return t.slice(0, m.index) + q(valor) + t.slice(re.lastIndex); key = null; } }
  }
  if (!sitio || sitio.fin === undefined) return null; const T = n => '\t'.repeat(n), falta = ruta.slice(sitio.n); let x = '', n = sitio.n;
  for (const b of falta){ x += `${T(n)}${q(b)}\n${T(n)}{\n`; n++; } x += `${T(n)}${q(clave)}\t\t${q(valor)}\n`; for (const _ of falta){ n--; x += `${T(n)}}\n`; }
  const c = t.lastIndexOf('\n', sitio.fin) + 1, limpio = /^[ \t]*$/.test(t.slice(c, sitio.fin)); return limpio ? t.slice(0, c) + x + t.slice(c) : t.slice(0, sitio.fin) + '\n' + x + T(sitio.n - 1) + t.slice(sitio.fin);
}
module.exports = { parseVdf, ponerVdf, dig, isObj };
