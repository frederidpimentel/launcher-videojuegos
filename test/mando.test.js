'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { crearMandos, deBluez, deUpower, tiene, nombreDe } = require('../src/main/mandos'), { crearPin } = require('../src/main/pin'), { crearVolumen } = require('../src/main/volumen'), { crearGuia, cambiar } = require('../src/main/guia'), { crearPartida } = require('../src/main/juego');
const tmp = n => fs.mkdtempSync(path.join(os.tmpdir(), n)), z = ms => new Promise(r => setTimeout(r, ms)), w = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, String(t)); };
const TECLAS = '7fdb000000000000 0 0 0 0';
function poner(r, k, v, p, n, bat){ const d = `${r}/sys/${k}/device`; w(d + '/id/vendor', v); w(d + '/id/product', p); w(d + '/name', n); w(d + '/capabilities/key', TECLAS); if (bat !== undefined){ w(d + '/power_supply/a/capacity', bat); w(d + '/power_supply/a/status', 'Discharging'); } w(`${r}/dev/${k}`, ''); }
const evento = (c, x, t = 1) => { const b = Buffer.alloc(24); b.writeUInt16LE(t, 16); b.writeUInt16LE(c, 18); b.writeInt32LE(x, 20); return b; };

test('mandos: nombre, batería, avisos y botón central', async () => {
  const r = tmp('ma-'), o = [], h = []; poner(r, 'event1', '054c', '0ce6', 'Sony DualSense', 80); w(r + '/sys/event2/device/capabilities/key', '0 0 0 0 1'); poner(r, 'event3', '28de', '11ff', 'Microsoft X-Box 360 pad 0');
  const m = crearMandos({ dev: r + '/dev', sys: r + '/sys', alHome: q => h.push(q.nombre), alCambiar: (e, q) => o.push(e + ':' + q.nombre + ':' + (q.bat ? q.bat.n : '-')), paso: 10, repaso: 40, largo: 150 });
  m.empezar(); assert.deepEqual(m.lista().map(q => [q.nombre, q.marca, q.bat.n]), [['DualSense', 'ps', 3]], 'ni los teclados ni el mando virtual de Steam cuentan'); assert.deepEqual(o, [], 'los que ya estaban no se anuncian');
  poner(r, 'event4', '045e', '0b13', 'Xbox Wireless Controller', 12); await z(90); assert.deepEqual(o, ['conectado:Mando Xbox Series:2']);
  const f = r + '/dev/event1'; fs.appendFileSync(f, evento(304, 1)); fs.appendFileSync(f, evento(304, 0)); fs.appendFileSync(f, evento(316, 1)); await z(40); assert.deepEqual(h, []); fs.appendFileSync(f, evento(316, 0)); await z(40); assert.deepEqual(h, ['DualSense']);
  fs.appendFileSync(f, evento(316, 1)); await z(220); fs.appendFileSync(f, evento(316, 0)); await z(40); assert.equal(h.length, 1, 'mantenerlo pulsado es para apagar el mando');
  fs.rmSync(r + '/sys/event4', { recursive: true }); await z(90); assert.equal(o.at(-1).split(':')[0], 'desconectado'); m.parar();
  assert.equal(tiene(TECLAS, 304), true); assert.equal(tiene('0 0 0 0 1', 304), false); assert.equal(nombreDe('1234', '1', '8BitDo Pro 2 Wireless Controller'), '8BitDo Pro 2');
});
test('mandos: la batería llega después de conectar, un aviso por escalón y sin batería', async () => {
  const r = tmp('mb-'), o = []; let ext = null; fs.mkdirSync(r + '/sys'); fs.mkdirSync(r + '/dev');
  const m = crearMandos({ dev: r + '/dev', sys: r + '/sys', paso: 10, repaso: 30, cada: 20, externa: async u => u === 'aa:bb:cc:dd:ee:ff' ? ext : null, alCambiar: (e, q) => o.push([e, q.bat ? q.bat.pc : null, q.bat ? q.bat.n : null, !!q.primera, !!q.agotado, !!q.pronto].join()) }); m.empezar();
  const con = () => { poner(r, 'event5', '045e', '0b13', 'Xbox Wireless Controller'); w(r + '/sys/event5/device/uniq', 'aa:bb:cc:dd:ee:ff'); }, pon = async pc => { ext = { pc, n: pc > 50 ? 3 : pc > 10 ? 2 : pc > 1 ? 1 : 0, carga: false }; await z(90); return o.splice(0); };
  con(); await z(70); assert.deepEqual(o.splice(0), ['conectado,,,false,false,false'], 'sin esperar a la batería'); assert.deepEqual(await (async () => { ext = { pc: 80, n: 3, carga: false }; await z(330); return o.splice(0); })(), ['bateria,80,3,true,false,false']);
  assert.deepEqual(await pon(60), ['bateria,60,3,false,false,false']); assert.deepEqual(await pon(50), ['bateria,50,2,false,false,false', 'nivel,50,2,false,false,false']); assert.deepEqual(await pon(40), ['bateria,40,2,false,false,false'], 'una sola vez por escalón');
  assert.equal((await pon(10)).at(-1), 'nivel,10,1,false,false,false'); assert.equal((await pon(1)).at(-1), 'nivel,1,0,false,false,false'); fs.rmSync(r + '/sys/event5', { recursive: true }); await z(80); assert.deepEqual(o.splice(0), ['desconectado,1,0,false,true,true'], 'se quedó sin batería'); m.parar();
});
test('batería por Bluetooth: BlueZ y UPower', () => {
  const B = "({objectpath '/org/bluez': {'org.freedesktop.DBus.Introspectable': {}}, '/org/bluez/hci0/dev_11_22_33_44_55_66': {'org.bluez.Device1': {'Address': <'11:22:33:44:55:66'>, 'Adapter': <objectpath '/org/bluez/hci0'>}, 'org.bluez.Battery1': {'Percentage': <byte 0x0a>}}, '/org/bluez/hci0/dev_AA_BB_CC_DD_EE_FF': {'org.bluez.Device1': {'Name': <'Xbox Wireless Controller'>}, 'org.bluez.Battery1': {'Percentage': <byte 0x50>, 'Source': <'x'>}}, '/org/bluez/hci0/dev_AA_BB_CC_DD_EE_FF/service001f': {'org.bluez.GattService1': {'Device': <objectpath '/org/bluez/hci0/dev_AA_BB_CC_DD_EE_FF'>}}, '/org/bluez/hci0/dev_77_22_33_44_55_66': {'org.bluez.Device1': {}}},)";
  assert.deepEqual(deBluez(B, 'aa:bb:cc:dd:ee:ff'), { pc: 80, n: 3, carga: false }); assert.deepEqual(deBluez(B, '11:22:33:44:55:66'), { pc: 10, n: 1, carga: false }); assert.equal(deBluez(B, '77:22:33:44:55:66'), null); assert.equal(deBluez(B, '99:22:33:44:55:66'), null);
  const U = 'Device: /org/freedesktop/UPower/devices/battery_BAT0\n  serial: 1\n    percentage:          70%\n\nDevice: /org/freedesktop/UPower/devices/gaming_input_dev_AA\n  native-path:  /org/bluez/hci0/dev_AA\n  serial:               AA:BB:CC:DD:EE:FF\n  gaming-input\n    state:               discharging\n    percentage:          45%\n'; assert.deepEqual(deUpower(U, 'aa:bb:cc:dd:ee:ff'), { pc: 45, n: 2, carga: false }); assert.equal(deUpower(U.replace('45%', '45% (should be ignored)'), 'aa:bb:cc:dd:ee:ff'), null);
});
test('PIN: solo se guarda la huella, espera tras cinco fallos y pide el actual para cambiarlo', () => {
  const f = tmp('pi-') + '/pin.json'; let t = 1e6; const p = crearPin({ archivo: f, ahora: () => t }); assert.equal(p.hay(), false); assert.deepEqual(p.poner('', '12a4'), { ok: false }); assert.deepEqual(p.poner('', '7'), { ok: true }, 'el largo lo elige el usuario'); assert.deepEqual(p.poner('7', '123456789012'), { ok: true }); assert.equal(p.probar('123456789012').ok, true); assert.deepEqual(p.poner('123456789012', '2468'), { ok: true }); assert.equal(p.hay(), true);
  assert.ok(!fs.readFileSync(f, 'utf8').includes('2468')); assert.equal(fs.statSync(f).mode & 0o777, 0o600); assert.deepEqual(p.probar('2468'), { ok: true }); assert.equal(p.poner('0000', '1111').ok, false);
  for (let i = 0; i < 3; i++) p.probar('1111'); assert.ok(p.probar('1111').espera > 0); assert.equal(p.probar('2468').ok, false, 'ni el bueno durante la espera'); t += 31000; assert.equal(p.probar('2468').ok, true); assert.deepEqual(p.poner('2468', null), { ok: true }); assert.equal(p.hay(), false);
});
test('volumen: PipeWire y, si no está, PulseAudio', async () => {
  const o = [], a = crearVolumen({ correr: async (c, ...x) => { o.push([c, ...x].join(' ')); return c === 'wpctl' ? 'Volume: 0.40 [MUTED]\n' : null; } }); assert.deepEqual(await a.leer(), { v: 40, mudo: true }); await a.poner(130); assert.equal(o[1], 'wpctl set-volume @DEFAULT_AUDIO_SINK@ 1.00');
  const b = crearVolumen({ correr: async (c, x) => c === 'wpctl' ? null : x === 'get-sink-volume' ? 'Volume: front-left: 32768 / 50% / -18 dB' : 'Mute: no' }); assert.deepEqual(await b.leer(), { v: 50, mudo: false }); assert.equal(await crearVolumen({ correr: async () => null }).leer(), null);
});
test('menú de Steam: cambia una sola línea, con copia y Steam cerrado', async () => {
  const f = tmp('gu-') + '/localconfig.vdf', T = '"UserLocalConfigStore"\n{\n\t"friends"\n\t{\n\t\t"Controller_CheckGuideButton"\t\t"7"\n\t}\n}\n'; fs.writeFileSync(f, T); let vivo = true; const o = []; const g = crearGuia({ archivo: () => f, espera: 500, cmd: () => ['steam'], sistema: { vivo: () => vivo, jugando: () => false, correr: async (c, a) => { o.push(a); vivo = a !== '-shutdown'; } } });
  assert.equal(g.estado(), 'si'); assert.deepEqual(await g.poner(false), { ok: true }); assert.equal(g.estado(), 'no'); assert.deepEqual(o, ['-shutdown', '-silent']); assert.equal(fs.readFileSync(f + '.copia-launcher', 'utf8'), T);
  assert.equal(fs.readFileSync(f, 'utf8').replace('\t"Controller_CheckGuideButton"\t\t"0"\n', ''), T, 'el resto queda igual'); assert.equal(cambiar(fs.readFileSync(f, 'utf8'), true).match(/Controller_CheckGuideButton/g).length, 2); assert.equal(cambiar('nada', true), null);
});
test('partida: apartar el juego, volver a él y cerrarlo', async () => {
  let on = true, cierre = false; const o = [], v = [], ventanas = { mirarLista: f => { f(['x', 'b']); return () => {}; }, datosDe: async i => ({ clase: i === 'b' ? 'steam_app_5' : 'otra', titulo: i, steam: false }), activa: async () => 'b', minimizar: async i => v.push('-' + i), activar: async i => v.push('+' + i), pedirCierre: async i => { v.push('x' + i); if (cierre) on = false; }, ocultar: async () => {} };
  const p = crearPartida({ avisar: (i, e) => o.push(e), ventanas, mirar: () => on, procesos: () => [], paso: 10 }); p.seguir('5'); await z(60); assert.equal(o[0], 'abierto'); assert.equal(await p.delante(), true);
  await p.apartar({}); assert.deepEqual(v, ['-b']); v.length = 0; await p.volver(); assert.deepEqual(v, ['+b']); assert.equal(p.ventana, 'b'); v.length = 0;
  await p.apartar({ traer: async () => true }); assert.deepEqual(v, [], 'si el launcher ya está delante no se minimiza'); cierre = true; assert.equal(await p.cerrar({ amable: 400, firme: 50 }), true); assert.deepEqual(v, ['xb']); await z(40); assert.equal(o.at(-1), 'cerrado'); p.parar();
});
test('botón central: lo que abre Steam se retira y lo demás no se toca', async () => {
  const { contener } = require('../src/main/ventanas'); let l = [{ id: 'm', titulo: 'Steam' }], a = 'm', foco = 0, quita = 0; const o = [];
  const acc = { minimizar: async i => { o.push('min ' + i); a = ''; }, ocultar: async i => { o.push('ocultar ' + i); l = l.filter(v => v.id !== i); }, pedirCierre: async i => { o.push('cerrar ' + i); l = l.filter(v => v.id !== i); } };
  const p = contener({ antes: ['m'], seguir: () => true, vuelve: async () => { foco++; }, quitar: () => { quita++; }, tope: 120, paso: 10, listar: async () => l, act: async () => a, acc }); await z(40); assert.deepEqual(o, ['min m'], 'la que ya estaba solo se aparta');
  l.push({ id: 'b', titulo: 'Steam Big Picture Mode' }, { id: 'c', titulo: 'Vale' }); await z(40); assert.deepEqual(o.slice(1), ['ocultar b'], 'los chats se respetan'); l.push({ id: 'n', titulo: 'Steam' }); assert.equal(await p, 3); assert.equal(o.at(-1), 'cerrar n'); assert.deepEqual([foco, quita], [3, 1]);
  let on = true; l = []; const q = contener({ antes: [], seguir: () => on, vuelve: async () => {}, tope: 5000, paso: 10, listar: async () => l, act: async () => '', acc }); on = false; l = [{ id: 'x', titulo: 'Steam' }]; assert.equal(await q, 0, 'si el usuario abre Steam, no se retira');
});
