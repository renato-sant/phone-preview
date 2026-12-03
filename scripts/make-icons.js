// Gera build/icon.png (512) e build/icon.ico a partir de build/icon.svg.
// Uso: npx electron scripts/make-icons.js
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'build');
const SIZES = [16, 24, 32, 48, 64, 128, 256];

app.whenReady().then(async () => {
  const svg = fs.readFileSync(path.join(root, 'icon.svg'), 'utf8');
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await win.loadURL('data:text/html,<html></html>');
  const render = (size) => win.webContents.executeJavaScript(`new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = ${size};
      c.getContext('2d').drawImage(img, 0, 0, ${size}, ${size});
      res(c.toDataURL('image/png').split(',')[1]);
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(${JSON.stringify(svg)})));
  })`).then((b64) => Buffer.from(b64, 'base64'));

  fs.writeFileSync(path.join(root, 'icon.png'), await render(512));
  const pngs = [];
  for (const s of SIZES) pngs.push({ s, data: await render(s) });

  // ICO com imagens PNG embutidas
  const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const dirs = pngs.map(({ s, data }) => {
    const d = Buffer.alloc(16);
    d[0] = s >= 256 ? 0 : s; d[1] = s >= 256 ? 0 : s;
    d.writeUInt16LE(1, 4); d.writeUInt16LE(32, 6);
    d.writeUInt32LE(data.length, 8); d.writeUInt32LE(offset, 12);
    offset += data.length;
    return d;
  });
  fs.writeFileSync(path.join(root, 'icon.ico'), Buffer.concat([head, ...dirs, ...pngs.map((p) => p.data)]));
  console.log('icones gerados em', root);
  app.quit();
});
