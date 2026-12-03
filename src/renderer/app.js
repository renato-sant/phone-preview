const $ = (id) => document.getElementById(id);
const view = $('view'), wait = $('wait'), kb = $('kb'), panel = $('panel');
let cfg, devices, cur = null, timer = null, ready = false;

const TOUCH_CSS = `html,html *{cursor:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='28'%3E%3Ccircle cx='14' cy='14' r='10' fill='rgba(150,150,150,.5)' stroke='white' stroke-width='2'/%3E%3C/svg%3E") 14 14,auto !important}
::-webkit-scrollbar{display:none!important}html{scrollbar-width:none}`;
const INJECT = `(()=>{if(window.__pp)return;window.__pp=1;
const send=(t)=>console.log('__PP__'+t);
const skip=['checkbox','radio','button','submit','file','range','color','reset','image'];
document.addEventListener('focusin',(e)=>{const el=e.target;if(!el||!el.matches)return;
 if(el.matches('textarea,[contenteditable=""],[contenteditable="true"]')||(el.matches('input')&&!skip.includes((el.type||'text').toLowerCase())))
  send(JSON.stringify({t:(el.type||'text').toLowerCase(),im:(el.inputMode||'').toLowerCase()}));});
document.addEventListener('focusout',()=>send('hide'));})()`;

/* ---------- carregamento ---------- */
function load() {
  let u = $('url').value.trim();
  if (!/^https?:\/\//.test(u)) u = 'http://' + u;
  $('url').value = u; api.set({ url: u }); $('waiturl').textContent = u;
  view.loadURL(u).catch(() => {});
}
view.addEventListener('did-fail-load', (e) => {
  if (e.errorCode === -3 || !e.isMainFrame) return;
  wait.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => view.loadURL($('url').value).catch(() => {}), 2000);
});
view.addEventListener('did-finish-load', () => { wait.classList.remove('show'); clearTimeout(timer); });
const lb = $('lb');
view.addEventListener('did-start-loading', () => { lb.style.transition = 'none'; lb.className = ''; void lb.offsetWidth; lb.style.transition = ''; lb.className = 'on'; });
view.addEventListener('did-stop-loading', () => { lb.style.width = '100%'; setTimeout(() => { lb.className = ''; lb.style.width = ''; }, 250); });
view.addEventListener('render-process-gone', (e) => { $('waiturl').textContent = 'Página travou (' + e.reason + '), recarregando…'; wait.classList.add('show'); setTimeout(() => view.reload(), 1000); });
view.addEventListener('did-fail-load', (e) => { if (e.isMainFrame && e.errorCode !== -3) $('waiturl').textContent = e.errorDescription + ' (' + e.errorCode + ') ' + e.validatedURL; });
view.addEventListener('dom-ready', () => {
  if (!ready) { ready = true; applyDevice(); load(); return; }
  view.insertCSS(TOUCH_CSS).catch(() => {});
  view.executeJavaScript(INJECT).catch(() => {});
});

/* ---------- dispositivo / moldura ---------- */
let kbH = 0, inset = 0, sbPx = 0;
const ICONS = '<svg width="17" height="11" viewBox="0 0 17 11"><rect x="0" y="7" width="3" height="4" rx=".8"/><rect x="4.7" y="5" width="3" height="6" rx=".8"/><rect x="9.4" y="2.5" width="3" height="8.5" rx=".8"/><rect x="14" y="0" width="3" height="11" rx=".8"/></svg>'
  + '<svg width="16" height="11" viewBox="0 0 16 11"><path d="M8 10.5 5.6 8a3.4 3.4 0 0 1 4.8 0zM3.5 5.9a6.3 6.3 0 0 1 9 0l-1.3 1.3a4.5 4.5 0 0 0-6.4 0zM1 3.4a9.8 9.8 0 0 1 14 0l-1.3 1.3a8 8 0 0 0-11.4 0z"/></svg>'
  + '<svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="17" height="8" rx="2"/><rect x="23.5" y="4" width="1.8" height="4" rx=".9" opacity=".5"/></svg>';
