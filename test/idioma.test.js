'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { parseVdf, ponerVdf, dig } = require('../src/main/vdf'), I = require('../src/main/idioma'), { crearConfigurador, cambiarApunte, mejor, idiomasDe } = require('../src/main/configurar');
const ACF = (id, uc, mc, fl = 4) => `"AppState"\n{\n\t"appid"\t\t"${id}"\n\t"name"\t\t"Juego \\"${id}\\""\n\t"StateFlags"\t\t"${fl}"\n\t"installdir"\t\t"J${id}"\n\t"InstalledDepots"\n\t{\n\t\t"1"\n\t\t{\n\t\t\t"manifest"\t\t"99"\n\t\t}\n\t}\n${uc === null ? '' : `\t"UserConfig"\n\t{\n${uc ? `\t\t"language"\t\t"${uc}"\n` : ''}\t}\n\t"MountedConfig"\n\t{\n${mc ? `\t\t"language"\t\t"${mc}"\n` : ''}\t}\n`}}\n`;
test('poner un valor en un VDF: cambia, añade y crea bloques sin tocar el resto', () => {
  const t = ACF(1, 'english', 'english'), n = ponerVdf(t, ['AppState', 'UserConfig'], 'language', 'spanish'); assert.equal(n, t.replace('"UserConfig"\n\t{\n\t\t"language"\t\t"english"', '"UserConfig"\n\t{\n\t\t"language"\t\t"spanish"'));
  assert.equal(dig(parseVdf(ponerVdf(ACF(1, ''), ['AppState', 'UserConfig'], 'language', 'spanish')), 'appstate', 'userconfig', 'language'), 'spanish');
  const s = ponerVdf(ACF(1, null), ['AppState', 'UserConfig'], 'language', 'spanish'); assert.match(s, /\n\t"UserConfig"\n\t\{\n\t\t"language"\t\t"spanish"\n\t\}\n\}\n$/); assert.equal(dig(parseVdf(s), 'appstate', 'installeddepots', '1', 'manifest'), '99');
  /* un bloque con el mismo nombre en otro sitio no cuenta */
  const l = '"UserLocalConfigStore"\n{\n\t"Software"\n\t{\n\t\t"apps"\n\t\t{\n\t\t\t"7"\n\t\t\t{\n\t\t\t\t"x"\t\t"1"\n\t\t\t}\n\t\t}\n\t}\n\t"apps"\n\t{\n\t\t"8"\n\t\t{\n\t\t\t"UseSteamControllerConfig"\t\t"1"\n\t\t}\n\t}\n}\n';
  const a = parseVdf(ponerVdf(ponerVdf(l, ['UserLocalConfigStore', 'apps', '7'], 'UseSteamControllerConfig', '2'), ['UserLocalConfigStore', 'apps', '8'], 'UseSteamControllerConfig', '2')).userlocalconfigstore;
  assert.deepEqual([a.apps['7'].usesteamcontrollerconfig, a.apps['8'].usesteamcontrollerconfig, { ...a.software.apps['7'] }], ['2', '2', { x: '1' }]); assert.equal(ponerVdf(l, ['Otro'], 'a', 'b'), null); assert.equal(dig(parseVdf(ponerVdf('"A"\n{\n}\n', ['A', 'B', 'C'], 'k', 'v')), 'a', 'b', 'c', 'k'), 'v');
});
test('idioma de un juego: el elegido, su otra variante y después el inglés', () => {
  assert.equal(mejor('spanish', ['english', 'spanish', 'latam']), 'spanish'); assert.equal(mejor('spanish', ['english', 'latam']), 'latam'); assert.equal(mejor('latam', ['english', 'spanish']), 'spanish'); assert.equal(mejor('spanish', ['english', 'french']), 'english'); assert.equal(mejor('spanish', []), 'spanish'); assert.equal(mejor('spanish', ['japanese']), 'japanese');
  const i = idiomasDe({ common: { languages: { english: 1, spanish: 1, thai: 0 } }, depots: { 5: { config: { language: 'french' } }, branches: {} } }); assert.deepEqual(i.hay, ['english', 'spanish', 'french']); assert.ok(i.aparte.has('french'));
});
test('apunte del juego: sin archivos aparte no se pide descarga; con ellos, sí', () => {
  const v = t => { const a = parseVdf(t).appstate; return [a.stateflags, a.userconfig.language, a.mountedconfig && a.mountedconfig.language]; };
  assert.deepEqual(v(cambiarApunte(ACF(1, 'english', 'english'), 1, 'spanish')), ['4', 'spanish', 'spanish']); assert.deepEqual(v(cambiarApunte(ACF(1, 'english', 'english'), 1, 'spanish', new Set(['spanish']))), ['6', 'spanish', 'english']); assert.equal(cambiarApunte(ACF(1, 'english'), 2, 'spanish'), null);
});
test('primera vez: el inglés de Steam no gana al idioma del sistema', () => {
  assert.equal(I.inicial('english', 'spanish'), 'spanish'); assert.equal(I.inicial('french', 'spanish'), 'french'); assert.equal(I.inicial('', ''), 'english');
  assert.deepEqual(['es_ES.UTF-8', 'es_MX.UTF-8', 'pt_BR.UTF-8', 'zh_TW', 'nb_NO.UTF-8', 'C'].map(LANG => I.delSistema({ LANG })), ['spanish', 'latam', 'brazilian', 'tchinese', 'norwegian', '']);
  I.poner('french'); assert.equal(I.entorno({ LANG: 'es_ES.UTF-8' }, ['fr_FR.utf8']).LANG, 'fr_FR.UTF-8'); assert.deepEqual(I.entorno({ LANG: 'es_ES.UTF-8' }, ['es_ES.utf8']), {}); I.poner('spanish'); assert.deepEqual(I.entorno({ LANG: 'es_ES.UTF-8' }, ['es_ES.utf8']), {});
});
test('aplicar: Steam, juegos y mando, con copia y sin pisar lo que el usuario desactivó', async () => {
  const h = fs.mkdtempSync(path.join(os.tmpdir(), 'idi-')), root = path.join(h, '.steam/steam'), sa = path.join(root, 'steamapps'), local = path.join(h, 'localconfig.vdf'); fs.mkdirSync(sa, { recursive: true });
  const reg = path.join(h, '.steam/registry.vdf'); fs.writeFileSync(reg, '"Registry"\n{\n\t"HKCU"\n\t{\n\t\t"Software"\n\t\t{\n\t\t\t"Valve"\n\t\t\t{\n\t\t\t\t"Steam"\n\t\t\t\t{\n\t\t\t\t\t"language"\t\t"english"\n\t\t\t\t}\n\t\t\t\t"Steamsteamglobal"\n\t\t\t\t{\n\t\t\t\t\t"language"\t\t"english"\n\t\t\t\t}\n\t\t\t}\n\t\t}\n\t}\n}\n');
  for (const [id, l] of [['10', 'english'], ['20', ''], ['30', 'spanish']]) fs.writeFileSync(path.join(sa, `appmanifest_${id}.acf`), ACF(id, l, l)); fs.writeFileSync(local, '"UserLocalConfigStore"\n{\n\t"apps"\n\t{\n\t\t"30"\n\t\t{\n\t\t\t"UseSteamControllerConfig"\t\t"0"\n\t\t}\n\t}\n}\n');
  let abierto = true, juega = true; const hecho = [], c = crearConfigurador({ home: h, copias: path.join(h, 'copias'), archivoLocal: () => local, lib: () => ({ root, dirs: [sa], games: [{ id: '10' }, { id: '20' }, { id: '30' }] }), espera: 2000, sistema: { vivo: () => abierto, jugando: () => juega, orden: () => ['steam'], correr: async (_, ...a) => { hecho.push(a.join(' ')); if (a[0] === '-shutdown') abierto = false; } } });
  assert.equal((await c.poner({ idioma: 'spanish' })).error, 'jugando'); juega = false; const r = await c.poner({ idioma: 'spanish', mando: true }); assert.deepEqual([r.ok, r.juegos, r.mandos], [true, 2, 2]); assert.deepEqual(hecho, ['-shutdown', '-silent -language spanish']);
  assert.equal(c.steam(), 'spanish'); assert.equal((fs.readFileSync(reg, 'utf8').match(/"spanish"/g) || []).length, 2); assert.deepEqual(['10', '20', '30'].map(i => c.juego(i)).map(x => x.idioma + x.mando), ['spanish2', 'spanish2', 'spanish0']);
  assert.match(fs.readFileSync(path.join(h, 'copias/registry.vdf.copia'), 'utf8'), /english/); assert.deepEqual(fs.readdirSync(sa).length, 3); await c.poner({ juegos: { 10: { idioma: 'japanese', mando: '1' } } }); assert.deepEqual([c.juego('10').idioma, c.juego('10').mando, c.juego('20').idioma, c.steam()], ['japanese', '1', 'spanish', 'spanish']); fs.rmSync(h, { recursive: true });
});
test('juegos que guardan el idioma en su propio archivo: solo cambia esa clave y con copia', () => {
  const { poner, archivoDe } = require('../src/main/propio'), h = fs.mkdtempSync(path.join(os.tmpdir(), 'pro-')), o = { root: h + '/.steam/steam', dirs: [h + '/sa'], home: h, env: {}, copias: h + '/copias' }, f = path.join(h, '.local/share/Terraria/config.json'), lee = () => JSON.parse(fs.readFileSync(f, 'utf8'));
  assert.equal(archivoDe('105600', o), f); assert.equal(poner('774361', 'spanish', o), 'no'); assert.equal(poner('105600', 'thai', o), 'no'); assert.equal(fs.existsSync(f), false);
  assert.equal(poner('105600', 'spanish', o), 'puesto'); assert.deepEqual(lee(), { Language: 'es-ES' }); assert.equal(poner('105600', 'latam', o), 'ya');
  fs.writeFileSync(f, '\ufeff{\n  "VolumeSound": 0.496240616,\n  "Language": "en-US",\n  "Fullscreen": false,\n  "ClientUUID": "21b47cad"\n}'); assert.equal(poner('105600', 'spanish', o), 'puesto'); assert.deepEqual(lee(), { VolumeSound: 0.496240616, Language: 'es-ES', Fullscreen: false, ClientUUID: '21b47cad' }); assert.match(fs.readFileSync(h + '/copias/105600-config.json.copia', 'utf8'), /en-US/);
  fs.writeFileSync(f, '{ roto'); assert.equal(poner('105600', 'french', o), 'no'); assert.equal(fs.readFileSync(f, 'utf8'), '{ roto'); assert.equal(archivoDe('105600', { ...o, env: { XDG_DATA_HOME: '/datos' } }), '/datos/Terraria/config.json'); assert.equal(archivoDe('105600', { ...o, root: h + '/.var/app/com.valvesoftware.Steam/.local/share/Steam' }), h + '/.var/app/com.valvesoftware.Steam/.local/share/Terraria/config.json');
  fs.mkdirSync(h + '/sa/compatdata/105600/pfx/drive_c/users/steamuser', { recursive: true }); assert.match(archivoDe('105600', o), /steamuser\/Documents\/My Games\/Terraria\/config\.json$/); fs.rmSync(h, { recursive: true });
});
test('los idiomas traducidos tienen todos los textos y los mismos huecos', () => { assert.deepEqual(require('../herramientas/idiomas').revisar(), []); });
