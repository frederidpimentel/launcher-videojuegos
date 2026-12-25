'use strict';
/* Único puente entre la interfaz y el sistema */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('launcher', {
  inicio: () => ipcRenderer.invoke('inicio'),
  steam: (accion, id) => ipcRenderer.invoke('steam', accion, id),
  instalacion: id => ipcRenderer.invoke('instalacion', id),
  instalar: (id, opciones) => ipcRenderer.invoke('instalar', id, opciones),
  cancelar: id => ipcRenderer.invoke('cancelar', id),
  ordenarDeseos: ids => ipcRenderer.invoke('ordenarDeseos', ids),
  energia: que => ipcRenderer.invoke('energia', que),
  imagenPropia: (id, tipo, datos) => ipcRenderer.invoke('imagenPropia', id, tipo, datos),
  fondos: () => ipcRenderer.invoke('fondos'),
  fondoVideo: que => ipcRenderer.invoke('fondoVideo', que),
  notificar: (titulo, texto) => ipcRenderer.invoke('notificar', titulo, texto),
  informe: () => ipcRenderer.invoke('informe'),
  deseo: (id, poner) => ipcRenderer.invoke('deseo', id, poner),
  sesion: () => ipcRenderer.invoke('sesion'),
  entrar: () => ipcRenderer.invoke('entrar'),
  familia: () => ipcRenderer.invoke('familia'),
  salir: () => ipcRenderer.invoke('salir'),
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
  alJugar: f => { ipcRenderer.on('juego', (_, x) => f(x)); },
  alCambiar: f => { ipcRenderer.on('biblioteca', (_, p) => f(p)); }
});
