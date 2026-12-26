'use strict';
/* Sigue un juego desde que se pulsa Jugar hasta que se cierra. Tres fuentes, todas de solo lectura:
   · El registro de Steam (logs/console_log.txt o console-linux.txt): en qué paso va y si espera una respuesta de verdad.
   · /proc: el proceso «reaper SteamLaunch AppId=…», que solo existe con el juego en marcha.
   · La lista de ventanas: cuándo aparece la del juego y cuáles son de Steam. Las de Steam se ocultan mientras el juego se abre, porque
     solo informan; vuelven si Steam necesita una respuesta y el usuario decide verla. */
const fs = require('node:fs');
const path = require('node:path');
function abierto(id){
  let l = []; try { l = fs.readdirSync('/proc').filter(x => /^\d+$/.test(x)); } catch { return false; }
  return l.some(p => { let t; try { t = fs.readFileSync(`/proc/${p}/cmdline`, 'latin1'); } catch { return false; } return t.includes(`\0SteamLaunch\0AppId=${id}\0`) && !/iscriptevaluator/i.test(t); });   /* el evaluador prepara el juego la primera vez: todavía no es el juego */
}

/* ===== Registro de Steam ===== */
const PASO = /GameAction \[AppID (\d+), ActionID \d+\] : LaunchApp (changed task to|waiting for user response to|continues with user response|failed with)\s*"?([\w-]*)/;
/* Lee lo que Steam añade desde que se crea. Steam puede escribir en dos archivos a la vez: se sigue el primero que hable del juego */
function crearLector(root, id){
  const tam = f => { try { return fs.statSync(f).size; } catch { return 0; } };
  const l = ['console_log.txt', 'console-linux.txt'].map(n => path.join(root || '/', 'logs', n)).map(f => ({ f, i: tam(f), resto: '' })); let uno = null;
  return () => {
    for (const a of uno ? [uno] : l){
      const t = tam(a.f); if (t < a.i){ a.i = 0; a.resto = ''; } if (t === a.i) continue;
      let s; try { const h = fs.openSync(a.f, 'r'), b = Buffer.alloc(Math.min(t - a.i, 2e6)); try { a.i += fs.readSync(h, b, 0, b.length, a.i); } finally { fs.closeSync(h); } s = a.resto + b.toString('latin1'); } catch { continue; }
      const ls = s.split('\n'); a.resto = ls.pop(); const o = ls.map(x => x.match(PASO)).filter(m => m && m[1] === String(id)).map(m => ({ que: { c: 'paso', w: 'espera', f: 'fallo' }[m[2].startsWith('continues') ? '' : m[2][0]] || 'sigue', tipo: m[3] }));
      if (o.length){ uno = a; return o; }
    }
    return [];
  };
}
/* Pasos que pueden tardar minutos sin que pase nada malo */
const LARGOS = /Shader|Cloud|InstallScript|Update|Download|Prerequisite|Compat/i;

/* avisar(id, estado, datos):
     'paso' {tipo}      Steam va por ese paso
     'pregunta' {tipo}  Steam espera una respuesta (o lleva mucho parado: tipo 'quieto', o falló: 'fallo')
     'respondida'       ya no espera
     'abierto' {ya}     el juego ha arrancado; ya: ya tiene su ventana delante
     'ventana' {hay}    el juego muestra o deja de mostrar ventanas
     'cerrado'          el juego ha terminado
     'nada'             no llegó a abrirse */
