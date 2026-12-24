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
module.exports = { parseVdf, dig, isObj };
