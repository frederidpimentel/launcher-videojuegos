'use strict';
/* Tienda de Steam. Todo sale de direcciones públicas de la tienda, sin clave: listas, precios de tu región, fichas e imágenes.
   Lo recibido se conserva un rato en memoria, y las fichas y la portada de la tienda también en disco. */
const idioma = require('./idioma'), { tx } = idioma;
const fs = require('node:fs');
const path = require('node:path');
const DIAS = 30 * 864e5, RATO = 20 * 6e4;
const TIENDA = 'https://store.steampowered.com/', IMG = 'https://shared.fastly.steamstatic.com/store_item_assets/';
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', reg: '®', trade: '™', copy: '©', ndash: '–', mdash: '—', hellip: '…' };
const entidades = t => t.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => { if (e[0] !== '#') return ENT[e.toLowerCase()] ?? m; const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; });
/* Texto seguro para la interfaz: sin etiquetas y sin signos que puedan crearlas */
const limpio = t => entidades(String(t || '').replace(/<[^>]*>/g, ' ')).replace(/[<>]/g, '').replace(/"/g, '”').replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
const esImagen = u => /^https:\/\/[\w.-]+\.(steamstatic\.com|akamaihd\.net|steamcontent\.com)\//.test(u || '') ? u : '';

/* Espacio que pide el juego en sus requisitos, en texto («5 GB») */
function espacio(d){ const m = JSON.stringify([d.pc_requirements, d.linux_requirements]).match(/(?:Almacenamiento|Storage|Disco duro|Hard (?:Drive|Disk)[^:]{0,12})[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*(GB|MB)/i); return m ? `${m[1].replace('.', ',')} ${m[2].toUpperCase()}` : ''; }
/* Idioma: 2 con voces en español, 1 solo textos. La tienda marca con un asterisco los que tienen voces */
function espanol(t){ const l = String(t || '').split(/<br|\n/)[0].split(',').filter(x => x.toLowerCase().includes(idioma.raiz)); return l.some(x => x.includes('*')) ? 2 : l.length ? 1 : 0; }
/* ===== Ficha corta de los juegos de la biblioteca ===== */
function reducir(d){
  return {
    dev: limpio((d.developers || [])[0]), editor: limpio((d.publishers || [])[0]),
    fecha: limpio(d.release_date && d.release_date.date), generos: (d.genres || []).slice(0, 2).map(g => limpio(g.description)), gens: (d.genres || []).map(g => limpio(g.description)).filter(Boolean),
    resumen: limpio(d.short_description), cats: (d.categories || []).map(c => +c.id).filter(Number.isFinite), tam: espacio(d), esp: espanol(d.supported_languages), lin: !!(d.platforms || {}).linux
  };
}

/* ===== Lista de resultados de la búsqueda de Steam (HTML) ===== */
function leerResultados(html){
  const out = [];
  for (const t of String(html || '').split(/<a\s/).slice(1)){
    const id = (t.match(/data-ds-appid="(\d+)"/) || [])[1]; if (!id || /data-ds-bundleid=/.test(t)) continue;
    const c = (cl, tag = '[a-z]+') => limpio((t.match(new RegExp(`<${tag}[^>]*class="[^"]*\\b${cl}\\b[^"]*"[^>]*>([\\s\\S]*?)</`)) || [])[1]);
    const n = c('title', 'span'); if (!n) continue;
    const cent = +(t.match(/data-price-final="(\d+)"/) || [])[1], off = +(t.match(/data-discount="(\d+)"/) || [])[1] || 0, res = limpio(entidades((t.match(/data-tooltip-html="([^"]*)"/) || [])[1] || ''));
    const fin = c('discount_final_price', 'div') || c('search_price', 'div');
    out.push({ id, t: n, off, p: cent === 0 && fin ? tx('Gratis') : fin, p0: off ? c('discount_original_price', 'div') : '', date: c('search_released', 'div'), linux: /platform_img linux/.test(t),
      rate: +(res.match(/(\d{1,3})\s*%/) || [])[1] || 0, capsula: esImagen(entidades((t.match(/<img[^>]+src="([^"]+)"/) || [])[1] || '')) });
  }
  return [...new Map(out.map(g => [g.id, g])).values()];
}

/* Etiquetas de Steam que se ofrecen en Explorar */
const GENEROS = [[19, 'Acción'], [21, 'Aventura'], [122, 'Rol'], [1628, 'Metroidvania'], [1716, 'Roguelike'], [29482, 'Souls-like'], [1695, 'Mundo abierto'], [1662, 'Supervivencia'], [1667, 'Terror'], [1625, 'Plataformas'],
  [1664, 'Puzles'], [9, 'Estrategia'], [599, 'Simulación'], [492, 'Indie'], [699, 'Carreras'], [701, 'Deportes'], [1743, 'Lucha'], [1685, 'Cooperativo'], [3859, 'Multijugador'], [113, 'Gratis']];
/* Género de la ficha → etiqueta de la tienda */
const ETIQ = { 1: 19, 25: 21, 3: 122, 2: 9, 28: 599, 23: 492, 9: 699, 18: 701, 4: 597, 29: 128 };
const LISTAS = {
  ofertas: { specials: 1 }, novedades: { filter: 'popularnew', sort_by: 'Released_DESC' }, vendidos: { filter: 'topsellers' }, proximos: { filter: 'popularcomingsoon' }
};

function crearTienda({ dir, pedir, espera = 1700, ahora = Date.now }){
  const suf = () => idioma.id === 'spanish' ? '' : '-' + idioma.id; let file = path.join(dir, `fichas${suf()}.json`), fInicio = path.join(dir, `tienda${suf()}.json`);
  const leer = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) || {}; } catch { return {}; } };
  const guardar = (f, o) => { try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); } catch { /* disco lleno: solo se pierde la copia */ } };
  let cache = leer(file); const mem = new Map(), assets = new Map(), capsulas = new Map(), detalles = new Map();
  /* Con otro idioma, fichas aparte y nada de lo que hubiera en memoria */
  function otroIdioma(){ file = path.join(dir, `fichas${suf()}.json`); fInicio = path.join(dir, `tienda${suf()}.json`); cache = leer(file); for (const m of [mem, assets, capsulas, detalles]) m.clear(); }
  let cola = Promise.resolve();
  const json = async u => { const r = await pedir(u); if (!r.ok) throw new Error('http ' + r.status); return r.json(); };
  /* Una respuesta guardada durante un rato; si falla, no se guarda */
  const rato = (k, f, dura = RATO) => { const c = mem.get(k); if (c && ahora() - c.t < dura) return c.v; const v = f(); mem.set(k, { t: ahora(), v }); v.catch(() => { if ((mem.get(k) || {}).v === v) mem.delete(k); }); return v; };

  /* Datos completos de un juego. La tienda limita estas consultas, así que van en fila; las que pide la persona pasan delante */
  let urgente = Promise.resolve();
  const consultar = id => json(`${TIENDA}api/appdetails?appids=${id}&l=${idioma.id}`).then(j => { const x = j && j[id]; return x && x.success && x.data ? x.data : null; });
  const traer = async id => {
    const c = cache[id]; if (c && ahora() - c.t < DIAS && (!c.d || 'esp' in c.d)) return c.d;
    try {
      await urgente.catch(() => {});
      const x = await consultar(id), d = x ? reducir(x) : null; cache[id] = { t: ahora(), d }; guardar(file, cache);
      await new Promise(f => setTimeout(f, espera));
      return d;
    } catch { return c ? c.d : null; }                          /* sin conexión: se usa lo guardado */
  };
  const ficha = id => (cola = cola.then(() => traer(id)));

  /* Imágenes, descripción y etiquetas de varios juegos a la vez */
  async function enriquecer(ids, con = {}){
    const faltan = ids.filter(i => !assets.has(i)).slice(0, 100), out = new Map(); if (!faltan.length && !con.todo) return out;
    const q = { ids: (con.todo ? ids.slice(0, 100) : faltan).map(i => ({ appid: +i })), context: { language: idioma.id, country_code: con.pais || 'US' }, data_request: { include_assets: true, include_basic_info: true, include_reviews: true, include_release: true, include_platforms: true, include_tag_count: 6 } };
    try {
      const j = await json('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + encodeURIComponent(JSON.stringify(q)));
      for (const it of (j.response || {}).store_items || []){ const id = String(it.appid || it.id || ''); if (!id) continue; assets.set(id, it.assets || {}); out.set(id, it); }
    } catch { /* sin estos datos se usan las direcciones clásicas */ }
    return out;
  }
  const deItem = (id, it) => { const b = it.best_purchase_option || {}, r = (it.reviews || {}).summary_filtered || {}; return { id, t: limpio(it.name), off: +b.discount_pct || 0, p: it.is_free ? tx('Gratis') : limpio(b.formatted_final_price), p0: b.discount_pct ? limpio(b.formatted_original_price) : '', date: '', linux: !!((it.platforms || {}).steamos_linux || (it.platforms || {}).steamos_native), rate: +r.percent_positive || 0, d: limpio((it.basic_info || {}).short_description) }; };
  const fechaDe = s => new Date(s * 1000).toLocaleDateString(idioma.web, { day: 'numeric', month: 'short', year: 'numeric' });
  /* Nombres de las etiquetas de Steam en español */
  const nombresEt = () => rato('etiquetas', async () => new Map((await json(TIENDA + 'tagdata/populartags/' + idioma.id)).map(t => [+t.tagid, limpio(t.name)])), 864e5).catch(() => new Map(GENEROS.map(([k, n]) => [k, tx(n)])));

  async function buscar(params, n = 50){
    const u = new URL(TIENDA + 'search/results/'); for (const [k, v] of Object.entries({ query: '', start: 0, count: Math.max(25, n), category1: 998, infinite: 1, l: idioma.id, ...params })) u.searchParams.set(k, v);
    const j = await json(u.toString()), l = leerResultados(j.results_html).slice(0, n);
    l.forEach(g => { if (g.capsula) capsulas.set(g.id, g.capsula); });
    const m = await enriquecer(l.map(g => g.id)); l.forEach(g => { const it = m.get(g.id); if (it) g.d = limpio((it.basic_info || {}).short_description); });
    return l.map(({ capsula, ...g }) => g);
  }
  const lista = (nombre, tags) => nombre === 'tags' ? rato('tags' + tags, () => buscar(tags ? { tags } : LISTAS.vendidos)) : rato(nombre, () => buscar(LISTAS[nombre]));
  const texto = q => rato('q' + q.toLowerCase(), () => buscar({ term: q }), 5 * 6e4);

  /* Etiquetas que mejor describen un juego */
  async function etiquetas(id){
    const it = (await enriquecer([id], { todo: true })).get(id), t = it && (it.tags || []).slice().sort((a, b) => (b.weight || 0) - (a.weight || 0)).map(x => +x.tagid).filter(Boolean);
    if (t && t.length) return t.slice(0, 2);
    const d = await consultar(id).catch(() => null); return ((d && d.genres) || []).map(g => ETIQ[g.id]).filter(Boolean).slice(0, 2);
  }
  /* Etiquetas de la tienda y compatibilidad con Steam Deck de toda la biblioteca, de cien en cien */
  const marcas = ids => rato('marcas' + ids.length + ids[0], async () => {
    const nom = await nombresEt(), o = {}; for (let i = 0; i < Math.min(ids.length, 2000); i += 100) for (const [id, it] of await enriquecer(ids.slice(i, i + 100), { todo: true })) o[id] = { et: (it.tags || []).slice().sort((a, b) => (b.weight || 0) - (a.weight || 0)).map(t => nom.get(+t.tagid)).filter(Boolean).slice(0, 8), deck: +(it.platforms || {}).steam_deck_compat_category || 0 };
    if (ids.length && !Object.keys(o).length) throw new Error('sin datos'); return o;
  }, 864e5);
  async function porqueJugaste(id, tuyos){
    const t = await etiquetas(id); if (!t.length) return [];
    return (await lista('tags', t.join(','))).filter(g => g.id !== id && !tuyos.has(g.id));
  }

  /* Portada de la tienda. jugados: [{id, name}] de más a menos horas. Sin conexión se devuelve la última guardada */
  async function inicio(jugados = [], tuyos = new Set()){
    const pr = Object.keys(LISTAS).map(k => lista(k)), r = await Promise.allSettled(pr), v = Object.fromEntries(Object.keys(LISTAS).map((k, i) => [k, r[i].status === 'fulfilled' ? r[i].value : []]));
    if (!Object.values(v).some(l => l.length)){ const c = leer(fInicio); return c.v ? { ...c.v, viejo: true } : null; }
    const j = jugados[0], porque = j ? await rato('porque' + j.id, () => porqueJugaste(j.id, tuyos)).catch(() => []) : [];
    const rot = [], ya = new Set(); for (let i = 0; rot.length < 6 && i < 12; i++) for (const l of [v.vendidos, v.novedades]) if (l[i] && rot.length < 6 && !ya.has(l[i].id)){ ya.add(l[i].id); rot.push(l[i]); }
    const o = { rot, ...v, porque: porque.slice(0, 20), porqueDe: j ? j.name : '' }; guardar(fInicio, { t: ahora(), v: o }); return o;
  }
  async function recomendados(jugados, tuyos){
    const ls = await Promise.all(jugados.slice(0, 3).map(j => rato('porque' + j.id, () => porqueJugaste(j.id, tuyos)).catch(() => []))), out = new Map();
    for (let i = 0; i < 50; i++) for (const l of ls) if (l[i] && !out.has(l[i].id)) out.set(l[i].id, l[i]);
    return [...out.values()].slice(0, 48);
  }

  /* Ficha de la tienda, siempre con el precio del momento */
  const juego = id => rato('j' + id, () => {
    const p = urgente.catch(() => {}).then(() => consultar(id)); urgente = p;
    return p.then(async x => {
      if (!x) return null;
      const pr = x.price_overview || {}, rec = (x.recommendations || {}).total || 0;
      const g = { id, t: limpio(x.name), dev: limpio((x.developers || [])[0]), editor: limpio((x.publishers || [])[0]), d: limpio(x.short_description), tags: (x.genres || []).slice(0, 5).map(q => limpio(q.description)),
        date: limpio((x.release_date || {}).date), proximo: !!(x.release_date || {}).coming_soon, linux: !!(x.platforms || {}).linux, gratis: !!x.is_free, off: +pr.discount_percent || 0, p: x.is_free ? tx('Gratis') : limpio(pr.final_formatted), p0: pr.discount_percent ? limpio(pr.initial_formatted) : '',
        tam: espacio(x), resenas: rec, rate: 0, caps: Math.min(9, (x.screenshots || []).length), et: (x.genres || []).map(q => ETIQ[q.id]).filter(Boolean).slice(0, 2).join(',') };
      detalles.set(id, { cab: esImagen(x.header_image), caps: (x.screenshots || []).slice(0, 9).map(s => [esImagen(s.path_thumbnail), esImagen(s.path_full)]) });
      try { const q = (await json(`${TIENDA}appreviews/${id}?json=1&language=all&purchase_type=all&num_per_page=0&l=${idioma.id}`)).query_summary || {}; if (q.total_reviews){ g.rate = Math.round(q.total_positive / q.total_reviews * 100); g.resenas = q.total_reviews; g.rateT = limpio(q.review_score_desc); } } catch { /* sin reseñas */ }
      return g;
    });
  });

  /* fechas: cuándo se añadió cada juego. Los datos de más son para la vista de lista */
  async function deseos(ids, fechas = {}){
    if (!ids.length) return [];
    const nom = await nombresEt(), mas = (i, it) => { const r = (it.reviews || {}).summary_filtered || {}, l = it.release || {}, s = +l.steam_release_date || 0; return { ...deItem(i, it), date: l.is_coming_soon ? limpio(l.custom_release_date_message) || (s ? fechaDe(s) : tx('Próximamente')) : s ? fechaDe(s) : '', sale: s, res: limpio(r.review_score_label), resenas: +r.review_count || 0, cent: it.is_free ? 0 : +(it.best_purchase_option || {}).final_price_in_cents || null, et: (it.tags || []).slice().sort((a, b) => (b.weight || 0) - (a.weight || 0)).map(t => nom.get(+t.tagid)).filter(Boolean).slice(0, 5), anad: +fechas[i] || 0, anadT: fechas[i] ? fechaDe(fechas[i]) : '' }; };
    const m = new Map(); for (let i = 0; i < Math.min(ids.length, 500); i += 100) for (const [k, v] of await enriquecer(ids.slice(i, i + 100), { todo: true })) m.set(k, v); if (m.size) return ids.filter(i => m.has(i)).map(i => mas(i, m.get(i))).filter(g => g.t);
    const out = []; for (const i of ids.slice(0, 12)){ const g = await juego(i).catch(() => null); if (g) out.push(g); } return out;
  }

  /* ===== DLC y carrito ===== */
  const consulta = async (ids, datos, pais) => ((await json('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + encodeURIComponent(JSON.stringify({ ids, context: { language: idioma.id, country_code: pais || 'US' }, data_request: datos })))).response || {}).store_items || [];
  /* Contenido descargable de un juego, del más conocido al menos: Steam no da un orden de importancia, así que se usa el número de reseñas y después el precio */
  const dlc = (id, pais) => rato(`dlc${id}${pais}`, async () => {
    const p = urgente.catch(() => {}).then(() => consultar(id)); urgente = p; const x = await p; if (!x) throw new Error('sin ficha'); const ids = [...new Set((x.dlc || []).map(String))].filter(i => /^\d{1,10}$/.test(i)).slice(0, 300), l = [];
    for (let i = 0; i < ids.length; i += 100) for (const it of await consulta(ids.slice(i, i + 100).map(a => ({ appid: +a })), { include_assets: true, include_basic_info: true, include_reviews: true, include_release: true, include_all_purchase_options: false }, pais)){
      const n = String(it.appid || it.id || ''), b = it.best_purchase_option || {}, r = it.release || {}, s = +r.steam_release_date || 0; if (!n || !it.name) continue; assets.set(n, it.assets || {});
      const gratis = !!it.is_free || !!b.is_free_to_keep || b.final_price_in_cents === '0' || b.final_price_in_cents === 0;
      l.push({ id: n, t: limpio(it.name), d: limpio((it.basic_info || {}).short_description), gratis, venta: !gratis && !!(b.packageid || b.bundleid), p: gratis ? tx('Gratis') : limpio(b.formatted_final_price), p0: !gratis && b.discount_pct ? limpio(b.formatted_original_price) : '', off: gratis ? 0 : +b.discount_pct || 0, cent: +b.final_price_in_cents || 0,
        fecha: r.is_coming_soon ? limpio(r.custom_release_date_message) || tx('Próximamente') : s ? fechaDe(s) : '', n: +((it.reviews || {}).summary_filtered || {}).review_count || 0 });
    }
    if (ids.length && !l.length) throw new Error('sin datos'); return l.sort((a, b) => b.n - a.n || b.cent - a.cent || a.t.localeCompare(b.t, idioma.web));
  }, 5 * 6e4);
  /* La forma de comprar que ofrece la tienda para un juego o un DLC. Se recuerda a qué juego corresponde cada paquete */
  const dePaquete = new Map();
  async function opcion(id, pais){
    const it = (await consulta([{ appid: +id }], { include_basic_info: true, include_assets: true }, pais))[0]; if (!it) return null; const b = it.best_purchase_option || {}; assets.set(String(id), it.assets || {});
    if (b.packageid && !b.bundleid) dePaquete.set('p' + b.packageid, String(id)); return { gratis: !!it.is_free, packageid: +b.packageid || 0, bundleid: b.packageid ? 0 : +b.bundleid || 0 };
  }
  /* Nombre, imagen y precio de los paquetes del carrito */
  async function paquetes(l, pais){
    const out = new Map(); let r = []; try { r = await consulta(l.map(x => x.bundleid ? { bundleid: x.bundleid } : { packageid: x.packageid }), { include_assets: true, include_basic_info: true, include_included_items: true }, pais); } catch { return out; }
    for (const it of r){
      const inc = [...(it.included_appids || []), ...(((it.included_items || {}).included_apps || []).map(a => a.appid || a.id))].map(String).filter(a => /^\d{1,10}$/.test(a)), k = +it.item_type === 2 ? 'b' + it.id : 'p' + it.id, b = it.best_purchase_option || {}, id = dePaquete.get(k) || (it.appid ? String(it.appid) : '') || inc[0] || '';
      out.set(k, { t: limpio(it.name), id, juegos: [...new Set([id, ...inc])].filter(Boolean), p: limpio(b.formatted_final_price), p0: b.discount_pct ? limpio(b.formatted_original_price) : '', off: +b.discount_pct || 0 });
    }
    const f = [...new Set([...out.values()].map(x => x.id).filter(i => i && !assets.has(i)))]; if (f.length) await enriquecer(f); return out;
  }

  /* Direcciones posibles de una imagen, de mejor a peor */
  const NOMBRE = { portada: ['library_600x900.jpg', 'library_capsule'], banner: ['library_hero.jpg', 'library_hero'], cabecera: ['header.jpg', 'header'] };
  async function direcciones(id, tipo){
    const [fijo, campo] = NOMBRE[tipo], nueva = () => { const a = assets.get(id) || {}; return a[campo] && a.asset_url_format ? esImagen(IMG + a.asset_url_format.replace('${FILENAME}', a[campo])) : ''; };
    const l = [nueva, () => `${IMG}steam/apps/${id}/${fijo}`, async () => { if (!assets.has(id)) await enriquecer([id]); return nueva(); }];
    if (tipo === 'cabecera') l.push(() => (detalles.get(id) || {}).cab, () => capsulas.get(id));
    return l;
  }
  const captura = (id, n, grande) => (((detalles.get(id) || {}).caps || [])[n] || [])[grande ? 1 : 0] || null;

  return { otroIdioma, ficha, inicio, lista, texto, recomendados, juego, deseos, direcciones, captura, dlc, opcion, paquetes, marcas };
}
module.exports = { crearTienda, reducir, leerResultados, limpio, GENEROS, LISTAS };
