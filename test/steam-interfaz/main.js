/* Imitación de la interfaz de Steam para las pruebas: una página «SharedJSContext» con canal de depuración, como la de Steam */
const { app, BrowserWindow } = require('electron');
app.commandLine.appendSwitch('no-sandbox'); app.disableHardwareAcceleration();
app.whenReady().then(() => { const w = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: true, contextIsolation: false, sandbox: false, backgroundThrottling: false } }); w.loadFile(__dirname + '/index.html'); });
