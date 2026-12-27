/* Aviso de abajo, el mismo para todo. También lo usa aviso.html, la página que se dibuja encima de un juego.
   {titulo, texto, icono (SVG propio), imagen, pila (SVG propio), barra (0 a 100, o -1)} */
function llenarAviso(e, o){
  e.className = 'vtoast mto'; e.replaceChildren(); const nodo = (t, c) => { const x = document.createElement(t); if (c) x.className = c; return x; };
  if (o.imagen){ const i = nodo('img', 'mti'); i.alt = ''; i.onerror = () => i.remove(); i.src = o.imagen; e.append(i); } else if (o.icono){ const i = nodo('span', 'mtg'); i.innerHTML = o.icono; e.append(i); }
  const c = nodo('span', 'mtx'), b = nodo('b'); b.textContent = o.titulo || ''; c.append(b); if (o.texto){ const m = nodo('em'); m.textContent = o.texto; c.append(m); }
  if (o.barra >= 0){ const q = nodo('i', 'mtb'), r = nodo('i'); r.style.width = Math.min(100, o.barra) + '%'; q.append(r); c.append(q); } e.append(c); if (o.pila){ const p = nodo('span'); p.innerHTML = o.pila; e.append(p); }
  return e;
}
