'use strict';
/* Crea una carpeta personal con una instalación de Steam mínima, para probar sin Steam */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const YO = '76561198000000001', OTRO = '76561198000000002', ID32 = '39734273';
const w = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };
const acf = (id, name, o = {}) => `"AppState"\n{\n\t"appid"\t\t"${id}"\n\t"name"\t\t"${name}"\n\t"StateFlags"\t\t"${o.flags ?? 4}"\n\t"SizeOnDisk"\t\t"${o.size ?? 15200000000}"\n\t"LastOwner"\t\t"${o.owner ?? YO}"\n\t"BytesToDownload"\t\t"${o.todo ?? 0}"\n\t"BytesDownloaded"\t\t"${o.done ?? 0}"\n\t"UserConfig"\n\t{\n\t\t"language"\t\t"spanish"\n\t}\n}\n`;
function crear(ahora = Math.floor(Date.now() / 1000)){
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'steam-falso-')), root = path.join(home, '.local/share/Steam'), disco2 = path.join(home, 'disco 2');
  w(path.join(root, 'steamapps/libraryfolders.vdf'), `"libraryfolders"\n{\n\t"0"\n\t{\n\t\t"path"\t\t"${root}"\n\t}\n\t"1"\n\t{\n\t\t"path"\t\t"${disco2}"\n\t}\n\t"2"\n\t{\n\t\t"path"\t\t"/no/existe"\n\t}\n}\n`);
  const m = (d, id, ...a) => w(path.join(d, `steamapps/appmanifest_${id}.acf`), acf(id, ...a));
  m(root, 1145360, 'Hades'); m(root, 524220, 'NieR:Automata™', { size: 50000000000, flags: 6 });
  m(root, 774361, 'Blasphemous', { flags: 1026, todo: 1000, done: 420 });
  m(root, 1493710, 'Proton Experimental'); m(root, 228980, 'Steamworks Common Redistributables');
  m(disco2, 367520, 'Hollow Knight', { owner: OTRO, size: 7600000000 });
  w(path.join(root, 'config/loginusers.vdf'), `"users"\n{\n\t"${OTRO}"\n\t{\n\t\t"PersonaName"\t\t"Otra"\n\t\t"MostRecent"\t\t"0"\n\t}\n\t"${YO}"\n\t{\n\t\t"PersonaName"\t\t"Freddy \\"F\\""\n\t\t"MostRecent"\t\t"1"\n\t}\n}\n`);
  w(path.join(root, `userdata/${ID32}/config/localconfig.vdf`), `"UserLocalConfigStore"\n{\n\t"Software"\n\t{\n\t\t"Valve"\n\t\t{\n\t\t\t"Steam"\n\t\t\t{\n\t\t\t\t"apps"\n\t\t\t\t{\n\t\t\t\t\t"1145360"\n\t\t\t\t\t{\n\t\t\t\t\t\t"LastPlayed"\t\t"${ahora - 86400}"\n\t\t\t\t\t\t"Playtime"\t\t"2890"\n\t\t\t\t\t}\n\t\t\t\t\t"367520"\n\t\t\t\t\t{\n\t\t\t\t\t\t"LastPlayed"\t\t"${ahora - 86400 * 20}"\n\t\t\t\t\t\t"Playtime"\t\t"36"\n\t\t\t\t\t}\n\t\t\t\t}\n\t\t\t}\n\t\t}\n\t}\n}\n`);
  return { home, root, disco2, acf, w };
}
/* Escribe datos en el formato binario de Valve */
function kv(o, tabla){
  const nom = k => { if (!tabla) return Buffer.from(k + '\0'); let i = tabla.indexOf(k); if (i < 0) i = tabla.push(k) - 1; const b = Buffer.alloc(4); b.writeUInt32LE(i); return b; };
  const p = []; for (const [k, v] of Object.entries(o)){
    if (v && typeof v === 'object') p.push(Buffer.from([0]), nom(k), kv(v, tabla));
    else if (typeof v === 'number'){ const b = Buffer.alloc(4); b.writeInt32LE(v); p.push(Buffer.from([2]), nom(k), b); }
    else p.push(Buffer.from([1]), nom(k), Buffer.from(String(v) + '\0'));
  }
  p.push(Buffer.from([8])); return Buffer.concat(p);
}
function appinfo(juegos, version = 0x29){
  const tabla = version === 0x29 ? [] : null, u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; }, cuerpo = [];
  for (const [id, o] of Object.entries(juegos)){ const d = kv({ appinfo: o }, tabla), cab = Buffer.alloc(version === 0x27 ? 40 : 60); cuerpo.push(u32(+id), u32(cab.length + d.length), cab, d); }
  cuerpo.push(u32(0)); const c = Buffer.concat(cuerpo), cab = [u32(0x07564400 + version), u32(1)];
  if (!tabla) return Buffer.concat([...cab, c]);
  const pos = Buffer.alloc(8); pos.writeBigInt64LE(BigInt(16 + c.length)); return Buffer.concat([...cab, pos, c, u32(tabla.length), ...tabla.map(t => Buffer.from(t + '\0'))]);
}
/* Formato de diciembre de 2026: 256 archivos. Devuelve { nombre: contenido } */
function trozos(juegos, trozo){
  const u32 = (...l) => { const b = Buffer.alloc(4 * l.length); l.forEach((n, i) => b.writeUInt32LE(n >>> 0, i * 4)); return b; }, por = {}, out = {};
  for (const [id, o] of Object.entries(juegos)) (por[trozo(+id)] ||= []).push([+id, o]);
  for (const [k, l] of Object.entries(por)){
    const tabla = [], datos = [], ind = []; let pos = 0;
    for (const [id, o] of [[7, { common: { name: 'Otro' } }], ...l]){ const d = Buffer.concat([Buffer.alloc(20), kv({ appinfo: o }, tabla)]), extra = Buffer.alloc(50 + (id % 7)); ind.push(u32(id, pos, d.length, extra.length), extra); datos.push(d); pos += d.length; }
    const i = Buffer.concat(ind), t = Buffer.concat(tabla.map(x => Buffer.from(x + '\0'))), d = Buffer.concat(datos);
    out[`appinfo_${k}.vdf`] = Buffer.concat([u32(0x0756442A, 1, parseInt(k, 16), 256, l.length + 1, i.length, tabla.length, t.length, d.length, 0, 0), i, t, d]);
  }
  return out;
}
module.exports = { crear, kv, appinfo, trozos, ID32, YO };
