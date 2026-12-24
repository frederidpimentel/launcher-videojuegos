'use strict';
/* Único puente entre la interfaz y el sistema */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('launcher', {
  inicio: () => ipcRenderer.invoke('inicio'),
  steam: (accion, id) => ipcRenderer.invoke('steam', accion, id),
  ficha: id => ipcRenderer.invoke('ficha', id),
  autoinicio: on => ipcRenderer.invoke('autoinicio', on),
  guardar: texto => ipcRenderer.send('guardar', texto),
  alCambiar: f => { ipcRenderer.on('biblioteca', (_, p) => f(p)); }
});
