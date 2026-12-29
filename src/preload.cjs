const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('universalCV', {
  load: () => ipcRenderer.invoke('workspace:load'),
  save: (value) => ipcRenderer.invoke('workspace:save', value),
  modelStatus: () => ipcRenderer.invoke('model:status'),
  downloadModel: () => ipcRenderer.invoke('model:download'),
  cancel: () => ipcRenderer.invoke('model:cancel'),
  generate: (settings, application, base) => ipcRenderer.invoke('model:generate', settings, application, base),
  revise: (settings, application, base, instruction, target) => ipcRenderer.invoke('model:revise', settings, application, base, instruction, target),
  onProgress: (listener) => ipcRenderer.on('model:progress', (_event, value) => listener(value)),
  importPosting: (url) => ipcRenderer.invoke('posting:import', url),
  openPosting: (url) => ipcRenderer.invoke('posting:open', url),
  pastePosting: () => ipcRenderer.invoke('posting:paste'),
  importResume: () => ipcRenderer.invoke('resume:import'),
  chooseFolder: (current) => ipcRenderer.invoke('folder:choose', current),
  openFolder: (id) => ipcRenderer.invoke('folder:open', id),
  exportDrafts: (settings, application) => ipcRenderer.invoke('drafts:export', settings, application),
  openOllamaWebsite: () => ipcRenderer.invoke('ollama:website'),
});
