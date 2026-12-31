/* Se ejecuta dentro de la interfaz de Steam (SharedJSContext), lo envía src/main/cliente.js por el canal de depuración de Steam.
   · Escucha los mismos eventos que ella al abrir un juego (en qué paso va, qué pregunta, qué falla) y los pasa al launcher.
   · Mientras el launcher esté al otro lado, evita que Steam dibuje su ventana o su aviso, porque ya lo muestra el launcher.
   · No cambia ningún archivo. Si el launcher se cierra, a los pocos segundos lo deja todo como estaba y las preguntas pendientes salen en Steam.
   Los nombres salen del código público de esa interfaz. Cada parte se comprueba por separado: si Steam cambia una, las demás siguen. */
(() => {
  if (window.__launcherPuente) try { window.__launcherPuente.fin(); } catch { /* de otra versión */ }
  const C = window.SteamClient, A = C && C.Apps; if (!A || !A.RegisterForGameActionUserRequest || typeof window.__launcherAviso !== 'function') return 'no';
  const di = (t, d) => { try { window.__launcherAviso(JSON.stringify({ t, ...d })); } catch { /* sin nadie al otro lado */ } };
  const PLAZO = 12000, bajas = [], partes = {}, retenidas = []; let visto = Date.now(), reloj = 0;
  const vivo = () => Date.now() - visto < PLAZO, en = f => new RegExp('\\b' + f + '\\b').test(new Error().stack || '');
  const oye = (f, cb) => { try { const h = f(cb); if (h && h.unregister) bajas.push(() => h.unregister()); return true; } catch { return false; } };
  const ficha = id => { try { return window.appStore.GetAppOverviewByAppID(+id) || null; } catch { return null; } };
  const appDe = g => { const n = parseInt(g, 10); if (ficha(n)) return n; try { const o = window.appStore.GetAppOverviewByGameID(g); return o ? o.appid : n; } catch { return n; } };
  const espera = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
  const detalles = id => espera(Promise.resolve(window.appDetailsStore.RequestAppDetails(id)).catch(() => null), 2500);

  /* ===== Preguntas y errores al abrir un juego ===== */
  /* Cada gancho se pone en cuanto existe lo que necesita: recién abierta, la interfaz de Steam tarda en crear sus almacenes */
  let quitaAtajo = () => {};
  const GANCHOS = {
    /* La interfaz de Steam pide la ficha del juego justo antes de dibujar su pregunta. Si esa petición no contesta, la ventana no sale;
       se guarda para poder dársela más tarde (soltar) */
    preguntas(){
      const s = window.appDetailsStore, orig = s.RequestAppDetails; if (typeof orig !== 'function') throw 0;
      s.RequestAppDetails = function(id){ if (vivo() && en('OnGameActionUserRequest')) return new Promise(r => { retenidas.push({ id: +id, ya: () => r(orig.call(s, id)) }); }); return orig.apply(this, arguments); };
      if (s.RequestAppDetails === orig) throw 0; bajas.push(() => { delete s.RequestAppDetails; if (s.RequestAppDetails !== orig) s.RequestAppDetails = orig; });
    },
    /* Con los errores no hay nada que devolver: se corta el dibujo */
    errores(){
      const s = window.appStore, orig = s.GetAppOverviewByGameID; if (typeof orig !== 'function') throw 0;
      s.GetAppOverviewByGameID = function(){ if (vivo() && en('ShowAppLaunchErrorDialogInternal')) throw new Error('El launcher muestra este error'); return orig.apply(this, arguments); };
      if (s.GetAppOverviewByGameID === orig) throw 0; bajas.push(() => { delete s.GetAppOverviewByGameID; if (s.GetAppOverviewByGameID !== orig) s.GetAppOverviewByGameID = orig; });
    },
    /* La tienda de avisos pregunta si cada uno debe verse. Se contesta que no y se manda al launcher, que lo dibuja con su diseño.
       Solo llegan aquí los que Steam iba a enseñar, así que se respeta lo que el usuario tenga elegido en Steam. */
    avisos(){
      const s = window.NotificationStore, ver = s.BShowToast, son = s.ChooseSound; if (typeof ver !== 'function') throw 0;
      s.BShowToast = function(q, n){ const r = ver.apply(this, arguments); if (!vivo()) return r; if (r) try { const a = avisoDe(n); if (a.tipo === 8) setTimeout(() => di('aviso', conInvitacion(a)), 250); else di('aviso', a); } catch { di('aviso', { tipo: n && n.eType }); } return false; };
      if (typeof son === 'function') s.ChooseSound = function(){ return vivo() ? null : son.apply(this, arguments); };
      if (s.BShowToast === ver) throw 0; bajas.push(() => { delete s.BShowToast; if (s.BShowToast !== ver) s.BShowToast = ver; if (son){ delete s.ChooseSound; if (s.ChooseSound !== son) s.ChooseSound = son; } });
    },
    /* Botón Guía: la interfaz de Steam lo recibe y abre o cierra su interfaz superpuesta sobre el juego. Solo se corta eso, y solo si el
       usuario dejó ese botón para el launcher. Con Shift + Tab, que también abre el menú del launcher, igual. Cuando la pide el juego, sigue abriéndose */
    guia(){
      const O = C.Overlay, U = C.System && C.System.UI, mio = () => { try { return vivo() && window.settingsStore.clientSettings.controller_guide_button_focus_steam !== true; } catch { return false; } };
      if (!O || !O.SetOverlayState || !window.settingsStore.clientSettings) throw 0; let toque = 0, atajoT = 0, abiertaT = 0, cual = 0; const orig = O.SetOverlayState, juego = id => { const f = ficha(id); return f && f.gameid ? String(f.gameid) : String(id); };
      if (U && U.RegisterForSystemKeyEvents){
        oye(f => U.RegisterForSystemKeyEvents(f), () => { toque = Date.now(); }); const reg = U.RegisterForSystemKeyEvents;
        /* Lo que se registre desde ahora (la interfaz de cada juego se crea al abrirlo) no se entera de ese botón */
        const n = function(cb){ return reg.call(this, function(e){ if (mio() && e && e.nAppID) return; return cb.apply(this, arguments); }); }; try { U.RegisterForSystemKeyEvents = n; } catch { /* de solo lectura */ }
        if (U.RegisterForSystemKeyEvents === n) bajas.push(() => { U.RegisterForSystemKeyEvents = reg; });
      }
      const n = function(g, e){ if (mio() && +e !== 0 && en('HandleGamepadGuideButtonEvents')) return; return orig.apply(this, arguments); }; try { O.SetOverlayState = n; } catch { /* de solo lectura */ }
      if (O.SetOverlayState === n) bajas.push(() => { O.SetOverlayState = orig; });
      /* Si aun así se abre por ese botón, se cierra al momento */
      quitaAtajo = () => { atajoT = Date.now(); if (cual && atajoT - abiertaT < 1200) orig.call(O, juego(cual), 0); };
      if (O.RegisterForOverlayActivated) oye(f => O.RegisterForOverlayActivated(f), (pid, id, abierta, boton) => { if (abierta){ abiertaT = Date.now(); cual = id; } if (abierta && vivo() && Date.now() - atajoT < 1200){ orig.call(O, juego(id), 0); return; } if (abierta && mio() && (boton === true || Date.now() - toque < 1000)) orig.call(O, juego(id), 0); });
    }
  };
  function poner(){ let n = 0; for (const k in GANCHOS) if (!partes[k]){ try { GANCHOS[k](); partes[k] = true; } catch { partes[k] = false; n++; } } return n; }
  if (poner()){ let v = 0; const t = setInterval(() => { const n = poner(); if (!n || ++v > 1200){ clearInterval(t); di('partes', { faltan: Object.keys(partes).filter(k => !partes[k]) }); } }, 500); bajas.push(() => clearInterval(t)); }
  /* Datos que acompañan a cada pregunta, los mismos que enseña Steam */
  async function datosDe(id, que, det){
    if (que === 'SynchronizingCloud' || que === 'SynchronizingControllerConfig'){
      const red = conexion(); if (det === 'cloudconflict'){ const f = await espera(Promise.resolve(A.GetConflictingFileTimestamps(id)).catch(() => null), 4000); return { red, local: f ? f.rtLocalTime : 0, nube: f ? f.rtRemoteTime : 0 }; }
      return { red };
    }
    if (que === 'ShowLaunchOption'){ const l = await espera(A.GetLaunchOptionsForApp(id), 5000) || []; return { modos: l.map((o, i) => ({ i: o.nIndex ?? i, tipo: +o.eType || 0, texto: String(o.strDescription || ''), juego: String(o.strGameName || '') })) }; }
    if (que === 'ShowInterstitials'){
      const s = ficha(id) || {}, d = await detalles(id) || {}, cs = window.ControllerStore, l = cs && cs.GetControllers ? cs.GetControllers() || [] : [], r = { mandos: l.length, necesita: !!d.bGamepadRequired && s.xbox_controller_support >= 1, mejor: !!s.gamepad_preferred, vr: !!s.vr_only, ps: false };
      try { const [a, b] = cs.BHasPSController(), siapi = s.BHasStoreCategory(59); if ((a || b) && !siapi && d.bControllerSurveyFilledOut) r.ps = cs.BPSControllerSupportMismatch(s, false) && !cs.BPSControllerSupportMismatch(s, true); } catch { /* sin datos del mando */ }
      return r;
    }
    if (que === 'ShowEula'){
      const l = await espera(A.LoadEula(id), 8000) || [], o = [];
      for (const e of l){ let texto = ''; try { const u = new URL(String(e.url).replace('http://', 'https://')); u.searchParams.append('eulaLang', window.__launcherIdioma || 'english'); u.searchParams.append('json', '1'); const j = await (await fetch(u.toString(), { credentials: 'include', signal: AbortSignal.timeout(12000) })).json(); texto = plano(String(j.content || '')); } catch { /* se verá en Steam */ } o.push({ id: String(e.id), version: +e.version || 0, texto }); }
      return { licencias: o };
    }
    return {};
  }
  /* Solo el texto: nada de lo que mande el servidor llega como código a la interfaz del launcher */
  function plano(h){ const d = new DOMParser().parseFromString(h, 'text/html'); d.querySelectorAll('script,style').forEach(e => e.remove()); d.querySelectorAll('br').forEach(e => e.replaceWith('\n')); d.querySelectorAll('p,div,li,tr,h1,h2,h3,h4').forEach(e => e.append('\n')); return (d.body ? d.body.textContent : '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*/g, '\n\n').trim().slice(0, 200000); }
  const conexion = () => { try { if (window.App.BIsOfflineMode()) return 'desconectado'; } catch { /* nombre distinto */ } try { return window.settingsStore.BIsConnectedToSteam() ? 'si' : 'no'; } catch { return ''; } };
  oye(f => A.RegisterForGameActionStart(f), (a, g, que) => { if (que === 'LaunchApp') di('inicio', { a, id: appDe(g) }); });
  oye(f => A.RegisterForGameActionTaskChange(f), (a, g, que, tarea, det) => { if (que === 'LaunchApp') di('tarea', { a, id: appDe(g), tarea: String(tarea || ''), det: String(det || '').slice(0, 200) }); });
  oye(f => A.RegisterForGameActionShowError(f), (a, g, que, error, det) => { di('error', { a, id: appDe(g), error: String(error || ''), det: String(det || '').slice(0, 300) }); });
  oye(f => A.RegisterForGameActionEnd(f), a => { di('fin', { a }); });
  partes.juego = oye(f => A.RegisterForGameActionUserRequest(f), async (a, g, que, pide, det) => {
    if (que !== 'LaunchApp') return; const id = appDe(g); pide = String(pide || ''); det = String(det || '');
    if (!vivo()) return; if (pide === 'CreatingProcess'){ A.ContinueGameAction(a, pide); return; }      /* Steam lo contesta solo */
    let datos = {}; try { datos = await datosDe(id, pide, det); } catch { /* se pregunta sin detalles */ }
    di('pregunta', { a, id, pide, det: det.slice(0, 600), datos });
  });
  if (!partes.juego){ bajas.splice(0).forEach(f => { try { f(); } catch { /* nada que deshacer */ } }); return 'no'; }

  /* ===== Avisos ===== */
  function avisoDe(n){
    let d = n.data; if (d && d.toObject) d = d.toObject(); d = d || {}; const srv = n.eSource === 2, it = srv ? d.item || {} : {}; let c = {}; if (srv) try { c = typeof it.body_data === 'string' ? JSON.parse(it.body_data) : it.body_data || {}; } catch { /* sin cuerpo */ }
    const o = srv ? c : d, t = x => x === undefined || x === null || typeof x === 'object' ? '' : String(x).slice(0, 300), app = o.appid || o.app_id || 0, f = app ? ficha(app) : null, quien = o.steamid || o.steamid_sender || '';
    return { tipo: n.eType, id: app ? t(app) : '', juego: f ? t(f.display_name) : '', quien: t(quien), nombre: t(o.name || o.game_name || o.machine || o.sender_name || o.hostname), titulo: t(o.title), texto: t(o.body || o.description), imagen: t(o.image_url), hecho: o.achieved !== false, van: +o.current_progress || 0, de: +o.max_progress || 0, pc: +(o.pct_remaining ?? -1), n: +(o.new_invite_count || o.new_item_count || o.playtime_remaining || o.seconds_remaining || 0), si: o.connected !== false };
  }

  /* ===== Amigos: el chat y las invitaciones de la propia interfaz de Steam ===== */
  const CH = () => window.g_FriendsUIApp.ChatStore, cuenta = id => Number(BigInt(id) & 0xffffffffn), largo = a => String(BigInt(a) + 76561197960265728n);
  /* Los mensajes llevan etiquetas de Steam ([url], [emoticon]…): aquí se quedan en texto */
  function llano(t){
    t = String(t || ''); const i = t.match(/\[(?:game|lobby)invite[^\]]*?appid="?(\d+)/i);
    const x = t.replace(/\[(game|lobby)invite[^\]]*\](?:[^[]*\[\/\1invite\])?/gi, '').replace(/\[emoticon\]([^[]*)\[\/emoticon\]/gi, ':$1:').replace(/\[sticker[^\]]*\](?:[^[]*\[\/sticker\])?/gi, '(sticker)').replace(/\[img[^\]]*\](?:[^[]*\[\/img\])?/gi, '(imagen)').replace(/(^|[^\\])\[\/?[a-z][^\]]*\]/gi, '$1').replace(/^\[\/?[a-z][^\]]*\]/i, '').replace(/\\\[/g, '[').trim();
    return { x: x.slice(0, 1500), inv: i ? i[1] : '' };
  }
  const invitacionesDe = a => { const m = CH().GameInviteStore.m_mapGameInvites.get(a); return m ? [...m.values()].filter(i => !i.remoteplayString) : []; };
  const inviteA = i => { const f = ficha(i.appID); return { app: String(i.appID), t: i.rtTimestamp, juego: f ? String(f.display_name || '') : '', vale: !i.bDismissed && !i.bAccepted && !i.bOld, hecha: !!i.bAccepted }; };
  /* Steam registra la invitación al recibir el mensaje; el aviso trae solo su texto */
  function conInvitacion(a){ try { const l = llano(a.texto), i = invitacionesDe(cuenta(a.quien)).map(inviteA).filter(q => q.vale && Date.now() / 1000 - q.t < 120).sort((p, q) => q.t - p.t)[0]; a.texto = l.x; if (i){ a.inv = i.app; a.invT = i.t; a.id = i.app; a.juego = i.juego || a.juego; } } catch { /* aviso normal */ } return a; }
  /* ===== Lo que puede pedir el launcher ===== */
  const P = {
    idioma: v => { window.__launcherIdioma = String(v); return true; },
    partes, vivo: () => { visto = Date.now(); return true; }, conexion,
    listo: id => { try { return !!window.App.BHasCurrentUser() && (!id || !!ficha(id)); } catch { return !id || !!ficha(id); } },
    reconectar: () => { try { C.User.Reconnect(); return true; } catch { return false; } },
    /* Un intento anterior que se quedó esperando impide abrir otro */
    limpiar: async id => { let n = 0; try { for (const g of await A.GetActiveGameActions() || []) if (g.strActionName === 'LaunchApp' && (g.bWaitingForUI || appDe(g.gameid) === +id)){ A.CancelGameAction(g.nGameActionID); n++; } } catch { /* versión sin esa lista */ } retenidas.length = 0; return n; },
    jugar: id => { const f = ficha(id); A.RunGame(f && f.gameid ? String(f.gameid) : String(id), '', -1, 100); return true; },
    seguir: (a, v) => { retenidas.length = 0; A.ContinueGameAction(a, String(v)); return true; }, cancelar: a => { retenidas.length = 0; A.CancelGameAction(a); return true; },
    licencia: id => datosDe(+id, 'ShowEula'),
    aceptar: (id, l) => { for (const e of l) A.MarkEulaAccepted(+id, String(e.id), +e.version); return true; },
    /* Se devuelve la pregunta a Steam para que la enseñe él */
    soltar: () => { const n = retenidas.length; retenidas.splice(0).forEach(r => r.ya()); return n; },
    avance: a => espera(new Promise(r => A.GetGameActionDetails(a, g => r({ hecho: parseInt(g.strNumDone, 10) || 0, total: parseInt(g.strNumTotal, 10) || 0, tarea: g.strTaskName || '', espera: !!g.bWaitingForUI }))), 1500),
    atajo: () => { quitaAtajo(); return true; },
    cerrarJuego: id => { const f = ficha(id); A.TerminateApp(f && f.gameid ? String(f.gameid) : String(id), false); return true; },
    desinstalar: id => { C.Installs.OpenUninstallWizard([+id], '0', true); return true; },
    /* Idioma y Steam Input de un juego, con Steam abierto: lo mismo que se elige en sus propiedades. true cuando Steam ya lo da por puesto */
    ponerJuego: async (id, { idioma = '', mando = '' }) => {
      if (idioma){ if (!A.SetAppCurrentLanguage) return false; A.SetAppCurrentLanguage(+id, idioma); } if (mando){ if (!A.SetThirdPartyControllerConfiguration) return false; A.SetThirdPartyControllerConfiguration(+id, +mando); }
      for (let i = 0; i < 12; i++){ await new Promise(r => setTimeout(r, 250)); const d = await detalles(+id) || {}; if ((!idioma || (d.selectedLanguage || {}).strShortName === idioma) && (!mando || +d.eEnableThirdPartyControllerConfiguration === +mando)) return true; } return false;
    },
    /* Los sombreadores que Steam tiene pendientes de bajar para un juego. null: esta versión no lo cuenta */
    graficos: id => { try {
      const s = window.downloadsStore, i = s.GetDownloadItem(+id, '0'), v = s.DownloadOverview('0') || {}, t = ((i && i.update_type_info) || [])[2] || {}, p = (t.progress || [])[2] || {};
      return { on: window.settingsStore.clientSettings.enable_shader_precache !== false, falta: !!t.has_update && !t.completed, hecho: +p.bytes_in_progress || 0, total: +p.bytes_total || 0, activo: v.update_appid === +id && !v.paused };
    } catch { return null; } },
    bajar: id => { try { C.Downloads.ResumeAppUpdate(+id, '0'); return true; } catch { return false; } },
    ajustes: l => { const o = {}, c = window.settingsStore.clientSettings; for (const k of l) o[k] = c[k]; return o; },
    ajustar: async o => { for (const k in o) if (window.settingsStore.clientSettings[k] !== o[k]) await window.settingsStore.GetClientSetting(k)[1](o[k]); return true; },
    /* Con quién se ha hablado, lo que queda por leer y las invitaciones a jugar. null: esta versión de Steam no lo ofrece */
    charlas: () => { try {
      const c = CH(), o = {}, de = a => o[a] = o[a] || { sin: 0, ult: 0, inv: [] }; for (const h of c.FriendChatStore.m_rgFriendChats) Object.assign(de(h.accountid_partner), { sin: h.unread_message_count || 0, ult: h.time_last_message || 0 });
      for (const a of c.GameInviteStore.m_mapGameInvites.keys()) de(a).inv = invitacionesDe(a).map(inviteA).sort((p, q) => q.t - p.t).slice(0, 8); return Object.fromEntries(Object.entries(o).map(([a, v]) => [largo(a), v]));
    } catch { return null; } },
    charla: async (id, leida) => { try {
      const a = cuenta(id), h = CH().FriendChatStore.GetFriendChat(a, true); await espera(Promise.resolve(h.LoadChatLogs()), 4000); if (leida) h.OnActivate();
      return [...h.chat_messages].slice(-80).map(m => ({ yo: m.unAccountID !== a, t: m.rtTimestamp, ...llano(m.strMessage) })).filter(m => m.x || m.inv);
    } catch { return null; } },
    decir: async (id, texto) => { try { await espera(CH().FriendChatStore.GetFriendChat(cuenta(id), true).SendChatMessage(String(texto).replace(/\[/g, '\\[')), 8000); return true; } catch { return false; } },
    invitacion: (id, t, si) => { try { const l = invitacionesDe(cuenta(id)).filter(q => !q.bAccepted && !q.bDismissed && !q.bOld), i = l.find(q => q.rtTimestamp === t) || (si && l.sort((p, q) => q.rtTimestamp - p.rtTimestamp)[0]); if (!i) return false; if (si) i.AcceptGameInvite(); else i.DismissInvite(); return true; } catch { return false; } },
    fin: () => { clearInterval(reloj); visto = 0; P.soltar(); bajas.splice(0).forEach(f => { try { f(); } catch { /* ya no está */ } }); if (window.__launcherPuente === P) delete window.__launcherPuente; return true; }
  };
  reloj = setInterval(() => { if (!vivo()) P.fin(); }, 3000); window.__launcherPuente = P; return 'si';
})()
