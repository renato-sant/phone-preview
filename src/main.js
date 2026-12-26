const { app, BrowserWindow, ipcMain, screen, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');
const devices = require('./devices');

const BEZEL = 14, TOOLBAR = 50, TOOLBAR_STACKED = 82, NARROW = 430;
// barra de 2 linhas (URL empilhada) quando o aparelho é estreito
const tbFor = (dw) => (dw + BEZEL * 2 <= NARROW ? TOOLBAR_STACKED : TOOLBAR);
const APP_ID = 'com.phonepreview.app';
const ICON = path.join(__dirname, '..', 'build', 'icon.png');
const cfgFile = () => path.join(app.getPath('userData'), 'config.json');
const defaults = { url: 'http://localhost:8000', device: 'iphone-15', custom: { w: 400, h: 800 }, landscape: false, auto: true, mode: 'window', onTop: true, opacity: 1, bounds: null, pos: null };
let cfg = { ...defaults };
try { cfg = { ...defaults, ...JSON.parse(fs.readFileSync(cfgFile(), 'utf8')) }; } catch {}
// auto desligado sem tamanho salvo: sobra do falso "redimensionado pelo usuário" no Linux
if (!cfg.auto && !cfg.bounds) cfg.auto = true;
const save = () => { try { fs.writeFileSync(cfgFile(), JSON.stringify(cfg)); } catch {} };

// CLI: phone-preview <url> --device <id> --float
const args = process.argv.slice(app.isPackaged ? 1 : 2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--device' && args[i + 1]) cfg.device = args[++i];
  else if (args[i] === '--float') cfg.mode = 'float';
  else if (/^https?:\/\//.test(args[i]) || /^localhost/.test(args[i])) cfg.url = args[i].startsWith('http') ? args[i] : 'http://' + args[i];
}

let win;
let programmatic = false;
// No Linux o gerenciador de janelas aplica tamanhos de forma assíncrona e o Electron
// não emite 'resized'/'moved': ali esperamos a janela assentar antes de decidir e salvar.
const LINUX = process.platform === 'linux';
const SETTLE = 300, MIN_W = 300, MIN_H = 480;
let target = null; // último tamanho pedido pelo app
const isFloat = () => cfg.mode === 'float';
const pad = () => (isFloat() ? 0 : 16);

function devSize() {
  const d = devices.find((x) => x.id === cfg.device) || devices[1];
  const base = d.id === 'custom' ? { ...d, ...cfg.custom } : d;
  return cfg.landscape ? { ...base, w: base.h, h: base.w } : base;
}
function layout() {
  const d = devSize(), P = pad();
  const [cw, ch] = win.getContentSize();
  const sc = (tb) => Math.max(0.2, Math.min(1, (ch - tb - BEZEL * 2 - P * 2) / d.h, (cw - BEZEL * 2 - P * 2) / d.w));
  let TB = tbFor(Math.round(d.w * sc(TOOLBAR)));
  const scale = sc(TB);
  const w = Math.round(d.w * scale) + BEZEL * 2, h = Math.round(d.h * scale) + BEZEL * 2 + TB;
  win.webContents.send('layout', { d, scale, tb: TB, auto: cfg.auto, mode: cfg.mode, stage: { x: Math.round((cw - w) / 2), y: Math.max(0, Math.round((ch - h) / 2)), w, h } });
}
function fitSize(wa) {
  const d = devSize(), P = pad();
  const sc = (tb) => Math.min(1, (wa.height - tb - BEZEL * 2 - P * 2) / d.h, (wa.width - BEZEL * 2 - P * 2) / d.w);
  const TB = tbFor(Math.round(d.w * sc(TOOLBAR)));
  const scale = sc(TB);
  return { w: Math.round(d.w * scale) + BEZEL * 2 + P * 2, h: Math.round(d.h * scale) + BEZEL * 2 + TB + P * 2 };
}
function autoSize() {
  const { w, h } = fitSize(screen.getDisplayMatching(win.getBounds()).workArea);
  programmatic = true;
  if (win.isMaximized()) win.unmaximize();
  target = isFloat() ? { w, h } : { w: Math.max(w, MIN_W), h: Math.max(h, MIN_H) };
  const rz = win.isResizable();
  win.setResizable(true); win.setContentSize(w, h); win.setResizable(rz);
  setTimeout(() => { programmatic = false; }, 250);
  layout();
}

function create(pos) {
  const fl = isFloat();
  const b = cfg.bounds, at = pos || (fl ? cfg.pos : b) || {};
  const keep = !fl && !cfg.auto && b?.width && b?.height;
  // já nasce no tamanho certo, sem redimensionar logo depois de aparecer
  const disp = Number.isFinite(at.x) && Number.isFinite(at.y) ? screen.getDisplayNearestPoint({ x: at.x, y: at.y }) : screen.getPrimaryDisplay();
  const fit = fitSize(disp.workArea);
  win = new BrowserWindow({
    width: keep ? b.width : fit.w, height: keep ? b.height : fit.h,
    x: at.x, y: at.y, minWidth: fl ? undefined : MIN_W, minHeight: fl ? undefined : MIN_H,
    icon: ICON, title: 'Phone Preview',
    frame: false, show: false, resizable: !fl, hasShadow: !fl,
    transparent: fl, backgroundColor: fl ? '#00000000' : '#2b2d31',
    alwaysOnTop: cfg.onTop, opacity: cfg.opacity,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, webviewTag: true },
  });
  const w = win;
  w.once('ready-to-show', () => w.show());
  w.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  w.webContents.on('did-finish-load', () => {
    w.webContents.send('init', { cfg, devices });
    if (fl || cfg.auto || !b?.width) autoSize(); else layout();
  });
  const saveBounds = () => {
    if (w !== win || w.isDestroyed()) return;
    const bb = w.getBounds();
    cfg.pos = { x: bb.x, y: bb.y };
    if (!fl && !w.isMaximized()) cfg.bounds = bb;
    save();
  };
  if (LINUX) {
    let timer;
    const settle = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (w !== win || w.isDestroyed()) return;
        const [cw, ch] = w.getContentSize();
        if (!fl && cfg.auto && target && (Math.abs(cw - target.w) > 2 || Math.abs(ch - target.h) > 2)) cfg.auto = false;
        layout();
        saveBounds();
      }, SETTLE);
    };
    w.on('resize', () => { if (w !== win) return; layout(); settle(); });
    w.on('move', settle);
    w.on('closed', () => clearTimeout(timer));
  } else {
    w.on('resize', () => { if (w !== win) return; if (!programmatic && cfg.auto && !fl) { cfg.auto = false; save(); } layout(); });
    w.on('resized', saveBounds);
    w.on('moved', saveBounds);
  }
  w.webContents.on('will-attach-webview', (e, prefs, params) => {
    delete prefs.preload; prefs.nodeIntegration = false; prefs.contextIsolation = true; prefs.sandbox = true;
    const ok = params.src === 'about:blank' || /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|192\.168\.|10\.)/.test(params.src);
    if (!ok) e.preventDefault();
  });
  w.webContents.on('did-attach-webview', (_e, wc) => {
    try {
      wc.debugger.attach('1.3');
      wc.debugger.sendCommand('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      wc.debugger.sendCommand('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
    } catch {}
    wc.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  });
}

