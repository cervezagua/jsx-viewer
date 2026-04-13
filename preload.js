const { contextBridge, ipcRenderer } = require('electron');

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

  // Read a file by path (for drag-and-drop)
  readFile: (filePath) => {
    return ipcRenderer.invoke('read-file', filePath);
  }
});
