/* Textos en el idioma elegido. La clave es el propio texto en español; IDI llega de idioma.js, que prepara el proceso principal */
const IDI = window.IDIOMA_UI || {id:'spanish', web:'es', dic:{}}, LOC = IDI.web; document.documentElement.lang = LOC;
const relleno = (t, a) => t.replace(/\{(\d+)\}/g, (m, i) => a[i]===undefined ? m : a[i]);
const tx = (k, ...a) => relleno(IDI.dic[k]===undefined ? k : IDI.dic[k], a);
/* Plurales: las formas van separadas por «|», en el orden uno, pocos, los demás. {0} es la cantidad */
const pluralI = new Intl.PluralRules(LOC);
function txp(n, uno, otros, ...a){ const f = tx(uno+'|'+otros).split('|'), c = pluralI.select(+n || 0), i = f.length===1 || c==='one' ? 0 : f.length>2 && c==='few' ? 1 : f.length-1; return relleno(f[i], [n, ...a]); }
/* Coma o punto decimal */
const COMA = new Intl.NumberFormat(LOC).formatToParts(1.5).find(x => x.type==='decimal').value, dec = v => String(v).replace('.', COMA);
/* Los pocos textos que ya vienen escritos en index.html */
{ const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())){ const k = n.nodeValue.trim(); if (k && !/^SCRIPT$/.test(n.parentNode.nodeName) && IDI.dic[k]) n.nodeValue = n.nodeValue.replace(k, () => IDI.dic[k]); }
  for (const e of document.querySelectorAll('[aria-label],[placeholder]')) for (const a of ['aria-label','placeholder']) if (e.hasAttribute(a)) e.setAttribute(a, tx(e.getAttribute(a))); }
