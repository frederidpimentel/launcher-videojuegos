'use strict';
/* Trofeos de cada juego. Steam agrupa los logros en conjuntos: el del juego base (puede haber varios) y uno o más por cada DLC.
   · Azul: todos los logros del juego base. · Morado: todos los de un DLC; uno por DLC.
     Los concede Steam, que además los conserva aunque después se añadan logros al conjunto. Aquí se sigue lo que diga Steam; si no lo dice, se cuentan los logros.
   · Plateado: el azul y todos los morados de los DLC que se tienen. Lo concede el launcher, y no se pierde nunca.
   El registro (trofeos.json) es de cada cuenta y no se borra al desconectarla. */
const LAGUNA = 10 * 6e4;                    /* lo que Steam puede tardar en reflejar un conjunto recién completado */
/* Un juego: l, sus logros (c: conjunto, si es de un DLC) · c, los conjuntos de DLC {g, al, ok} · b, si Steam da por completado el juego base (null: no lo dice)
   fi: si la respuesta de Steam sobre los conjuntos llegó entera. r: lo que ya estaba registrado. Devuelve el registro nuevo, o r si nada cambia */
function evaluar({ l, c = [], b = null, fi = false }, r, ahora){
  const todos = q => q.length > 0 && q.every(a => a.ok), base = l.filter(a => !a.c), n = { a: 0, m: {}, p: 0, ...(r || {}) }; n.m = { ...n.m };
  const sigue = (dice, cuenta, antes) => dice || cuenta || (!!antes && (dice === null || ahora - antes < LAGUNA));
  n.a = sigue(b, todos(base), n.a) ? n.a || ahora : 0;
  for (const g of Object.keys(n.m)) if (!c.some(x => String(x.g) === g)) delete n.m[g];
  for (const x of c){ if (sigue(fi ? !!x.ok : null, todos(l.filter(a => a.c === x.g)), n.m[x.g])) n.m[x.g] = n.m[x.g] || ahora; else delete n.m[x.g]; }
  /* Sin la respuesta entera no se sabe qué DLC se tienen: como el plateado es para siempre, se espera a la siguiente */
  if (!n.p && n.a && (fi || !c.length) && c.filter(x => x.al).every(x => n.m[x.g])) n.p = ahora;
  return n;
}
module.exports = { evaluar, LAGUNA };