function setMode(m) {
  if (m === cfg.mode) return;
  const old = win, bb = old.getBounds();
  cfg.mode = m; cfg.pos = { x: bb.x, y: bb.y }; save();
  create({ x: bb.x, y: bb.y });
  old.destroy();
}

ipcMain.on('set', (_e, patch) => {
  if ('mode' in patch) return setMode(patch.mode);
  Object.assign(cfg, patch); save();
  if ('onTop' in patch) win.setAlwaysOnTop(cfg.onTop);
  if ('opacity' in patch) win.setOpacity(cfg.opacity);
  if ('device' in patch || 'custom' in patch || 'landscape' in patch) { if (cfg.auto || isFloat()) autoSize(); else layout(); }
  if (patch.auto) autoSize();
});
// Limpa cache HTTP, service workers, localStorage, cookies etc. da sessão do webview.
ipcMain.handle('clear-cache', async () => {
  const ses = session.defaultSession;
  await ses.clearCache();
  await ses.clearStorageData();
  await ses.clearCodeCaches({}).catch(() => {});
  return true;
});
ipcMain.on('minimize', () => win.minimize());
ipcMain.on('close', () => app.quit());
// Primeira execução: cria atalhos na Área de Trabalho e no Menu Iniciar (Windows).
function ensureShortcuts() {
  if (process.platform !== 'win32' || cfg.shortcutsDone) return;
  try {
    const packaged = app.isPackaged;
    const base = {
      target: process.execPath,
      args: packaged ? '' : `"${app.getAppPath()}"`,
      cwd: packaged ? path.dirname(process.execPath) : app.getAppPath(),
      icon: packaged ? process.execPath : path.join(app.getAppPath(), 'build', 'icon.ico'),
      iconIndex: 0,
      description: 'Phone Preview - janela em formato de celular para o seu dev server',
      appUserModelId: APP_ID,
    };
    const targets = [
      path.join(app.getPath('desktop'), 'Phone Preview.lnk'),
      path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Phone Preview.lnk'),
    ];
    let ok = true;
    for (const t of targets) { if (!shell.writeShortcutLink(t, 'create', base)) ok = false; }
    if (ok) { cfg.shortcutsDone = true; save(); }
  } catch {}
}

app.setAppUserModelId(APP_ID);
app.whenReady().then(() => { create(); ensureShortcuts(); });
app.on('window-all-closed', () => app.quit());
