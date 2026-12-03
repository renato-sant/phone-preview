const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  set: (p) => ipcRenderer.send('set', p),
  clearCache: () => ipcRenderer.invoke('clear-cache'),
  minimize: () => ipcRenderer.send('minimize'),
  close: () => ipcRenderer.send('close'),
  onInit: (f) => ipcRenderer.on('init', (_e, d) => f(d)),
  onLayout: (f) => ipcRenderer.on('layout', (_e, d) => f(d)),
});
