/* Página de los avisos que se dibujan encima de un juego. La maneja src/main/main.js (pintarAviso) */
function despejar(){ for (const e of [...document.body.children]) if (e.id!=='lesc') e.remove(); }
async function ponerAviso(o){ despejar(); await document.fonts.ready; if (o.imagen) await Promise.race([new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = o.imagen; }), new Promise(r => setTimeout(r, 1500))]); return mostrarAviso(document.body.appendChild(document.createElement('div')), o); }
