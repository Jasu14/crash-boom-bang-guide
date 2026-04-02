const { app, BrowserWindow } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'Crash Boom Bang - Speedrun Assistant',
    icon: path.join(__dirname, '..', 'frontend', 'dist', 'crash-boom-bang-guide', 'browser', 'favicon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    autoHideMenuBar: true,
    backgroundColor: '#1a1a2e',
  });

  // In production, load the built Angular app
  const indexPath = path.join(
    __dirname,
    '..',
    'frontend',
    'dist',
    'crash-boom-bang-guide',
    'browser',
    'index.html',
  );

  mainWindow.loadFile(indexPath);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
