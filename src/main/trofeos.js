'use strict';
/* Trofeos de cada juego. Steam agrupa los logros en conjuntos: el del juego base (puede haber varios) y uno o más por cada DLC.
   · Azul: todos los logros de un conjunto del juego base; uno por conjunto. · Morado: todos los de un conjunto de DLC; uno por conjunto.
     Los concede Steam, que además los conserva aunque después se añadan logros al conjunto. Aquí se sigue lo que diga Steam; si no lo dice, se cuentan los logros.
   · Plateado: todos los logros que tenga el juego en ese momento, incluidos los de los DLC que no se tienen: así no se puede conseguir antes dejando de comprar uno.
     Los DLC sin logros (bandas sonoras, por ejemplo) y lo que el desarrollador haya archivado no cuentan. Lo concede el launcher, y no se pierde aunque después salga otro DLC.
     Solo se retira si se devuelve un DLC que se tenía. Steam conserva sus logros, así que se mira si la cuenta sigue teniéndolo; al volver a comprarlo, el trofeo vuelve.
   Se llaman legendario (azul), épico (morado) y mítico (plateado).
   El registro (trofeos.json) es de cada cuenta y no se borra al desconectarla. */
const DEVUELTO = 2 * 864e5;                 /* cuánto tiene que llevar Steam diciendo que un DLC ya no se tiene para darlo por devuelto */
const LAGUNA = 10 * 6e4;                    /* lo que Steam puede tardar en reflejar un conjunto recién completado */
/* Un juego: l, sus logros (c: conjunto, si es de un DLC) · c, los conjuntos de DLC {g, al, ok} · b, si Steam da por completado el juego base (null: no lo dice)
   s: si el juego base está dividido en varios conjuntos, cada uno {g, ok}; sus logros llevan s, el número del suyo
   En el registro: a, el juego base entero; b, cada conjunto del juego base si hay varios; m, los de DLC; p, el plateado
   fi: si la respuesta de Steam sobre los conjuntos llegó entera. r: lo que ya estaba registrado. Devuelve el registro nuevo, o r si nada cambia */
/* c.ti: true o false si Steam dice que se tiene o no el DLC; null si no lo aclara. En el registro, v: DLC que se han tenido · x: desde cuándo faltan · s: desde cuándo está retirado el plateado
   propio: el juego es de esta cuenta. En uno prestado por la familia, los DLC son de quien lo presta y no se mira */
function evaluar({ l, c = [], s = [], b = null, fi = false }, r, ahora, propio = true){
  const todos = q => q.length > 0 && q.every(a => a.ok), base = l.filter(a => !a.c), n = { a: 0, m: {}, p: 0, ...(r || {}) }; n.m = { ...n.m };
  const sigue = (dice, cuenta, antes) => dice || cuenta || (!!antes && (dice === null || ahora - antes < LAGUNA));
  n.a = sigue(b, todos(base), n.a) ? n.a || ahora : 0;
  if (s.length || (r && r.b && Object.keys(r.b).length)){
    const v = (r && r.b) || {}; n.b = {}; for (const x of s) if (sigue(fi ? !!x.ok : null, todos(base.filter(a => (a.s || 0) === x.g)), v[x.g])) n.b[x.g] = v[x.g] || ahora;
  }
  for (const g of Object.keys(n.m)) if (!c.some(x => String(x.g) === g)) delete n.m[g];
  for (const x of c){ if (sigue(fi ? !!x.ok : null, todos(l.filter(a => a.c === x.g)), n.m[x.g])) n.m[x.g] = n.m[x.g] || ahora; else delete n.m[x.g]; }
  /* Se cuentan los logros, no los conjuntos: Steam da por completo un conjunto aunque después le añadan logros, y aquí hacen falta todos */
  const v = { ...n.v }, x = {}; for (const { g, ti } of c){ if (fi && ti === true) v[g] = 1; else if (propio && v[g] && (n.x || {})[g]) x[g] = n.x[g]; else if (propio && fi && ti === false && v[g]) x[g] = ahora; }
  for (const [k, o] of [['v', v], ['x', x]]) if (Object.keys(o).length) n[k] = o; else delete n[k];
  if (!n.p && !n.x && todos(l)) n.p = ahora;
  if (n.p && n.x && (n.s || Object.values(n.x).some(t => ahora - t >= DEVUELTO))) n.s = n.s || ahora; else delete n.s;
  return n;
}
module.exports = { evaluar, LAGUNA, DEVUELTO };
