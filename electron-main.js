const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    backgroundColor: '#020617', // Match slate-950
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false, // For simple migration. In prod, preload scripts are safer.
      webSecurity: false // Optional: Helps if you have issues loading local videos
    },
    autoHideMenuBar: true, // Hide the standard file menu
  });

  // Load the app
  // In development, load from Vite server
  // In production, load from built file
  const isDev = !app.isPackaged;
  
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});