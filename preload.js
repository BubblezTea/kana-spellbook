const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopApi', {
  minimizeWindow: () => ipcRenderer.send('windowMinimize'),
  toggleMaximizeWindow: () => ipcRenderer.send('windowToggleMaximize'),
  closeWindow: () => ipcRenderer.send('windowClose'),
  fetchJapaneseSpeech: (text) => ipcRenderer.invoke('synthesizeJapanese', text)
});
