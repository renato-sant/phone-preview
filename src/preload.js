const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  set: (p) => ipcRenderer.send('set', p),
  minimize: () => ipcRenderer.send('minimize'),
  close: () => ipcRenderer.send('close'),
  onInit: (f) => ipcRenderer.on('init', (_e, d) => f(d)),
  onLayout: (f) => ipcRenderer.on('layout', (_e, d) => f(d)),
});
