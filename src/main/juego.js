'use strict';
/* Sigue un juego desde que se pulsa Jugar hasta que se cierra. Tres fuentes:
   · Lo que cuenta la interfaz de Steam (cliente.js): en qué paso va, qué pregunta y qué falla. Sin esa conexión, su registro
     (logs/console_log.txt o console-linux.txt), de solo lectura, que no permite contestar.
   · /proc: el proceso «reaper SteamLaunch AppId=…», que solo existe con el juego en marcha.
   · La lista de ventanas: cuándo aparece la del juego y cuáles son de Steam. Las de Steam se ocultan mientras el juego se abre, porque
     solo informan; vuelven si Steam necesita una respuesta y el usuario decide verla. */
const fs = require('node:fs');
const path = require('node:path');
function abierto(id){
  let l = []; try { l = fs.readdirSync('/proc').filter(x => /^\d+$/.test(x)); } catch { return false; }
  return l.some(p => { let t; try { t = fs.readFileSync(`/proc/${p}/cmdline`, 'latin1'); } catch { return false; } return t.includes(`\0SteamLaunch\0AppId=${id}\0`) && !/iscriptevaluator/i.test(t); });   /* el evaluador prepara el juego la primera vez: todavía no es el juego */
}

/* Juego que ya estaba en marcha, por ejemplo al volver a abrir el launcher */
function enMarcha(){
  let l = []; try { l = fs.readdirSync('/proc').filter(x => /^\d+$/.test(x)); } catch { return ''; }
  for (const p of l) try { const t = fs.readFileSync(`/proc/${p}/cmdline`, 'latin1'), m = t.match(/\0SteamLaunch\0AppId=(\d+)\0/); if (m && !/iscriptevaluator/i.test(t)) return m[1]; } catch { /* ya no está */ }
  return '';
}
/* Hay un programa con ese número. Los hilos del sistema no tienen orden */
const hayProceso = p => { try { return fs.readFileSync(`/proc/${p}/cmdline`).length > 0; } catch { return false; } };
/* Con el juego abierto basta mirar si sigue su proceso, sin recorrerlos todos cada vez */
const sigue = (pids, id) => pids.some(p => { try { return fs.readFileSync(`/proc/${p}/cmdline`, 'latin1').includes(`\0SteamLaunch\0AppId=${id}\0`); } catch { return false; } });
/* Procesos del juego: todos los que cuelgan del «reaper» de Steam, sin contarlo a él. raices: solo el reaper */
function arbol(id, raices = false){
  let l = []; try { l = fs.readdirSync('/proc').filter(x => /^\d+$/.test(x)); } catch { return []; }
  const hijos = new Map(), r = [];
  for (const p of l) try {
    const e = fs.readFileSync(`/proc/${p}/stat`, 'latin1'), pp = +e.slice(e.lastIndexOf(')') + 4).split(' ')[0]; if (!hijos.has(pp)) hijos.set(pp, []); hijos.get(pp).push(+p);
    if (fs.readFileSync(`/proc/${p}/cmdline`, 'latin1').includes(`\0SteamLaunch\0AppId=${id}\0`)) r.push(+p);
  } catch { /* ya no está */ }
  if (raices) return r; const o = new Set(), baja = p => { for (const h of hijos.get(p) || []) if (!o.has(h)){ o.add(h); baja(h); } }; r.forEach(baja); return [...o];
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
     'avance' {tipo, pc} progreso de un paso largo
     'fallo' {tipo, det} Steam no lo abrió y ya dijo por qué
     'abierto' {ya}     el juego ha arrancado; ya: ya tiene su ventana delante; estaba: lo estaba de antes
     'ventana' {hay}    el juego muestra o deja de mostrar ventanas
     'cerrado'          el juego ha terminado
     'nada'             no llegó a abrirse */
const SESION = /iniciar? ses|inicio de ses|sign ?in|log ?in|steam guard/i;
function crearPartida({ avisar, anotar = () => {}, root = () => '', ventanas = null, propia = () => false, mirar = abierto, procesos = arbol, paso = 250, firme = 1800, lento = 12000, quieto = 45000, largo = 4 * 6e4, tope = 15 * 6e4, repasos = [0, 900, 1800, 3500], corre = hayProceso }){
  let turno = 0, p = null; const pausa = ms => new Promise(r => setTimeout(r, ms));
  async function lista(q, ids){
    const antes = q.lista; q.lista = ids; if (!antes){ ids.forEach(i => q.previas.add(i)); q.lista0(); return; }
    let cambia = false; for (const i of [...q.juego]) if (!ids.includes(i)){ q.juego.delete(i); cambia = true; }
    for (const i of ids){
      if (antes.includes(i) || (q.previas.has(i) && !q.ocultas.has(i)) || propia(i)) continue;
      let d = await ventanas.datosDe(i); if (d && !d.clase){ await pausa(60); d = await ventanas.datosDe(i); } if (q !== p || !d) continue;
      if (d.steam && SESION.test(d.titulo || '')){ anotar(`juego ${q.id}: Steam pide iniciar sesión`); continue; }      /* eso solo se puede hacer en su ventana */
      if (d.steam){ if (!q.ver && !q.visto){ if (!q.ocultas.has(i)) anotar(`juego ${q.id}: se oculta la ventana de Steam «${d.titulo}»`); q.ocultas.add(i); await (q.puente && ventanas.aBandeja ? ventanas.aBandeja(i) : ventanas.ocultar(i)); } else if (q.ver) q.ocultas.add(i); }
      else if (!/^(launcher|electron)/i.test(d.clase) && q.lista.includes(i)){ q.juego.add(i); cambia = true; llenar(q, i, d).catch(() => {}); }
    }
    if (cambia) ventanaJuego(q);
  }
  /* Un juego que se abre en una ventana suelta pasa a ocupar la pantalla. Mientras carga, alguno se recoloca: se repasa unos segundos y después
     manda lo que el usuario elija dentro del juego. Solo ventanas que sean suyas, por su clase o por su proceso; un número de proceso que no existe
     aquí es el de un juego metido en la caja de Steam, que lleva su propia cuenta */
  async function llenar(q, i, d){
    if (!ventanas.completa || !(d.clase === 'steam_app_' + q.id || (d.pid && (procesos(q.id).includes(d.pid) || !corre(d.pid))))) return; let n = 0;
    for (const ms of repasos){ await pausa(ms); if (q !== p || q.apartado || !q.juego.has(i)) return; if (await ventanas.completa(i) === 'si' && !n++) anotar(`juego ${q.id}: se abrió en una ventana; se pone a pantalla completa`); }
  }
  /* Los juegos que abren varias ventanas seguidas se cuentan como uno: lo que importa es si hay alguna */
  function ventanaJuego(q){ const hay = q.juego.size > 0; if (hay) q.visto = true; if (q.abierto && hay !== q.hay){ q.hay = hay; avisar(q.id, 'ventana', { hay }); } }
  function soltar(q){ if (q.dejar) q.dejar(); if (p === q) p = null; }
  return {
    /* Se sabe qué ventanas había antes de pedirle nada a Steam: las que salgan después son suyas o del juego */
    async preparada(){ if (p && ventanas) await Promise.race([p.lista1, pausa(1200)]); },
    /* puente: { leer, seguir, cancelar, soltar, avance }, la conexión con Steam; sin él se lee su registro */
    async seguir(id, puente = null){
      const mi = ++turno; if (p) soltar(p); const estaba = mirar(id);
      const q = p = { id, lista: null, previas: new Set(), ocultas: new Set(), juego: new Set(), ver: false, visto: false, abierto: false, hay: false, dejar: null, activa: '', puente, accion: 0 }; q.lista1 = new Promise(r => { q.lista0 = r; });
      let cola = Promise.resolve(); if (ventanas) q.dejar = ventanas.mirarLista(l => { cola = cola.then(() => lista(q, l)).catch(() => {}); });
      if (estaba && ventanas){                               /* ya estaba abierto: sus ventanas se reconocen por su clase o por su proceso */
        await Promise.race([q.lista1, pausa(1200)]); const ps = new Set(procesos(id)); for (const i of q.lista || []){ const d = await ventanas.datosDe(i); if (d && !d.steam && (d.clase === 'steam_app_' + id || (d.pid && ps.has(d.pid)))) q.juego.add(i); }
        q.visto = q.juego.size > 0; if (mi !== turno) return soltar(q);
      }
      const leer = puente ? puente.leer : crearLector(root(), id), t0 = Date.now(); let t = t0, tT = t0, tarea = '', espera = null, pregunta = '', avisado = '', acabo = 0, tA = 0;
      const listo = () => { espera = null; if (pregunta){ pregunta = ''; if (q.ver){ q.ver = false; for (const i of q.ocultas) if ((q.lista || []).includes(i)) ventanas.ocultar(i); } avisar(id, 'respondida'); } };
      while (!mirar(id)){
        await pausa(paso); if (mi !== turno) return soltar(q);
        for (const x of leer()){
          t = Date.now(); if (x.a) q.accion = x.a; if (x.que === 'espera'){ espera = { tipo: x.tipo, t }; continue; }
          if (puente){
            if (x.que === 'pregunta'){ if (q.ver) continue; pregunta = x.tipo; anotar(`juego ${id}: Steam pregunta: ${x.tipo}${/^[a-z]{1,24}$/.test(x.det || '') ? ' ' + x.det : ''}`); avisar(id, 'pregunta', { tipo: x.tipo, det: x.det, datos: x.datos }); continue; }
            if (x.que === 'fallo'){ anotar(`juego ${id}: Steam falla en ${tarea || 'inicio'}: ${x.tipo}`); avisar(id, 'fallo', { tipo: x.tipo, det: x.det }); return soltar(q); }
            if (x.que === 'fin' || (x.que === 'paso' && x.tipo === 'Failed')){ if (x.tipo) tarea = x.tipo; acabo = acabo || t; continue; }
          }
          if (x.que === 'fallo'){ anotar(`juego ${id}: Steam falla en ${tarea}: ${x.tipo}`); pregunta = 'fallo'; avisar(id, 'pregunta', { tipo: 'fallo' }); continue; }
          listo(); if (x.que === 'paso'){ tarea = x.tipo; tT = t; avisado = ''; avisar(id, 'paso', { tipo: tarea }); }
        }
        /* Steam se contesta solo muchas esperas en el mismo segundo: solo cuentan las que se mantienen */
        if (puente){
          const n = Date.now();
          /* Steam dio la apertura por terminada: si no fue bien, no hay nada que esperar; si fue bien, el juego tiene que aparecer enseguida */
          if (acabo && n - acabo > (/^(Completed|CreatingProcess|WaitingGameWindow)$/.test(tarea) ? largo / 4 : 1500)){ if (!mirar(id)){ if (tarea === 'Failed') avisar(id, 'fallo', { tipo: '', det: '' }); else avisar(id, 'nada'); return soltar(q); } }
          if (/^(ProcessingShaderCache|Downloading|DelayLaunch)/.test(tarea) && n - tA > 700){ tA = n; puente.avance(q.accion).then(g => { if (g && g.total > 0 && q === p && !q.abierto) avisar(id, 'avance', { tipo: tarea, pc: Math.min(100, Math.floor(g.hecho * 100 / g.total)) }); }).catch(() => {}); }
          /* Un paso que se alarga: se cuenta cuál es y se puede cancelar */
          const k = tarea || 'inicio'; if (!pregunta && !acabo && avisado !== k && !/^(ProcessingShaderCache|Downloading|DelayLaunch|RunningInstallScript|CreatingProcess|WaitingGameWindow)/.test(k) && n - tT > (/Cloud|inicio/.test(k) ? lento : quieto)){ avisado = k; anotar(`juego ${id}: «${k}» tarda`); avisar(id, 'pregunta', { tipo: 'lento', det: k }); }
          if (n - t0 > tope){ avisar(id, 'nada'); return soltar(q); } continue;
        }
        const n = Date.now(), tipo = espera && espera.tipo !== 'CreatingProcess' && n - espera.t > firme ? espera.tipo : n - t > (LARGOS.test(tarea) ? largo : quieto) ? 'quieto' : '';
        if (tipo && !pregunta){ pregunta = tipo; anotar(`juego ${id}: ${tipo === 'quieto' ? `sin avances en «${tarea || 'inicio'}»` : `Steam espera respuesta: ${tipo}`}`); avisar(id, 'pregunta', { tipo }); }
        if (n - t0 > tope){ avisar(id, 'nada'); return soltar(q); }
      }
      if (mi !== turno) return soltar(q); q.ver = false; q.abierto = true; q.hay = q.juego.size > 0; avisar(id, 'abierto', { ya: q.hay || estaba, estaba });
      const raiz = procesos(id, true) || []; while (raiz.length && sigue(raiz, id) || mirar(id)){ await pausa(paso * 2); if (mi !== turno) return soltar(q); }
      soltar(q); avisar(id, 'cerrado');
    },
    /* El usuario quiere ver la ventana de Steam. Devuelve si había alguna */
    async mostrar(){ const q = p; if (!q || !ventanas) return false; q.ver = true; let ok = false; for (const i of q.ocultas) ok = await ventanas.mostrar(i) || ok; return ok; },
    /* Respuesta a la última pregunta */
    async contestar(v){ const q = p; return !!(q && q.puente && q.accion && await q.puente.seguir(q.accion, v)); },
    /* La enseña Steam en su ventana, porque el launcher no sabe dibujarla */
    async enSteam(){ const q = p; if (!q || !q.puente) return false; q.ver = true; return await q.puente.soltar() > 0; },
    /* …o prefiere no seguir. Con conexión se cancela de verdad. Sin ella solo se puede si la pregunta tiene ventana propia: cerrar la
       principal de Steam no cancela nada y el siguiente intento se quedaría esperando detrás de este. Entonces devuelve false */
    async descartar(){
      const q = p; if (!q || (!ventanas && !q.puente)) return false; if (q.puente){ if (q.accion) await q.puente.cancelar(q.accion); turno++; soltar(q); avisar(q.id, 'nada'); return true; }
      const d = []; for (const i of q.ocultas) d.push(await ventanas.datosDe(i)); if (d.some(x => x && /^Steam$/i.test(x.titulo))) return false; q.ver = true; for (const i of q.ocultas) await ventanas.cerrar(i); if (!q.abierto){ turno++; soltar(q); avisar(q.id, 'nada'); } return true; },
    /* ===== Botón Home: apartar el juego y volver a él ===== */
    get id(){ return p && p.abierto ? p.id : ''; }, get puente(){ return !!(p && p.puente); },
    /* El juego está delante: su ventana es la activa */
    /* otras: ventanas de Steam. Si una acaba de ponerse encima, el que estaba delante era el juego */
    async delante(otras = []){ const q = p; if (!q || !q.abierto || !ventanas) return false; const a = await ventanas.activa(); if (q.juego.has(a)){ q.activa = a; return true; } if (q.apartado || !q.juego.size || !otras.includes(a)) return false; if (!q.juego.has(q.activa)) q.activa = [...q.juego].at(-1); return true; },
    get ventanas(){ return p && p.abierto ? [...p.juego] : []; },
    get ventana(){ return p ? p.activa : ''; },
    /* traer(): intenta poner delante el launcher sin tocar el juego. Si el escritorio no lo permite, se minimiza el juego y el launcher
       queda a la vista. El juego sigue en marcha detrás */
    async apartar({ traer = async () => false } = {}){
      const q = p; if (!q || !q.abierto || !ventanas) return false; q.apartado = true; if (!await traer()) for (const i of q.juego) await ventanas.minimizar(i); return true;
    },
    async volver(){
      const q = p; if (!q || !q.abierto) return false; q.apartado = false; if (!ventanas || !q.juego.size) return false;
      const l = [...q.juego], a = q.juego.has(q.activa) ? q.activa : l.at(-1); for (const i of l) if (i !== a) await ventanas.activar(i); q.activa = a; await ventanas.activar(a); return true;
    },
    /* Cerrar el juego: primero se le pide a su ventana, como con la X; si no hace caso, se termina */
    async cerrar({ amable = 7000, firme: f2 = 4000 } = {}){
      const q = p; if (!q || !q.abierto) return true; q.apartado = false; const id = q.id, hasta = async ms => { const t = Date.now(); while (Date.now() - t < ms){ if (!mirar(id)) return true; await pausa(150); } return !mirar(id); };
      const mata = s => { for (const x of procesos(id)) try { process.kill(x, s); } catch { /* ya no está */ } };
      if (ventanas) for (const i of q.juego) await ventanas.pedirCierre(i); if (q.juego.size && await hasta(amable)) return true; if (q.puente && q.puente.cerrarJuego && await q.puente.cerrarJuego(id) && await hasta(f2)) return true; anotar(`juego ${id}: no se cierra solo; se termina`); mata('SIGTERM'); if (await hasta(f2)) return true; mata('SIGKILL'); return hasta(f2);
    },
    /* El usuario ha pedido otra cosa a Steam: sus ventanas dejan de ocultarse */
    dejarVer(){ if (p) p.ver = true; }, parar(){ turno++; if (p) soltar(p); }
  };
}
module.exports = { crearPartida, crearLector, abierto, enMarcha, arbol };
