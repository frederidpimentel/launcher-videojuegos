'use strict';
/* Único puente entre la interfaz y el sistema */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('launcher', {
  inicio: () => ipcRenderer.invoke('inicio'),
  steam: (accion, id) => ipcRenderer.invoke('steam', accion, id),
  ficha: id => ipcRenderer.invoke('ficha', id),
  conectar: clave => ipcRenderer.invoke('conectar', clave),
  desconectar: () => ipcRenderer.invoke('desconectar'),
  sincronizar: () => ipcRenderer.invoke('sincronizar'),
  amigos: () => ipcRenderer.invoke('amigos'),
  tienda: (que, valor) => ipcRenderer.invoke('tienda', que, valor),
  imagenes: () => ipcRenderer.invoke('imagenes'),
  lista: () => ipcRenderer.send('lista'),
  autoinicio: on => ipcRenderer.invoke('autoinicio', on),
  guardar: texto => ipcRenderer.send('guardar', texto),
  alCambiar: f => { ipcRenderer.on('biblioteca', (_, p) => f(p)); }
});
