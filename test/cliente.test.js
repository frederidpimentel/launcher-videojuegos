'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), vm = require('node:vm');
const { crearCliente, puertoDe } = require('../src/main/cliente'), { limpio } = require('../src/main/diagnostico'), { soltar } = require('../src/main/proceso'), { crearPartida } = require('../src/main/juego');
const z = ms => new Promise(r => setTimeout(r, ms)), AG = fs.readFileSync(path.join(__dirname, '../src/steam/agente.js'), 'utf8');

/* Un canal de mentira: contesta /json y ejecuta en un contexto lo que se le manda */
async function canal(ctx, titulo = 'SharedJSContext'){
  const s = http.createServer((q, r) => { r.end(JSON.stringify([{ title: 'Steam', webSocketDebuggerUrl: 'ws://127.0.0.1/otra' }, { title: titulo, webSocketDebuggerUrl: `ws://127.0.0.1:${s.address().port}/x` }])); }); await new Promise(r => s.listen(0, '127.0.0.1', r)); const abiertos = [];
  class Socket { constructor(u){ this.u = u; this.readyState = 0; abiertos.push(this); setTimeout(() => { this.readyState = 1; this.onopen(); }, 5); ctx.__launcherAviso = t => this.onmessage && this.onmessage({ data: JSON.stringify({ method: 'Runtime.bindingCalled', params: { name: '__launcherAviso', payload: t } }) }); }
    async send(t){ const m = JSON.parse(t); let result = {}; if (m.method === 'Runtime.evaluate') try { result = { result: { value: await vm.runInContext(m.params.expression, ctx) } }; } catch (e) { result = { exceptionDetails: { text: e.message } }; } setTimeout(() => this.onmessage && this.onmessage({ data: JSON.stringify({ id: m.id, result }) }), 1); }
    close(){ this.readyState = 3; } }
  return { puerto: s.address().port, Socket, abiertos, cerrar: () => s.close() };
}
function steam(){
  const cb = {}, h = [], reg = k => f => { cb[k] = f; return { unregister(){ delete cb[k]; } }; };
  const w = { setTimeout, clearTimeout, setInterval: (...a) => { const t = setInterval(...a); t.unref(); return t; }, clearInterval, Date, Error, Promise, JSON, String, Number, parseInt, Array, RegExp, Math, Object, console, URL };
  w.window = w; w.SteamClient = { Apps: { RegisterForGameActionStart: reg('start'), RegisterForGameActionTaskChange: reg('task'), RegisterForGameActionShowError: reg('err'), RegisterForGameActionEnd: reg('end'), RegisterForGameActionUserRequest: reg('req'), ContinueGameAction: (a, v) => h.push(`sigue ${a} ${v}`), CancelGameAction: a => h.push(`cancela ${a}`), RunGame: g => h.push('abre ' + g), GetActiveGameActions: async () => [{ nGameActionID: 3, gameid: '10', strActionName: 'LaunchApp', bWaitingForUI: true }] } };
  w.appStore = { GetAppOverviewByAppID: i => i === 10 ? { appid: 10, gameid: '10', display_name: 'Diez' } : undefined, GetAppOverviewByGameID: g => w.appStore.GetAppOverviewByAppID(parseInt(g, 10)) }; w.appDetailsStore = { RequestAppDetails: async () => ({}) };
  w.SteamClient.Overlay = { SetOverlayState: (g, e) => { h.push(`superpuesta ${g} ${e}`); }, RegisterForOverlayActivated: reg('activa') }; w.SteamClient.System = { UI: { RegisterForSystemKeyEvents: f => { (cb.teclas = cb.teclas || []).push(f); return { unregister(){ cb.teclas = cb.teclas.filter(x => x !== f); if (!cb.teclas.length) delete cb.teclas; } }; } } };
  class Avisos { BShowToast(q){ return !!q.ver; } ChooseSound(){ return 1; } } w.NotificationStore = new Avisos(); w.settingsStore = { clientSettings: { a: false, controller_guide_button_focus_steam: false }, GetClientSetting: k => [w.settingsStore.clientSettings[k], async v => { w.settingsStore.clientSettings[k] = v; }], BIsConnectedToSteam: () => true }; w.App = { BIsOfflineMode: () => false, BHasCurrentUser: () => true };
  return { ctx: vm.createContext(w), cb, h, w };
}

