'use strict';
/* Avisa cuando un juego se abre de verdad. Steam puede preguntar antes varias cosas (permisos, opciones de inicio, la nube…) y no dice
   cuándo termina; lo que sí se ve es el proceso «reaper SteamLaunch AppId=…», que solo existe con el juego en marcha. Solo lee /proc. */
const fs = require('node:fs');
function abierto(id){
  let l = []; try { l = fs.readdirSync('/proc').filter(x => /^\d+$/.test(x)); } catch { return false; }
  return l.some(p => { let t; try { t = fs.readFileSync(`/proc/${p}/cmdline`, 'latin1'); } catch { return false; } return t.includes(`\0SteamLaunch\0AppId=${id}\0`) && !/iscriptevaluator/i.test(t); });   /* el evaluador prepara el juego la primera vez: todavía no es el juego */
}
/* avisar(id, estado): 'abierto' al arrancar y 'cerrado' al terminar. Solo se sigue un juego cada vez */
function crearVigia({ avisar, mirar = abierto, paso = 300, tope = 5 * 6e4 }){
  let turno = 0; const pausa = ms => new Promise(r => setTimeout(r, ms));
  return {
    async seguir(id){
      const mi = ++turno; if (mirar(id)) return;               /* ya estaba abierto: Steam solo lo trae al frente */
      const t0 = Date.now(); while (!mirar(id)){ await pausa(paso); if (mi !== turno || Date.now() - t0 > tope) return; }
      avisar(id, 'abierto'); while (mirar(id)){ await pausa(paso * 3); if (mi !== turno) return; } avisar(id, 'cerrado');
    }
  };
}
module.exports = { crearVigia, abierto };
