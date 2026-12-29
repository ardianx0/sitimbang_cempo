const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("loket", {
  command: (name, value) => ipcRenderer.invoke("loket", name, value),
});
