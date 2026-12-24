'use strict';
/* Imágenes que pone el usuario (banner, imagen de logros, fondo de pantalla) y fondos en vídeo, incluidos los de Wallpaper Engine */
const fs = require('node:fs');
const path = require('node:path');
const TIPOS = { banner: 'banner', cabecera: 'cabecera', fondo: 'fondo' }, VIDEO = /\.(mp4|webm|m4v)$/i, MIME = { '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm' };

function crearFondos({ dir }){
  const mias = path.join(dir, 'mias'), fV = path.join(dir, 'fondo.json'); let we = [];
  const archivo = (id, tipo) => /^\d{1,10}$/.test(String(id)) && Object.hasOwn(TIPOS, tipo) ? path.join(mias, `${id}_${tipo}.jpg`) : null;
  /* Recibe la imagen ya recortada por la interfaz, en JPEG */
  function guardar(id, tipo, datos){
    const f = archivo(id, tipo), m = typeof datos === 'string' && datos.length < 16e6 && datos.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/); if (!f || !m) return false;
    try { fs.mkdirSync(mias, { recursive: true }); fs.writeFileSync(f + '.tmp', Buffer.from(m[1], 'base64')); fs.renameSync(f + '.tmp', f); return true; } catch { return false; }
  }
  function quitar(id, tipo){ const f = archivo(id, tipo); if (!f) return false; fs.rmSync(f, { force: true }); return true; }
  const ruta = (id, tipo) => { const f = archivo(id, tipo); return f && fs.existsSync(f) ? f : null; };
  const video = () => { try { const v = JSON.parse(fs.readFileSync(fV, 'utf8')).video; return VIDEO.test(v) && fs.existsSync(v) ? v : null; } catch { return null; } };
  function ponerVideo(f){ if (f === null){ fs.rmSync(fV, { force: true }); return true; } if (!VIDEO.test(f) || !fs.existsSync(f)) return false; try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(fV, JSON.stringify({ video: f })); return true; } catch { return false; } }
  /* Respuesta por trozos, que es como el reproductor pide los vídeos */
  function servirVideo(rango){
    const f = video(); if (!f) return new Response(null, { status: 404 });
    const t = fs.statSync(f).size, m = String(rango || '').match(/^bytes=(\d*)-(\d*)$/), a = m && m[1] ? +m[1] : 0, b = Math.min(t - 1, m && m[2] ? +m[2] : m ? a + 4194303 : t - 1); if (a >= t) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${t}` } });
    const { Readable } = require('node:stream');
    return new Response(Readable.toWeb(fs.createReadStream(f, { start: a, end: b })), { status: m ? 206 : 200, headers: { 'content-type': MIME[path.extname(f).toLowerCase()], 'content-length': String(b - a + 1), 'accept-ranges': 'bytes', ...(m ? { 'content-range': `bytes ${a}-${b}/${t}` } : {}) } });
  }
  /* Fondos de Wallpaper Engine descargados en este PC. Solo los de vídeo: los demás necesitan el programa. La interfaz recibe un número, nunca la ruta */
  function wallpaperEngine(dirs){
    we = [];
    for (const d of dirs){
      const base = path.join(d, 'workshop/content/431960'); let l = []; try { l = fs.readdirSync(base); } catch { continue; }
      for (const n of l.slice(0, 500)) try {
        const c = path.join(base, n), p = JSON.parse(fs.readFileSync(path.join(c, 'project.json'), 'utf8')), v = path.join(c, String(p.file || '')), im = path.join(c, String(p.preview || ''));
        if (/^video$/i.test(p.type) && VIDEO.test(v) && v.startsWith(c + path.sep) && fs.existsSync(v)) we.push({ n: String(p.title || 'Fondo').replace(/[<>"]/g, ''), v, im: im.startsWith(c + path.sep) && /\.(jpe?g|png|gif|webp)$/i.test(im) && fs.existsSync(im) ? im : null });
      } catch { /* carpeta incompleta */ }
    }
    return we.map((x, i) => ({ i, n: x.n }));
  }
  return { guardar, quitar, ruta, video, ponerVideo, servirVideo, wallpaperEngine, deWe: i => we[i] || null };
}
module.exports = { crearFondos };
