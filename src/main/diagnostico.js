'use strict';
/* Datos para el informe: lo último que anotó Steam al abrir juegos y al sincronizar, y lo que anotó el sistema antes del último reinicio.
   Todo de solo lectura. Se quitan los identificadores de cuenta, las direcciones de red y el nombre del usuario y del equipo. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const limpio = t => { let r = t.replace(/\b7656119\d{10}\b/g, '<cuenta>').replace(/\[?U:1:\d+\]?/g, '<cuenta>').replace(/\b\d{1,3}(\.\d{1,3}){3}(:\d+)?\b/g, '<ip>').replace(/\b(?:[0-9a-f]{1,4}:){4,7}[0-9a-f]{1,4}\b/gi, '<ip>').replace(/\b(?:[0-9a-f]{2}:){5}[0-9a-f]{2}\b/gi, '<mac>'); for (const [x, y] of [[os.homedir(), '~'], [os.hostname(), '<equipo>'], [os.userInfo().username, '<usuario>']]) if (x && x.length > 2) r = r.replaceAll(x, y); return r; };
/* Últimas líneas que cumplen el patrón, leyendo solo el final del archivo */
function cola(f, re, n, tope = 400000){ try { const t = fs.statSync(f).size, i = Math.max(0, t - tope), b = Buffer.alloc(t - i), h = fs.openSync(f, 'r'); try { fs.readSync(h, b, 0, b.length, i); } finally { fs.closeSync(h); } return b.toString('utf8').split('\n').filter(l => l.trim() && re.test(l)).slice(-n).map(l => l.slice(0, 260)); } catch { return []; } }
const orden = (c, a) => new Promise(r => execFile(c, a, { timeout: 5000, maxBuffer: 4e6 }, (e, t) => r(String(t || ''))));
async function diagnostico(root){
  const L = path.join(root || '/', 'logs'), o = [], sec = (t, l) => { if (l.length) o.push('', `== ${t}`, ...l); };
  for (const f of ['console_log.txt', 'console-linux.txt']) sec(`Steam: abrir juegos (${f})`, cola(path.join(L, f), /GameAction|ExecuteSteamURL|AppError|crash/i, 25));
  /* Cuándo pide Steam los sombreadores de cada juego: al instalarlo, al abrirlo o al cerrarlo */
  sec('Steam: sombreadores', cola(path.join(L, 'shader_log.txt'), /\bAppID \d+ exited|bucket|Queuing|download job|Starting (replay|processing)|disabled|canceled|No current/i, 45));
  sec('Steam: nube', cola(path.join(L, 'cloud_log.txt'), /fail|error|conflict|timeout|pending|offline|AppID/i, 15));
  sec('Steam: conexión', cola(path.join(L, 'connection_log.txt'), /Logged|disconnect|offline|fail|error|timeout|Connect/i, 15));
  /* Con «-b -1» se leen los del arranque anterior: lo último que pasó antes de un reinicio inesperado */
  const arr = (await orden('journalctl', ['--list-boots', '--no-pager'])).trim().split('\n').filter(l => /^\s*-?\d+\s/.test(l)).slice(-4).map(l => l.trim().replace(/\s[0-9a-f]{32}\s/, ' ')); sec('Arranques del PC', arr);
  sec('Sistema: últimos avisos antes del último reinicio', (await orden('journalctl', ['-b', '-1', '-p', 'warning', '-n', '30', '--no-pager', '-o', 'short-iso'])).trim().split('\n').filter(l => l && !/^--/.test(l)).map(l => l.slice(0, 260)));
  sec('Sistema: últimas líneas antes del último reinicio', (await orden('journalctl', ['-b', '-1', '-n', '15', '--no-pager', '-o', 'short-iso'])).trim().split('\n').filter(l => l && !/^--/.test(l)).map(l => l.slice(0, 200)));
  try { const m = fs.readFileSync('/proc/meminfo', 'utf8'), k = x => Math.round((m.match(new RegExp(x + ':\\s+(\\d+)')) || [])[1] / 1024) || 0; sec('Memoria', [`total ${k('MemTotal')} MB · libre ${k('MemAvailable')} MB · intercambio libre ${k('SwapFree')} MB`]); } catch { /* sin datos */ }
  return limpio(o.join('\n'));
}
module.exports = { diagnostico, limpio, cola };
