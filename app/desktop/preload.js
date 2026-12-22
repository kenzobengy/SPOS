const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('sposDesk', { os: process.platform === 'darwin' ? 'mac' : 'win', refocus: () => ipcRenderer.send('refocus') });
