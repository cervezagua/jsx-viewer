const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;
let pendingFilePath = null;

const SUPPORTED_EXTENSIONS = ['.jsx', '.tsx', '.js', '.ts', '.mjs', '.cjs'];

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (event, argv) => {
    const filePath = extractFilePath(argv);
    if (filePath && mainWindow) {
      sendFileToRenderer(filePath);
    }
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    pendingFilePath = extractFilePath(process.argv);
    createWindow();
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 600,
    minHeight: 400,
    backgroundColor: '#1e1e1e',
    titleBarStyle: 'default',
    title: 'JSX Viewer',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile('viewer.html');

  mainWindow.webContents.on('did-finish-load', () => {
    if (pendingFilePath) {
      sendFileToRenderer(pendingFilePath);
      pendingFilePath = null;
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Extract a supported file path from argv
function extractFilePath(argv) {
  // Walk backwards through argv to find the last argument that looks like a file path
  for (let i = argv.length - 1; i >= 1; i--) {
    const arg = argv[i];
    if (arg.startsWith('--') || arg.startsWith('-')) continue;
    const ext = path.extname(arg).toLowerCase();
    if (SUPPORTED_EXTENSIONS.includes(ext)) {
      const resolved = path.resolve(arg);
      if (fs.existsSync(resolved)) return resolved;
    }
  }
  return null;
}

// Read a file and send its content to the renderer
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

function sendFileToRenderer(filePath) {
  fs.stat(filePath, (statErr, stats) => {
    if (statErr) {
      dialog.showErrorBox('Error', 'Could not read file. Please check the file path and try again.');
      return;
    }
    if (stats.size > MAX_FILE_SIZE) {
      dialog.showErrorBox('Error', 'File is too large (max 10MB).');
      return;
    }
    fs.readFile(filePath, 'utf-8', (err, content) => {
      if (err) {
        dialog.showErrorBox('Error', 'Could not read file. Please check the file path and try again.');
        return;
      }
      // Strip BOM
      if (content.charCodeAt(0) === 0xFEFF) content = content.slice(1);
      const filename = path.basename(filePath);
      mainWindow.webContents.send('file-opened', { filename, content });
      mainWindow.setTitle(filename + ' — JSX Viewer');
    });
  });
}

// IPC: Open file dialog
ipcMain.handle('open-file-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    filters: [
      { name: 'JSX/JS Files', extensions: ['jsx', 'tsx', 'js', 'ts', 'mjs', 'cjs'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    properties: ['openFile']
  });
  if (!result.canceled && result.filePaths[0]) {
    sendFileToRenderer(result.filePaths[0]);
  }
});

// IPC: Read file by path (for drag-and-drop)
ipcMain.handle('read-file', async (event, filePath) => {
  try {
    const resolved = path.resolve(filePath);
    const ext = path.extname(resolved).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.includes(ext)) {
      return { error: 'Unsupported file type' };
    }
    const stats = fs.statSync(resolved);
    if (stats.size > MAX_FILE_SIZE) {
      return { error: 'File is too large (max 10MB)' };
    }
    let content = fs.readFileSync(resolved, 'utf-8');
    if (content.charCodeAt(0) === 0xFEFF) content = content.slice(1);
    const filename = path.basename(resolved);
    mainWindow.setTitle(filename + ' — JSX Viewer');
    return { filename, content };
  } catch (err) {
    return { error: 'Could not read file' };
  }
});

app.on('window-all-closed', () => {
  app.quit();
});
