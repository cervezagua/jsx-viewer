const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Receive file content from main process (argv, second-instance, dialog)
  onFileOpened: (callback) => {
    ipcRenderer.removeAllListeners('file-opened');
    ipcRenderer.on('file-opened', (event, data) => callback(data));
  },

  // Trigger native file open dialog
  openFileDialog: () => {
    ipcRenderer.invoke('open-file-dialog');
  },

  // Resolve a dropped File to its filesystem path (File.path was removed in Electron 32)
  getPathForFile: (file) => {
    return webUtils.getPathForFile(file);
  },

  // Read a file by path (for drag-and-drop)
  readFile: (filePath) => {
    return ipcRenderer.invoke('read-file', filePath);
  }
});