$('sbr').innerHTML = ICONS;
const clock = () => { const t = new Date(); $('sbt').textContent = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); };
clock(); setInterval(clock, 15000);

function layoutScreen() {
  if (!cur) return;
  const sc = cur.scale;
  view.style.top = sbPx + 'px'; view.style.left = inset + 'px';
  view.style.width = `calc(100% - ${inset}px)`;
  view.style.height = `calc(100% - ${sbPx + kbH}px)`;
  const sb = $('sb'), sbi = $('sbi');
  sb.style.left = inset + 'px'; sb.style.height = sbPx + 'px';
  sbi.style.zoom = sc; sbi.style.width = ((cur.d.w - inset / sc)) + 'px';
  sbi.style.height = (sbPx / sc) + 'px';
  const ios = /iPhone|iPad/.test(cur.d.ua);
  sbi.style.padding = ios ? '0 26px 0 30px' : '0 16px 0 18px';
  sb.style.display = 'block';
}
async function syncSB() {
  if (!ready || !cur) return;
  try {
    const c = await view.executeJavaScript(`(()=>{const m=document.querySelector('meta[name=theme-color]');if(m&&m.content)return m.content;
      let e=document.elementFromPoint(innerWidth/2,2)||document.body;
      while(e){const c=getComputedStyle(e).backgroundColor;if(c&&c!=='rgba(0, 0, 0, 0)'&&c!=='transparent')return c;e=e.parentElement}return '#ffffff'})()`);
    const sb = $('sb'); sb.style.background = c;
    const m = getComputedStyle(sb).backgroundColor.match(/[\d.]+/g) || [255, 255, 255];
    const lum = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]);
    sb.style.color = lum > 150 ? '#111' : '#fff';
  } catch {}
}
view.addEventListener('did-finish-load', () => { syncSB(); setTimeout(syncSB, 600); setTimeout(syncSB, 2500); });
view.addEventListener('did-navigate-in-page', () => syncSB());

function applyDevice() {
  if (!cur || !ready) return;
  view.setUserAgent(cur.d.ua);
  view.setZoomFactor(cur.scale);
  document.body.dataset.mode = cur.mode;
  const sc = cur.scale, r = cur.d.radius * sc, st = document.documentElement.style;
  st.setProperty('--r', r + 'px'); st.setProperty('--ro', (r + 14) + 'px');
  const land = cfg && cfg.landscape, B = 14, hasCut = cur.d.cut !== 'none';
  const isl = cur.d.cut === 'island';
  const sbL = land ? 20 : cur.d.sb;
  sbPx = sbL * sc; inset = 0;
  const c = $('cut'); c.style.cssText = ''; c.style.display = 'none';
  if (hasCut) {
    let a = isl ? 126 : 13, b = isl ? 37 : 13;
    if (land) {
      inset = ((isl ? 11 + 37 : 10 + 13) + 6) * sc;
      [a, b] = [b, a];
      Object.assign(c.style, { left: (B + (isl ? 11 : 10) * sc) + 'px', top: '50%', marginTop: (-b * sc / 2) + 'px' });
    } else {
      Object.assign(c.style, { top: (B + (sbL - b) / 2 * sc) + 'px', left: '50%', marginLeft: (-a * sc / 2) + 'px' });
    }
    Object.assign(c.style, { display: 'block', width: a * sc + 'px', height: b * sc + 'px', borderRadius: Math.min(a, b) * sc / 2 + 'px' });
    if (!isl) c.style.boxShadow = 'inset 0 0 0 2px #111, inset 0 0 0 4px #1a2233';
  }
  layoutScreen();
  syncSB();
  if (kb.classList.contains('show')) renderKB();
}
function updateLabel() {
  if (!cur) return;
  $('devbtn').textContent = cur.d.name + ' ' + cur.d.w + '×' + cur.d.h + ' ▾';
  if (document.activeElement !== $('w')) $('w').value = cur.d.w;
  if (document.activeElement !== $('h')) $('h').value = cur.d.h;
  document.querySelectorAll('#devlist button').forEach((b) => b.classList.toggle('sel', b.dataset.id === cfg.device));
}
api.onInit((d) => {
  cfg = d.cfg; devices = d.devices;
  $('devlist').innerHTML = devices.map((x) => `<button data-id="${x.id}">${x.name}${x.id === 'custom' ? '' : ' ' + x.w + '×' + x.h}</button>`).join('');
  $('url').value = cfg.url;
  $('top').classList.toggle('on', cfg.onTop);
  document.body.dataset.mode = cfg.mode;
});
api.onLayout((l) => {
  cur = l;
  const st = l.stage;
  document.documentElement.style.setProperty('--tb', l.tb + 'px');
  $('stage').style.cssText = `left:${st.x}px;top:${st.y}px;width:${st.w}px;height:${st.h}px`;
  $('auto').classList.toggle('on', !!l.auto);
  $('m-window').classList.toggle('on', l.mode === 'window'); $('m-float').classList.toggle('on', l.mode === 'float');
  $('auto').style.display = l.mode === 'float' ? 'none' : '';
  applyDevice(); updateLabel();
});
$('auto').onclick = () => { cfg.auto = true; api.set({ auto: true }); relayout(); };

