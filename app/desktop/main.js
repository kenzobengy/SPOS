// Super Peppe: finestra per Windows e Mac. Le pagine stanno dentro l'app, su un indirizzo interno fisso (cosi' i salvataggi restano).
const { app, BrowserWindow, protocol, net, Menu, ipcMain, session, shell } = require('electron');
const path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, 'www'), URL0 = 'superpeppe://gioco/index.html';
protocol.registerSchemesAsPrivileged([{ scheme: 'superpeppe', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
let win = null;
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  protocol.handle('superpeppe', req => {
    const p = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url).pathname)));
    if (p !== ROOT && !p.startsWith(ROOT + path.sep)) return new Response('', { status: 403 });
    return net.fetch(pathToFileURL(p).toString()).catch(() => new Response('', { status: 404 }));
  });
  const S = session.defaultSession;
  S.setDisplayMediaRequestHandler((req, cb) => cb({ video: req.frame })); // LAB: video del gioco insieme al registro
  S.on('will-download', (e, it) => { // registri, video e salvataggi: in Download, senza domande e senza sovrascrivere
    const fs = require('fs'), d = app.getPath('downloads'), x = path.parse(it.getFilename()); let p = path.join(d, x.base), n = 1;
    while (fs.existsSync(p)) p = path.join(d, `${x.name} (${n++})${x.ext}`); it.setSavePath(p);
  });
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(mac ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { label: 'Vista', submenu: [{ role: 'togglefullscreen' }] }, { role: 'windowMenu' }]) : null);
  win = new BrowserWindow({ width: 1280, height: 760, minWidth: 640, minHeight: 400, backgroundColor: '#10260e', show: false, icon: path.join(__dirname, 'icona.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('superpeppe://')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  ipcMain.on('refocus', () => { if (win && process.platform === 'win32') { win.blur(); win.focus(); } if (win) win.webContents.focus(); });
  win.on('closed', () => { win = null; app.quit(); });
  win.loadURL(URL0);
  if (process.env.SPOS_PROVA) setTimeout(async () => { // collaudo automatico
    const r = await win.webContents.executeJavaScript(process.env.SPOS_JS || 'document.title'); console.log('PROVA ' + JSON.stringify(r));
    require('fs').writeFileSync(process.env.SPOS_PROVA, (await win.webContents.capturePage()).toPNG()); app.quit(); }, +process.env.SPOS_T || 9000);
});
