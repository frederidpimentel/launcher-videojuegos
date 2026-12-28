'use strict';
/* Idioma del launcher. La lista es la de Steam (los que admite su aplicación) y los textos están en src/idiomas/<id>.json:
   { "texto en español": "traducción" }. El español no lleva archivo: es el texto que aparece en el código.
   Los plurales van juntos, «una forma|otra», en el orden de Intl.PluralRules (uno, pocos, los demás). */
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
/* [nombre en Steam, código web, nombre propio, cómo empieza su nombre en las fichas de la tienda] */
const LISTA = [['spanish','es','Español (España)','español'],['latam','es-419','Español (Latinoamérica)','español'],['english','en','English','english'],['german','de','Deutsch','deutsch'],['french','fr','Français','français'],['italian','it','Italiano','italiano'],
  ['portuguese','pt','Português (Portugal)','português'],['brazilian','pt-BR','Português (Brasil)','português'],['dutch','nl','Nederlands','nederlands'],['danish','da','Dansk','dansk'],['swedish','sv','Svenska','svenska'],['norwegian','no','Norsk','norsk'],['finnish','fi','Suomi','suomi'],
  ['polish','pl','Polski','polski'],['czech','cs','Čeština','čeština'],['hungarian','hu','Magyar','magyar'],['romanian','ro','Română','română'],['bulgarian','bg','Български','български'],['greek','el','Ελληνικά','ελληνικά'],['russian','ru','Русский','русский'],['ukrainian','uk','Українська','українська'],
  ['turkish','tr','Türkçe','türkçe'],['indonesian','id','Bahasa Indonesia','bahasa indonesia'],['vietnamese','vi','Tiếng Việt','tiếng việt'],['thai','th','ไทย','ไทย'],['japanese','ja','日本語','日本語'],['koreana','ko','한국어','한국어'],['schinese','zh-CN','简体中文','简体中文'],['tchinese','zh-TW','繁體中文','繁體中文']]
  .map(([id, web, nombre, raiz]) => ({ id, web, nombre, raiz }));
const DE = new Map(LISTA.map(x => [x.id, x]));
/* Si un juego no trae el idioma elegido, antes que el inglés se usa su otra variante */
const HERMANO = { spanish: 'latam', latam: 'spanish', portuguese: 'brazilian', brazilian: 'portuguese', schinese: 'tchinese', tchinese: 'schinese' };
const ruta = id => path.join(__dirname, '../idiomas', id + '.json');
let actual = 'spanish', dic = {};
/* Los idiomas que aún no tienen traducción se ven en inglés */
const traducido = id => id === 'spanish' || fs.existsSync(ruta(id));
const textos = id => { if (id === 'spanish') return {}; for (const x of [id, 'english']) try { return JSON.parse(fs.readFileSync(ruta(x), 'utf8')); } catch { /* sin traducir */ } return {}; };
function poner(id){ if (!DE.has(id)) return false; actual = id; dic = textos(id); return true; }
const tx = (k, ...a) => String(dic[k] === undefined ? k : dic[k]).replace(/\{(\d+)\}/g, (m, i) => a[i] === undefined ? m : a[i]);
/* El idioma del sistema, para la primera vez */
function delSistema(e = process.env){
  const l = String(e.LC_ALL || e.LC_MESSAGES || e.LANG || '').replace(/[.@].*/, ''), [b, p = ''] = l.split('_'), P = p.toUpperCase();
  if (b === 'es') return !P || P === 'ES' ? 'spanish' : 'latam'; if (b === 'pt') return P === 'BR' ? 'brazilian' : 'portuguese'; if (b === 'zh') return ['TW', 'HK', 'MO'].includes(P) ? 'tchinese' : 'schinese'; if (b === 'nb' || b === 'nn') return 'norwegian';
  return (LISTA.find(x => x.web === b) || {}).id || '';
}
/* Steam se queda muchas veces en inglés en Linux aunque el sistema no lo esté: en ese caso, la primera vez vale el del sistema */
const inicial = (steam, sistema = delSistema()) => DE.has(steam) && steam !== 'english' ? steam : sistema || (DE.has(steam) ? steam : 'english');
/* Algunos juegos no preguntan a Steam, sino al sistema. Al abrir Steam se le pasa el idioma elegido, si el sistema lo tiene instalado */
let hay = null;
function entorno(e = process.env, locales = null){
  if (delSistema(e) === actual) return {};
  if (!locales) try { locales = hay = hay || execFileSync('locale', ['-a'], { timeout: 1500, encoding: 'utf8' }).split('\n'); } catch { return {}; }
  const pais = { es: 'ES', 'es-419': 'MX', en: 'US', pt: 'PT', cs: 'CZ', da: 'DK', sv: 'SE', no: 'NO', el: 'GR', uk: 'UA', vi: 'VN', ja: 'JP', ko: 'KR' }, w = DE.get(actual).web, b = w === 'no' ? 'nb' : w.split('-')[0], c = `${b}_${pais[w] || (w.split('-')[1] || b).toUpperCase()}`;
  const l = locales.find(x => x.toLowerCase().replace('-', '') === (c + '.utf8').toLowerCase()); return l ? { LANG: l.replace(/utf8$/, 'UTF-8'), LC_MESSAGES: l.replace(/utf8$/, 'UTF-8'), LANGUAGE: '' } : {};
}
module.exports = { LISTA, traducido, HERMANO, existe: id => DE.has(id), poner, tx, textos, delSistema, inicial, entorno, get id(){ return actual; }, get web(){ return DE.get(actual).web; }, get raiz(){ return DE.get(actual).raiz; } };