const relayout = () => setTimeout(() => view.reload(), 150);
function pick(id) { cfg.device = id; api.set({ device: id }); relayout(); }
$('devlist').onclick = (e) => { const b = e.target.closest('button'); if (b) pick(b.dataset.id); };
const custom = () => {
  const w = +$('w').value || 400, h = +$('h').value || 800;
  cfg.custom = cfg.landscape ? { w: h, h: w } : { w, h };
  cfg.device = 'custom';
  api.set({ custom: cfg.custom, device: 'custom' }); relayout();
};
$('w').onchange = custom; $('h').onchange = custom;
const rotate = () => { cfg.landscape = !cfg.landscape; api.set({ landscape: cfg.landscape }); relayout(); };
$('rot').onclick = rotate;

/* ---------- barra e painel ---------- */
const closePanel = () => panel.classList.remove('open');
$('devbtn').onclick = (e) => { e.stopPropagation(); panel.classList.toggle('open'); };
document.addEventListener('mousedown', (e) => { if (!panel.contains(e.target) && e.target !== $('devbtn')) closePanel(); });
addEventListener('blur', closePanel);
$('url').onkeydown = (e) => { if (e.key === 'Enter') load(); };
$('reload').onclick = load;
$('top').onclick = () => { cfg.onTop = !cfg.onTop; $('top').classList.toggle('on', cfg.onTop); api.set({ onTop: cfg.onTop }); };
$('dev').onclick = () => view.openDevTools();
async function clearCache() {
  const b = $('clear'), t = b.textContent;
  b.disabled = true; b.textContent = 'Limpando…';
  try { await api.clearCache(); } catch {}
  b.textContent = '✓ Limpo'; b.disabled = false;
  load();
  setTimeout(() => { b.textContent = t; }, 1500);
}
$('clear').onclick = clearCache;
$('x').onclick = () => api.close();
$('min').onclick = () => api.minimize();
$('m-window').onclick = () => api.set({ mode: 'window' });
$('m-float').onclick = () => api.set({ mode: 'float' });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePanel();
  else if (e.key === 'F5') load();
  else if (e.key === 'F12') view.openDevTools();
  else if (e.ctrlKey && e.shiftKey && e.key === 'Delete') clearCache();
  else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'r') rotate();
  else if (e.ctrlKey && /^[1-9]$/.test(e.key) && devices[e.key - 1]) pick(devices[e.key - 1].id);
  else if (e.ctrlKey && e.key === 'Tab') {
    const i = devices.findIndex((x) => x.id === cfg.device);
    pick(devices[(i + 1) % devices.length].id);
  }
});

/* ---------- teclado virtual ---------- */
let kbMode = 'alpha', kbType = 'text', shift = false, hideT = null;
const isIOS = () => /iPhone|iPad/.test((cur && cur.d.ua) || '');

