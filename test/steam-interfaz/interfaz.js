/* Las clases GameActions, LaunchApp y Avisos siguen paso a paso la estructura del código público de Steam (ui.js), con los mismos nombres
   de métodos y almacenes globales. Lo que Steam dibujaría se apunta en DIBUJADO. */
const { spawn } = require('child_process'), fs = require('fs');
const CONF = () => { try { return JSON.parse(fs.readFileSync(process.env.STEAM_ESCENA || '/nada', 'utf8')); } catch { return {}; } };
window.SUPER = []; window.GUIA = id => cb.tecla.forEach(f => f({ eKey: 0, nAppID: id, nControllerIndex: 0 })); window.DIBUJADO = []; window.HECHO = []; window.TOASTS = [];
const cb = { start: [], end: [], task: [], req: [], err: [], ui: [], notif: [], desinst: [], tecla: [], activa: [] }, reg = k => f0 => { const f = (...a) => { try { return f0(...a); } catch (e) { console.error(e.message); } };      /* Steam llama a cada oyente por separado */
  cb[k].push(f); return { unregister: () => { cb[k] = cb[k].filter(x => x !== f); } }; };
const APPS = { 774361: { appid: 774361, gameid: '774361', display_name: 'Blasphemous', xbox_controller_support: 2, gamepad_preferred: true, vr_only: false, BHasStoreCategory: () => false } };
let n = 40; const acc = new Map();
const pausa = ms => new Promise(r => setTimeout(r, ms));
async function abrir(id){
  if ([...acc.values()].some(a => a.id === id)){ HECHO.push('ignorado'); return; }           /* un intento sin terminar bloquea los siguientes */
  const a = { a: ++n, id, tarea: '', hecho: 0, total: 0, espera: false, sigue: null, fin: false }, e = CONF(); acc.set(a.a, a); cb.start.forEach(f => f(a.a, id, 'LaunchApp', 100));
  const tarea = (t, d = '') => { a.tarea = t; cb.task.forEach(f => f(a.a, id, 'LaunchApp', t, d)); }, pide = (q, d = '') => new Promise(r => { a.espera = true; a.sigue = v => { a.espera = false; HECHO.push(q + '=' + v); r(v); }; cb.req.forEach(f => f(a.a, id, 'LaunchApp', q, d)); });
  const vivo = () => acc.has(a.a);
  tarea('Starting'); await pausa(60); tarea('SynchronizingCloud'); if (e.nubeMs) await pausa(e.nubeMs); if (!vivo()) return; if (e.nube) await pide('SynchronizingCloud', e.nube); if (!vivo()) return;
  if (e.modos){ tarea('ShowLaunchOption'); await pide('ShowLaunchOption'); if (!vivo()) return; } if (e.eula){ tarea('ShowEula'); await pide('ShowEula'); if (!vivo()) return; }
  tarea('ShowInterstitials'); await pide('ShowInterstitials'); if (!vivo()) return;
  if (e.vulkan){ tarea('ProcessingShaderCache'); a.total = 100; let ya = false; pide('ProcessingShaderCache').then(() => { ya = true; }); for (let i = 0; i < e.vulkan && !ya && vivo(); i++){ a.hecho = Math.round(i * 100 / e.vulkan); await pausa(200); } a.espera = false; if (!vivo()) return; }
  if (e.raro){ tarea('PreguntaNueva'); await pide('PreguntaNueva', 'x'); if (!vivo()) return; }
  if (e.error){ tarea('Failed'); cb.err.forEach(f => f(a.a, id, 'LaunchApp', 'AppError_' + e.error, '')); acc.delete(a.a); cb.end.forEach(f => f(a.a)); return; }
  tarea('CreatingProcess'); await pide('CreatingProcess'); window.superpuesta(+id); if (e.juego){ const c = spawn('sh', ['-c', e.juego, 'SteamLaunch', 'AppId=' + id, '--', 'juego'], { detached: true, stdio: 'ignore' }); c.unref(); window.PID = c.pid; } await pausa(150); tarea('Completed'); acc.delete(a.a); cb.end.forEach(f => f(a.a));
}
window.fetch = async u => ({ json: async () => ({ content: u.includes('eulaLang=spanish') && u.startsWith('https:') ? '<h1>Licencia</h1><p>Texto &lt;b&gt; de prueba.</p><script>window.MALO=1<\/script>' + '<p>Otra línea de las condiciones.</p>'.repeat(60) : '' }) });
window.SteamClient = {
  Apps: {
    RegisterForGameActionStart: reg('start'), RegisterForGameActionEnd: reg('end'), RegisterForGameActionTaskChange: reg('task'), RegisterForGameActionUserRequest: reg('req'), RegisterForGameActionShowError: reg('err'), RegisterForGameActionShowUI: reg('ui'),
    RunGame: (g, o, i, s) => { HECHO.push(`RunGame ${g} ${i} ${s}`); abrir(String(g)); }, ContinueGameAction: (a, v) => { const x = acc.get(a); if (x && x.sigue) x.sigue(v); }, CancelGameAction: a => { if (!acc.has(a)) return; HECHO.push('cancelado'); acc.delete(a); cb.task.forEach(f => f(a, '774361', 'LaunchApp', 'Cancelled', '')); cb.end.forEach(f => f(a)); },
    GetActiveGameActions: async () => [...acc.values()].map(a => ({ nGameActionID: a.a, gameid: a.id, strActionName: 'LaunchApp', strTaskName: a.tarea, bWaitingForUI: a.espera })), GetGameActionDetails: (a, f) => { const x = acc.get(a) || {}; f({ nGameActionID: a, strTaskName: x.tarea || '', strNumDone: String(x.hecho || 0), strNumTotal: String(x.total || 0), nLaunchOption: 0, bWaitingForUI: !!x.espera }); },
    GetLaunchOptionsForApp: async () => CONF().modos || [], GetConflictingFileTimestamps: async () => ({ rtLocalTime: 1798000000, rtRemoteTime: 1798300000 }), LoadEula: async () => [{ id: '774361_eula_0', url: 'http://store.steampowered.com/eula/774361_eula_0', version: 3 }],
    SetAppCurrentLanguage: (id, l) => { HECHO.push(`idioma ${id} ${l}`); setTimeout(() => { ficha(id).selectedLanguage = { strShortName: l }; }, 400); }, SetThirdPartyControllerConfiguration: (id, n) => { HECHO.push(`mando ${id} ${n}`); ficha(id).eEnableThirdPartyControllerConfiguration = n; },
    MarkEulaAccepted: (...a) => { HECHO.push('eula ' + a.join(' ')); }, TerminateApp: g => { HECHO.push('terminar ' + g); }
  },
  /* Descargas: escena.graf = segundos que tardan los sombreadores del juego; escena.grafT, lo que tarda Steam en pedirlos */
  Downloads: { ResumeAppUpdate: (id, c) => { HECHO.push(`reanudar ${id} ${c}`); if (GR) GR.pausa = false; } },
  Overlay: { SetOverlayState: (g, e) => { SUPER.push(+e); if (+e === 0 || +e === 2) cb.activa.forEach(f => f(1, parseInt(g), +e === 2, false)); }, RegisterForOverlayActivated: reg('activa') }, System: { UI: { RegisterForSystemKeyEvents: reg('tecla') } },
  Notifications: { RegisterForNotifications: reg('notif') }, User: { Reconnect: () => { HECHO.push('reconectar'); } }, Installs: { OpenUninstallWizard: (l, r, s) => { HECHO.push(`desinstalar ${l} ${r} ${s}`); } }
};
/* ===== Almacenes globales ===== */
class AppStore { GetAppOverviewByAppID(e){ return APPS[e]; } GetAppOverviewByGameID(e){ return this.GetAppOverviewByAppID(parseInt(e)); } }
const FICHAS = {}, ficha = id => FICHAS[id] = FICHAS[id] || { selectedLanguage: { strShortName: 'english' }, eEnableThirdPartyControllerConfiguration: 1 }; let GR = null;
class AppDetailsStore { async RequestAppDetails(e){ return { ...ficha(e), unAppID: e, bGamepadRequired: !!CONF().necesita, bControllerSurveyFilledOut: false }; } }
class Settings { clientSettings = { controller_guide_button_focus_steam: true, enable_shader_precache: true, enable_shader_background_processing: false, disable_all_toasts: false, controllerconnect_notification_toast: true, controllerconnect_notification_sound: true, controller_low_battery_notification_toast: true, controller_low_battery_notification_sound: true }; GetClientSetting(e){ return [this.clientSettings[e], async t => { this.clientSettings[e] = t; HECHO.push(`ajuste ${e}=${t}`); }]; } BIsConnectedToSteam(){ return !CONF().sinRed; } }
const T0 = Date.now(), grafs = () => { const e = CONF(); if (!e.graf) return null; if (!GR){ if (Date.now() - T0 < (e.grafT || 0)) return null; GR = { t: Date.now(), hecho: 0, pausa: !!e.grafP }; setInterval(() => { if (!GR.pausa) GR.hecho = Math.min(1, GR.hecho + .1 / CONF().graf); }, 100); } return GR; };
window.downloadsStore = { GetDownloadItem: id => { const g = grafs(); if (!g || +id !== 774361) return undefined; const v = { has_update: false, completed: false, progress: [] }; return { appid: +id, queue_index: 0, update_type_info: [{ ...v }, { ...v }, { has_update: true, completed: g.hecho >= 1, progress: [{}, {}, { bytes_in_progress: Math.round(g.hecho * 4e7), bytes_total: 4e7 }] }] }; }, DownloadOverview: () => ({ update_appid: GR && !GR.pausa ? 774361 : 0, paused: !!(GR && GR.pausa) }) };
window.appStore = new AppStore(); window.appDetailsStore = new AppDetailsStore(); window.settingsStore = new Settings(); window.ControllerStore = { GetControllers: () => [], BHasPSController: () => [false, false] };
window.App = { BIsOfflineMode: () => false, BHasCurrentUser: () => !CONF().sinSesion }; const m9 = window.appStore, lj = window.appDetailsStore;
class LaunchApp {
  OnGameActionStart(e, t){ this.m_nGameActionID = e; this.m_gameid = t; }
  async OnGameActionUserRequest(e, t, n, r){
    let i = m9.GetAppOverviewByGameID(e), a = i ? i.appid : parseInt(e); await lj.RequestAppDetails(a); const c = v => SteamClient.Apps.ContinueGameAction(this.m_nGameActionID, v);
    if (n === 'CreatingProcess'){ c(n); return; } DIBUJADO.push(n + (r ? ':' + r : '')); window.SEGUIR = c;
  }
  ShowAppLaunchErrorDialogInternal(e, t){ const r = m9.GetAppOverviewByGameID(e); DIBUJADO.push('error ' + t + ' ' + r.display_name); }
  OnGameActionShowError(e, t, n, r){ if (n.startsWith('AppError_')) this.ShowAppLaunchErrorDialogInternal(e, Number.parseInt(n.slice(9)), r); }
}
class GameActions {
  m_mapGameActions = new Map();
  constructor(){ const S = SteamClient.Apps; S.RegisterForGameActionStart((...a) => this.OnGameActionStart(...a)); S.RegisterForGameActionUserRequest((...a) => this.OnGameActionUserRequest(...a)); S.RegisterForGameActionShowError((...a) => this.OnGameActionShowError(...a)); }
  OnGameActionStart(e, t, n, r){ const i = new LaunchApp(); i.OnGameActionStart(e, t, n, r); this.m_mapGameActions.set(e, i); }
  OnGameActionUserRequest(t, n, r, i, a){ const o = this.m_mapGameActions.get(t); if (o) o.OnGameActionUserRequest(n, r, i, a); }
  OnGameActionShowError(e, t, n, r, i){ const a = this.m_mapGameActions.get(e); if (a) a.OnGameActionShowError(t, n, r, i); }
}
new GameActions();
const msg = o => ({ toObject: () => ({ ...o }) });
const C8 = { 5: { showToast: true, sound: 3 }, 8: { showToast: true, sound: 2 }, 15: { showToast: true, sound: 1 }, 33: { showToast: true }, 63: { showToast: () => settingsStore.clientSettings.controllerconnect_notification_toast, sound: 1 }, 64: { showToast: () => settingsStore.clientSettings.controllerconnect_notification_toast, sound: 1 } };
/* La interfaz superpuesta de cada juego se crea al abrirlo */
class Superpuesta {
  constructor(id){ this.appid = id; this.gameid = String(id); this.m_bIsOverlayActive = false; this.HandleGamepadGuideButtonEvents = this.HandleGamepadGuideButtonEvents.bind(this); SteamClient.Overlay.RegisterForOverlayActivated((p, a, n) => { if (a === this.appid) this.m_bIsOverlayActive = n; }); }
  Init(){ NotificationStore.AddAppOverlayNotification(this.appid, 1, 33, {}); SteamClient.System?.UI?.RegisterForSystemKeyEvents(this.HandleGamepadGuideButtonEvents); }
  HandleGamepadGuideButtonEvents(e){ e.nAppID === this.appid && (this.m_bIsOverlayActive ? SteamClient.Overlay.SetOverlayState(this.gameid, 0) : SteamClient.Overlay.SetOverlayState(this.gameid, 2)); }
}
window.superpuesta = id => { const s = new Superpuesta(id); s.Init(); return s; };
class Avisos {
  BShowToast(e, t){ let n = e.showToast; return (typeof n == 'boolean' && n) || (typeof n == 'function' && n(t)); }
  ChooseSound(e){ return e.sound || null; }
  ProcessNotification(e, t){ if (settingsStore.clientSettings.disable_all_toasts) return; const s = this.BShowToast(e, t), c = this.ChooseSound(e, t); if (s) TOASTS.push('toast ' + t.eType); else if (c) TOASTS.push('sonido ' + t.eType); }
  AddAppOverlayNotification(e, t, n, r){ const o = C8[n], s = { eType: n, eSource: 1, data: msg(r) }; if (this.BShowToast(o, s)) TOASTS.push('en juego ' + n); }
  probar(tipo, o){ this.ProcessNotification(C8[tipo], { eType: tipo, eSource: 1, data: msg(o) }); }
}
/* ===== Amigos y chat, con los nombres de la interfaz de Steam ===== */
class Invitacion { constructor(a, t, app, c){ Object.assign(this, { unAccountIDInviter: a, rtTimestamp: t, appID: app, connectString: c, bDismissed: false, bAccepted: false }); } get bOld(){ return Date.now() / 1000 - this.rtTimestamp > 21600; } AcceptGameInvite(){ this.bAccepted = true; HECHO.push('acepta ' + this.appID + ' ' + this.connectString); } DismissInvite(){ this.bDismissed = true; HECHO.push('rechaza ' + this.appID); } }
class Charla { constructor(a){ this.accountid_partner = a; this.m = []; this.unread_message_count = 0; } get chat_messages(){ return this.m; } get time_last_message(){ return this.m.length ? this.m.at(-1).rtTimestamp : 0; } async LoadChatLogs(){ await pausa(30); } OnActivate(){ this.unread_message_count = 0; } async SendChatMessage(t){ await pausa(40); this.m.push({ unAccountID: 1, rtTimestamp: Math.floor(Date.now() / 1000), strMessage: t }); HECHO.push('dice ' + t); } }
const FCS = { m_rgFriendChats: [], GetFriendChat(a, c = true){ let h = this.m_rgFriendChats.find(x => x.accountid_partner === a); if (!h && c) this.m_rgFriendChats.push(h = new Charla(a)); return h || null; } }, GIS = { m_mapGameInvites: new Map() };
window.g_FriendsUIApp = { ChatStore: { FriendChatStore: FCS, GameInviteStore: GIS } };
/* Llega un mensaje; si lleva una invitación se apunta aparte, como hace Steam */
window.llega = (a, t) => { const h = FCS.GetFriendChat(a), s = Math.floor(Date.now() / 1000), i = t.match(/\[gameinvite appid="?(\d+)"? connect="([^"]*)"/); h.m.push({ unAccountID: a, rtTimestamp: s, strMessage: t }); h.unread_message_count++; if (i){ if (!GIS.m_mapGameInvites.has(a)) GIS.m_mapGameInvites.set(a, new Map()); GIS.m_mapGameInvites.get(a).set(s, new Invitacion(a, s, +i[1], i[2])); } NotificationStore.probar(8, { steamid: String(BigInt(a) + 76561197960265728n), body: t, title: 'Amigo' }); };
/* Como en Steam, los almacenes no están listos nada más cargar la página */
setTimeout(() => { window.NotificationStore = new Avisos(); }, CONF().tardaMs || 0);
