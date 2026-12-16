const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const crypto = require('crypto');

let mainWindow = null;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1080,
    minHeight: 720,
    frame: false,
    backgroundColor: '#0b0a10',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });
}

function downloadBuffer(url, redirectsLeft = 3) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        },
        timeout: 6000
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
          res.resume();
          resolve(downloadBuffer(res.headers.location, redirectsLeft - 1));
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('TTS request timed out'));
    });
  });
}

ipcMain.handle('synthesizeJapanese', async (_event, rawText) => {
  const cleanText = String(rawText || '').trim().slice(0, 140);
  if (!cleanText) return null;

  const cacheDir = path.join(app.getPath('userData'), 'ttsCache');
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
  } catch (err) {
    void err;
  }

  const hash = crypto.createHash('sha1').update(cleanText).digest('hex');
  const cacheFile = path.join(cacheDir, `${hash}.mp3`);

  try {
    if (fs.existsSync(cacheFile)) {
      const cached = fs.readFileSync(cacheFile);
      if (cached.length > 256) {
        return cached.toString('base64');
      }
    }
  } catch (err) {
    void err;
  }

  const encoded = encodeURIComponent(cleanText);
  const endpoints = [
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ja&q=${encoded}`,
    `https://dict.youdao.com/dictvoice?le=jap&audio=${encoded}`
  ];

  for (let i = 0; i < endpoints.length; i++) {
    try {
      const buf = await downloadBuffer(endpoints[i]);
      if (buf && buf.length > 256) {
        try {
          fs.writeFileSync(cacheFile, buf);
        } catch (err) {
          void err;
        }
        return buf.toString('base64');
      }
    } catch (err) {
      void err;
    }
  }

  return null;
});

ipcMain.on('windowMinimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('windowToggleMaximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.on('windowClose', () => {
  if (mainWindow) mainWindow.close();
});

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