function crearPartida({ avisar, anotar = () => {}, root = () => '', ventanas = null, propia = () => false, mirar = abierto, paso = 250, firme = 1800, quieto = 45000, largo = 4 * 6e4, tope = 15 * 6e4 }){
  let turno = 0, p = null; const pausa = ms => new Promise(r => setTimeout(r, ms));
  async function lista(q, ids){
    const antes = q.lista; q.lista = ids; if (!antes){ ids.forEach(i => q.previas.add(i)); q.lista0(); return; }
    let cambia = false; for (const i of [...q.juego]) if (!ids.includes(i)){ q.juego.delete(i); cambia = true; }
    for (const i of ids){
      if (antes.includes(i) || (q.previas.has(i) && !q.ocultas.has(i)) || propia(i)) continue;
      let d = await ventanas.datosDe(i); if (d && !d.clase){ await pausa(60); d = await ventanas.datosDe(i); } if (q !== p || !d) continue;
      if (d.steam){ if (!q.ver && !q.visto){ if (!q.ocultas.has(i)) anotar(`juego ${q.id}: se oculta la ventana de Steam «${d.titulo}»`); q.ocultas.add(i); await ventanas.ocultar(i); } else if (q.ver) q.ocultas.add(i); }
      else if (!/^(launcher|electron)/i.test(d.clase) && q.lista.includes(i)){ q.juego.add(i); cambia = true; }
    }
    if (cambia) ventanaJuego(q);
  }
  /* Los juegos que abren varias ventanas seguidas se cuentan como uno: lo que importa es si hay alguna */
  function ventanaJuego(q){ const hay = q.juego.size > 0; if (hay) q.visto = true; if (q.abierto && hay !== q.hay){ q.hay = hay; avisar(q.id, 'ventana', { hay }); } }
  function soltar(q){ if (q.dejar) q.dejar(); if (p === q) p = null; }
  return {
    /* Se sabe qué ventanas había antes de pedirle nada a Steam: las que salgan después son suyas o del juego */
    async preparada(){ if (p && ventanas) await Promise.race([p.lista1, pausa(1200)]); },
    async seguir(id){
      const mi = ++turno; if (p) soltar(p); if (mirar(id)){ avisar(id, 'nada', { ya: true }); return; }      /* ya estaba abierto: Steam solo lo trae al frente */
      const q = p = { id, lista: null, previas: new Set(), ocultas: new Set(), juego: new Set(), ver: false, visto: false, abierto: false, hay: false, dejar: null }; q.lista1 = new Promise(r => { q.lista0 = r; });
      let cola = Promise.resolve(); if (ventanas) q.dejar = ventanas.mirarLista(l => { cola = cola.then(() => lista(q, l)).catch(() => {}); });
      const leer = crearLector(root(), id), t0 = Date.now(); let t = t0, tarea = '', espera = null, pregunta = '';
      const listo = () => { espera = null; if (pregunta){ pregunta = ''; if (q.ver){ q.ver = false; for (const i of q.ocultas) if ((q.lista || []).includes(i)) ventanas.ocultar(i); } avisar(id, 'respondida'); } };
      while (!mirar(id)){
        await pausa(paso); if (mi !== turno) return soltar(q);
        for (const x of leer()){
          t = Date.now(); if (x.que === 'espera'){ espera = { tipo: x.tipo, t }; continue; }
          if (x.que === 'fallo'){ anotar(`juego ${id}: Steam falla en ${tarea}: ${x.tipo}`); pregunta = 'fallo'; avisar(id, 'pregunta', { tipo: 'fallo' }); continue; }
          listo(); if (x.que === 'paso'){ tarea = x.tipo; avisar(id, 'paso', { tipo: tarea }); }
        }
        /* Steam se contesta solo muchas esperas en el mismo segundo: solo cuentan las que se mantienen */
        const n = Date.now(), tipo = espera && espera.tipo !== 'CreatingProcess' && n - espera.t > firme ? espera.tipo : n - t > (LARGOS.test(tarea) ? largo : quieto) ? 'quieto' : '';
        if (tipo && !pregunta){ pregunta = tipo; anotar(`juego ${id}: ${tipo === 'quieto' ? `sin avances en «${tarea || 'inicio'}»` : `Steam espera respuesta: ${tipo}`}`); avisar(id, 'pregunta', { tipo }); }
        if (n - t0 > tope){ avisar(id, 'nada'); return soltar(q); }
      }
      if (mi !== turno) return soltar(q); q.ver = false; q.abierto = true; q.hay = q.juego.size > 0; avisar(id, 'abierto', { ya: q.hay });
      while (mirar(id)){ await pausa(paso); if (mi !== turno) return soltar(q); }
      soltar(q); avisar(id, 'cerrado');
    },
    /* El usuario quiere ver la ventana de Steam. Devuelve si había alguna */
    async mostrar(){ const q = p; if (!q || !ventanas) return false; q.ver = true; let ok = false; for (const i of q.ocultas) ok = await ventanas.mostrar(i) || ok; return ok; },
    /* …o prefiere no seguir: se cierra, que es como se cancela en Steam */
    async descartar(){ const q = p; if (!q || !ventanas) return false; q.ver = true; for (const i of q.ocultas) await ventanas.cerrar(i); if (!q.abierto){ turno++; soltar(q); avisar(q.id, 'nada'); } return true; },
    /* El usuario ha pedido otra cosa a Steam: sus ventanas dejan de ocultarse */
    dejarVer(){ if (p) p.ver = true; }, parar(){ turno++; if (p) soltar(p); }
  };
}
module.exports = { crearPartida, crearLector, abierto };