test('conexión con Steam: se reinicia una vez con canal, recibe preguntas y avisos, y al soltar no deja nada', async () => {
  const s = steam(), c = await canal(s.ctx), ord = [], ev = [], est = []; let vivo = true, p = 0;
  const cl = crearCliente({ root: () => '/', cmd: () => ['steam'], vivo: () => vivo, jugando: () => false, alEvento: (t, d) => ev.push([t, d]), alEstado: e => est.push(e), puerto: () => p, Socket: c.Socket, agente: () => AG,
    arrancar: async (m, a) => { ord.push(a.map(x => /^\d+$/.test(x) ? 'N' : x).join(' ')); if (a[0] === '-shutdown'){ vivo = false; return true; } vivo = true; p = c.puerto; return true; } });
  /* enlaza con el puerto que diga Steam, no con el que se pidió */
  const r1 = await Promise.race([cl.asegurar({ tope: 300 }), z(4000)]); assert.equal(r1.ok, false); assert.deepEqual(ord, ['-shutdown', '-silent -cef-enable-debugging -devtools-port N']);
  assert.deepEqual(await cl.asegurar(), { ok: true }); assert.equal(ord.length, 2, 'ya tenía canal: no se reinicia otra vez'); assert.equal(cl.listo, true); assert.equal(est.at(-1), 'listo'); assert.deepEqual({ ...cl.partes }, { preguntas: true, errores: true, avisos: true, guia: true, juego: true });
  assert.equal(await cl.pide('limpiar', 10), 1); assert.deepEqual(s.h.splice(0), ['cancela 3']); await cl.pide('jugar', 10); assert.deepEqual(s.h.splice(0), ['abre 10']);
  s.cb.req(7, '10', 'LaunchApp', 'SynchronizingCloud', 'syncfailed'); s.cb.req(7, '10', 'LaunchApp', 'CreatingProcess', ''); s.cb.req(8, '10', 'InstallApp', 'ShowEula', ''); await z(30);
  assert.deepEqual(ev.splice(0).map(([t, d]) => [t, d.id, d.pide, d.det, d.datos.red]), [['pregunta', 10, 'SynchronizingCloud', 'syncfailed', 'si']]); assert.deepEqual(s.h.splice(0), ['sigue 7 CreatingProcess']);
  assert.equal(s.w.NotificationStore.BShowToast({ ver: true }, { eType: 8, data: { toObject: () => ({ steamid: '1', title: 'Marta', body: 'Hola' }) } }), false); assert.equal(s.w.NotificationStore.BShowToast({ ver: false }, { eType: 8, data: {} }), false, 'lo que Steam no iba a enseñar no llega'); await z(320);
  assert.deepEqual(ev.splice(0).map(([t, d]) => [t, d.tipo, d.titulo, d.texto]), [['aviso', 8, 'Marta', 'Hola']]);
  /* Chat e invitaciones: los mensajes llegan en texto, y el aviso de una invitación lleva el juego */
  assert.equal(await cl.pide('charlas'), null, 'sin chat en esta versión'); const yo = '76561197960265738', ahora = Math.floor(Date.now() / 1000), hecho = [], inv = { appID: 10, rtTimestamp: ahora, AcceptGameInvite(){ hecho.push('acepta'); this.bAccepted = true; } };
  const h = { accountid_partner: 10, unread_message_count: 2, time_last_message: ahora, LoadChatLogs: async () => {}, OnActivate(){ this.unread_message_count = 0; }, SendChatMessage: async t => { hecho.push(t); }, chat_messages: [{ unAccountID: 10, rtTimestamp: 5, strMessage: 'Hola [emoticon]steamhappy[/emoticon] mira [url=https://x.y]esto[/url] \\[no] <b>' }, { unAccountID: 1, rtTimestamp: 6, strMessage: '¿Qué?' }, { unAccountID: 10, rtTimestamp: ahora, strMessage: '[gameinvite appid="10" connect="+connect 1"][/gameinvite]' }] };
  s.w.g_FriendsUIApp = { ChatStore: { FriendChatStore: { m_rgFriendChats: [h], GetFriendChat: a => a === 10 ? h : null }, GameInviteStore: { m_mapGameInvites: new Map([[10, new Map([[ahora, inv]])]]) } } };
  const ch = await cl.pide('charlas'); assert.equal(ch[yo].sin, 2); assert.deepEqual([ch[yo].inv[0].app, ch[yo].inv[0].vale], ['10', true]); assert.deepEqual((await cl.pide('charla', yo, true)).map(m => [m.yo, m.x, m.inv]), [[false, 'Hola :steamhappy: mira esto [no] <b>', ''], [true, '¿Qué?', ''], [false, '', '10']]); assert.equal(h.unread_message_count, 0);
  assert.equal(await cl.pide('decir', yo, 'a [b]'), true); s.w.NotificationStore.BShowToast({ ver: true }, { eType: 8, data: { toObject: () => ({ steamid: yo, title: 'Marta', body: '[gameinvite appid="10" connect="+connect 1"][/gameinvite]' }) } }); await z(320); { const d = ev.splice(0)[0][1]; assert.deepEqual([d.tipo, d.inv, d.invT, d.texto], [8, '10', ahora, '']); }
  assert.equal(await cl.pide('invitacion', yo, ahora, true), true); assert.equal(await cl.pide('invitacion', yo, ahora, true), false, 'solo una vez'); assert.deepEqual(hecho.splice(0), ['a \\[b]', 'acepta']);
  /* Idioma y Steam Input con Steam abierto, y sombreadores pendientes */
  assert.equal(await cl.pide('ponerJuego', 10, { idioma: 'spanish' }), false, 'versión de Steam sin esa orden'); assert.equal(await cl.pide('graficos', 10), null); { const fi = { selectedLanguage: { strShortName: 'english' }, eEnableThirdPartyControllerConfiguration: 1 }, AP = s.w.SteamClient.Apps; s.w.appDetailsStore.RequestAppDetails = async () => fi;
    AP.SetAppCurrentLanguage = (i, l) => { s.h.push(`idioma ${i} ${l}`); setTimeout(() => { fi.selectedLanguage = { strShortName: l }; }, 300); }; AP.SetThirdPartyControllerConfiguration = (i, v) => { s.h.push(`mando ${i} ${v}`); fi.eEnableThirdPartyControllerConfiguration = v; };
    assert.equal(await cl.pide('ponerJuego', 10, { idioma: 'spanish', mando: '2' }), true); assert.deepEqual(s.h.splice(0), ['idioma 10 spanish', 'mando 10 2']); }
  { const v = { has_update: false, completed: false, progress: [] }, sh = { has_update: true, completed: false, progress: [{}, {}, { bytes_in_progress: 5, bytes_total: 20 }] }; s.w.downloadsStore = { GetDownloadItem: i => i === 10 ? { update_type_info: [v, v, sh] } : undefined, DownloadOverview: () => ({ update_appid: 10, paused: false }) }; s.w.SteamClient.Downloads = { ResumeAppUpdate: (i, c) => { s.h.push(`reanudar ${i} ${c}`); } };
    assert.deepEqual({ ...await cl.pide('graficos', 10) }, { on: true, falta: true, hecho: 5, total: 20, activo: true }); sh.completed = true; assert.equal((await cl.pide('graficos', 10)).falta, false); assert.equal((await cl.pide('graficos', 11)).falta, false); assert.equal(await cl.pide('bajar', 10), true); assert.deepEqual(s.h.splice(0), ['reanudar 10 0']); }
  assert.equal(await cl.pide('ajustar', { a: true }), true); assert.equal(s.w.settingsStore.clientSettings.a, true);
  /* Botón Guía: la interfaz superpuesta no se abre con él, pero sí con el teclado o si la pide el juego */
  const abre = { HandleGamepadGuideButtonEvents(){ s.w.SteamClient.Overlay.SetOverlayState('10', 2); } }; vm.runInContext('globalThis.abreGuia = { HandleGamepadGuideButtonEvents(){ SteamClient.Overlay.SetOverlayState("10", 2); } }; globalThis.abreOtro = { Tienda(){ SteamClient.Overlay.SetOverlayState("10", 2); } }', s.ctx); assert.ok(abre);
  s.w.abreGuia.HandleGamepadGuideButtonEvents(); assert.deepEqual(s.h.splice(0), []); s.w.abreOtro.Tienda(); assert.deepEqual(s.h.splice(0), ['superpuesta 10 2']); let toques = 0; const alta = s.w.SteamClient.System.UI.RegisterForSystemKeyEvents(() => { toques++; }); s.cb.teclas.forEach(f => f({ eKey: 0, nAppID: 10 })); assert.equal(toques, 0); s.cb.activa(1, 10, true, false); assert.deepEqual(s.h.splice(0), ['superpuesta 10 0'], 'si se abre igualmente, se cierra'); alta.unregister();
  await cl.soltar(); s.w.abreGuia.HandleGamepadGuideButtonEvents(); assert.deepEqual(s.h.splice(0), ['superpuesta 10 2'], 'sin launcher, Steam vuelve a lo suyo'); assert.equal(s.w.NotificationStore.BShowToast({ ver: true }, {}), true); assert.equal(Object.hasOwn(s.w.NotificationStore, 'BShowToast'), false); assert.deepEqual(Object.keys(s.cb), []); assert.equal(s.w.__launcherPuente, undefined); assert.equal(cl.estado, 'no'); c.cerrar();
});
test('conexión con Steam: no lo reinicia con un juego abierto ni se enlaza con otra página', async () => {
  const s = steam(), c = await canal(s.ctx, 'Otra página'), ord = []; const base = { root: () => '/', cmd: () => ['steam'], vivo: () => true, Socket: c.Socket, agente: () => AG, arrancar: async (m, a) => { ord.push(a[0]); return true; } };
  assert.deepEqual(await crearCliente({ ...base, jugando: () => true, puerto: () => 0 }).asegurar(), { ok: false, error: 'jugando' }); assert.deepEqual(await crearCliente({ ...base, jugando: () => false, puerto: () => 0 }).asegurar({ reiniciar: false }), { ok: false, error: 'reiniciar' }); assert.deepEqual(ord, []); assert.equal(c.abiertos.length, 0); c.cerrar();
});
test('puerto de Steam: sin procesos suyos, cerrado', () => { assert.equal(puertoDe('/', []), -1); assert.equal(puertoDe('/', [String(process.pid)]), -1, 'este proceso no es Steam'); });
test('informe: sin cuentas, direcciones ni nombres', () => {
  const t = limpio(`[U:1:12345] 76561198000000001 desde 192.168.1.20:27036 y fe80:0:0:0:1:2:3:4 en ${os.homedir()}/x a las 12:30:45 con 5.15.3`);
  assert.ok(!/12345|7656119|192\.168|fe80/.test(t), t); assert.ok(!t.includes(os.homedir() + '/x')); assert.ok(t.includes('12:30:45'), 'las horas se quedan');
});
test('abrir otro programa: no hereda lo que el launcher tiene abierto', async () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pr-')), 'r'); process.env.CHROME_DESKTOP = 'x'; assert.equal(await soltar(['sh', '-c', `ls /proc/self/fd | wc -l > ${f}; echo "\${CHROME_DESKTOP:-nada}" >> ${f}`], 1500), true); delete process.env.CHROME_DESKTOP; const [n, e] = fs.readFileSync(f, 'utf8').trim().split('\n'); assert.ok(+n <= 4, n); assert.equal(e, 'nada'); assert.equal(await soltar(['/no/existe'], 800), false);
});
test('abrir un juego con conexión: preguntas, respuesta, error y paso lento', async () => {
  const o = [], h = []; let cola = [], on = false; const puente = { leer: () => cola.splice(0), seguir: async (a, v) => { h.push(`${a}=${v}`); return true; }, cancelar: async a => { h.push('cancela ' + a); }, soltar: async () => 1, avance: async () => ({ hecho: 30, total: 60 }) };
  const pa = crearPartida({ avisar: (i, e, d = {}) => o.push(e + (d.tipo ? ':' + d.tipo : '') + (d.pc !== undefined ? ':' + d.pc : '')), mirar: () => on, procesos: () => [], paso: 10, lento: 120, quieto: 300, largo: 200 });
  pa.seguir('10', puente); cola.push({ que: 'paso', tipo: 'SynchronizingCloud', a: 5 }); await z(170); cola.push({ que: 'pregunta', tipo: 'SynchronizingCloud', det: 'syncfailed', datos: {}, a: 5 }); await z(40); assert.equal(await pa.contestar('IgnoreCloud'), true); assert.deepEqual(h.splice(0), ['5=IgnoreCloud']);
  cola.push({ que: 'paso', tipo: 'ProcessingShaderCache', a: 5 }); await z(60); cola.push({ que: 'fallo', tipo: 'AppError_51', a: 5 }); await z(40);
  assert.deepEqual(o.splice(0).filter((x, i, l) => x !== l[i - 1]), ['paso:SynchronizingCloud', 'pregunta:lento', 'pregunta:SynchronizingCloud', 'respondida', 'paso:ProcessingShaderCache', 'avance:ProcessingShaderCache:50', 'fallo:AppError_51']);
  pa.seguir('10', puente); cola.push({ que: 'pregunta', tipo: 'ShowEula', a: 6 }); await z(40); assert.equal(await pa.descartar(), true); assert.deepEqual(h.splice(0), ['cancela 6'], 'no abrir lo cancela también en Steam'); assert.deepEqual(o.splice(0), ['pregunta:ShowEula', 'nada']);
  pa.seguir('10', puente); cola.push({ que: 'paso', tipo: 'Failed', a: 7 }, { que: 'fin', a: 7 }); await z(1650); assert.deepEqual(o.splice(0), ['fallo'], 'un fallo sin explicación también se cuenta');
});
test('conexión con Steam: si sus almacenes tardan en crearse, los ganchos se ponen cuando aparecen', async () => {
  const s = steam(), c = await canal(s.ctx), ev = [], N = s.w.NotificationStore, G = s.w.settingsStore; delete s.w.NotificationStore; delete s.w.settingsStore; const cl = crearCliente({ root: () => '/', cmd: () => ['steam'], vivo: () => true, jugando: () => false, puerto: () => c.puerto, Socket: c.Socket, agente: () => AG, alEvento: (t, d) => ev.push([t, d]) });
  assert.deepEqual(await cl.asegurar(), { ok: true }); assert.equal(cl.partes.avisos, false); await z(650); assert.equal(ev.length, 0); s.w.NotificationStore = N; s.w.settingsStore = G; await z(650); assert.deepEqual(ev.map(([t, d]) => [t, [...d.faltan]]), [['partes', []]]);
  assert.equal(N.BShowToast({ ver: true }, { eType: 33, data: {} }), false); await cl.soltar(); assert.equal(N.BShowToast({ ver: true }, {}), true); c.cerrar();
});