view.addEventListener('console-message', (e) => {
  if (!e.message.startsWith('__PP__')) return;
  const m = e.message.slice(6);
  if (m === 'hide') { hideT = setTimeout(hideKB, 200); return; }
  try { showKB(kindOf(JSON.parse(m))); } catch {}
});
function kindOf({ t, im }) {
  if (im === 'numeric' || im === 'decimal' || t === 'number') return 'number';
  if (im === 'tel' || t === 'tel') return 'tel';
  if (im === 'email' || t === 'email') return 'email';
  if (im === 'url' || t === 'url') return 'url';
  return 'text';
}
function showKB(type) {
  clearTimeout(hideT);
  if (!kb.classList.contains('show') || kbType !== type) { kbType = type; kbMode = 'alpha'; shift = false; }
  renderKB();
}
function hideKB() { kb.classList.remove('show'); kbH = 0; layoutScreen(); }

const put = (ch) => {
  view.insertText(shift ? ch.toUpperCase() : ch);
  if (shift) { shift = false; renderKB(); }
};
const press = (k) => { view.sendInputEvent({ type: 'keyDown', keyCode: k }); view.sendInputEvent({ type: 'keyUp', keyCode: k }); };
const key = (label, { w = 1, cls = '', act }) => {
  const d = document.createElement('div');
  d.className = 'k ' + cls; d.style.flex = w; d.textContent = label;
  d.onmousedown = (e) => { e.preventDefault(); act(); };
  return d;
};
function renderKB() {
  if (!cur) return;
  const ios = isIOS(), t = kbType, rows = [];
  const ch = (c) => key(c, { act: () => put(c) });
  const chars = (s) => [...s].map(ch);
  const del = () => key('⌫', { w: 1.4, cls: 'fn', act: () => press('Backspace') });
  const enter = () => key(ios ? 'ir' : '⏎', { w: 1.6, cls: 'fn go', act: () => { press('Enter'); } });
  const done = () => key('OK', { w: 1, cls: 'fn go', act: () => { view.executeJavaScript('document.activeElement&&document.activeElement.blur()').catch(() => {}); hideKB(); } });
  if (t === 'number' || t === 'tel') {
    ['123', '456', '789'].forEach((r) => rows.push(chars(r)));
    rows.push([ch(t === 'tel' ? '+' : '.'), ch('0'), del()]);
    rows.push([done()]);
  } else {
    if (kbMode === 'alpha') {
      if (!ios) rows.push(chars('1234567890'));
      rows.push(chars('qwertyuiop'), chars('asdfghjkl'));
      rows.push([key(shift ? '⇪' : '⇧', { w: 1.4, cls: 'fn', act: () => { shift = !shift; renderKB(); } }), ...chars('zxcvbnm'), del()]);
    } else {
      rows.push(chars('1234567890'), chars(ios ? '-/:;()$&@"' : '@#$%&-+()/'), [...chars(".,?!'"), del()]);
    }
    const sw = key(kbMode === 'alpha' ? (ios ? '123' : '?123') : 'ABC', { w: 1.4, cls: 'fn', act: () => { kbMode = kbMode === 'alpha' ? 'num' : 'alpha'; renderKB(); } });
    const space = (w) => key(ios ? 'espaço' : '', { w, act: () => put(' ') });
    if (t === 'email') rows.push([sw, ch('@'), space(3), ch('.'), enter()]);
    else if (t === 'url') rows.push([sw, ch('/'), ch('.'), key('.com', { w: 1.4, act: () => put('.com') }), enter()]);
    else rows.push(ios ? [sw, space(4), enter()] : [sw, ch(','), space(4), ch('.'), enter()]);
  }
  kb.replaceChildren(...rows.map((cells) => { const r = document.createElement('div'); r.className = 'r'; r.append(...cells); return r; }));
  kb.className = 'show ' + (ios ? 'ios' : 'and') + (t === 'number' || t === 'tel' ? ' num' : '');
  kb.style.zoom = cur.scale; kb.style.width = cur.d.w + 'px';
  kbH = kb.getBoundingClientRect().height;
  layoutScreen();
  view.executeJavaScript('document.activeElement&&document.activeElement.scrollIntoView&&document.activeElement.scrollIntoView({block:"center"})').catch(() => {});
}
