// Motion Prompt #241-264 · MIT License (c) 2026 Shohei Ohtaki · https://showheyohtaki.github.io/motion-prompt/#241
//
// 以下为素材包 "lp3"（网页效果第三辑）各元素共用的常量和辅助函数。
// 元素 #241-264 · 539x208 px · 循环时长 9.4 秒
// 元素代码（简体中文）：../zh-Hans/e/<id>.txt（相对于本辅助代码文件）
// 其他语言：../en/e/<id>.txt（英文）、../ja/e/<id>.txt（日文）
//
// 在浏览器中单独运行一个元素：
//   1. 将本文件内容粘贴到 <script> 中。
//   2. 在其后粘贴元素代码。元素代码会设置 CELLS[n - 1]，其中 n 是元素在素材包内的编号。
//   3. 接着添加以下代码。
//        const c = document.createElement('canvas'); c.width = 539; c.height = 208; document.body.append(c);
//        const k = c.getContext('2d'), cell = CELLS.find(Boolean), t0 = performance.now();
//        (function loop() {
//          const u = ((performance.now() - t0) / 1000) % 9.4;   // 单位为秒，0 <= u < 9.4
//          k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, 539, 208);
//          k.save(); cell(k, 539, 208, u); k.restore();
//          requestAnimationFrame(loop);
//        })();
// 各元素的画面只取决于 u，因此可用同一个函数渲染视频帧。将 u 设为 frame / fps。

// @kit
// 网页效果第三辑，共 24 张卡片。每张 539×208 像素，单次动作为 4.7 秒，整包循环为 9.4 秒。每帧只由时间 u 决定。
// 在卡片内绘制浏览器窗口，用简化页面展示效果，同时绘制滚动条或光标等触发线索。
// 沿用 camera 和 camera2 的配色：浅灰桌面、白色窗口、蓝色 #2F6BEB 及四级浅蓝，文字使用黑色与灰色。
const DEFAULT_CANVAS_LANG = 'zh-Hans';
const CW = 539, CH = 208;
const CYC = 4.7;                                   // 单次动作持续 4.7 秒。
const LOOP = CYC * 2;                              // 整包循环为 9.4 秒，每张卡片重复两次 4.7 秒的动作。
const TAU = Math.PI * 2, W1 = TAU / CYC;           // 4.7 秒转一圈的角速度；所有周期波动均使用其整数倍。
const C = {
  desk: '#F1F0EE', win: '#FFFFFF', bar: '#F4F3F0', rule: '#E3E1DC',
  ink: '#1E1E21', mark: '#3A3A3E', sub: '#8E8E93', faint: '#E2E1DE', soft: '#F4F3F0', g3: '#CFCECB', g4: '#A9A8A5',
  blue: '#2F6BEB', blueM: '#9DB8F6', blueL: '#C9D8FB', blueXL: '#E4ECFE', blueBg: '#F1F5FF'
};
const PAL = [C.blue, C.blueM, C.blueL, C.blue, C.blueM];
const JP = '"PingFang SC", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", system-ui, sans-serif';
const EN = '"Avenir Next", "Helvetica Neue", system-ui, sans-serif';
const MONO = '"SF Mono", "Menlo", "Consolas", monospace';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, x) => a + (b - a) * x;
const P = (t, a, b) => clamp((t - a) / (b - a));
const eIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;   // 三次缓入缓出。
const eOut = x => 1 - Math.pow(1 - x, 3);                                      // 三次缓出。
const eIn = x => x * x * x;                                                    // 三次缓入。
const eBack = x => { const s = 1.70158; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };   // backOut
const mod = (a, n) => ((a % n) + n) % n;
// 将 u 折回 0 到 4.7 秒，避免浮点误差使循环末尾的 4.6999… 与开头的 0 落在不同帧。
const snapU = u => mod(Math.round(u * 1e6) / 1e6, CYC);
function rr(k, x, y, w, h, r) { k.beginPath(); k.roundRect(x, y, w, h, r); }
function txt(k, s, x, y, font, col, align = 'left', base = 'alphabetic', ls = '0px') {
  k.font = font; k.fillStyle = col; k.textAlign = align; k.textBaseline = base; k.letterSpacing = ls; k.fillText(s, x, y); k.letterSpacing = '0px';
}
function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(a, b, t) { const A = hex(a), B = hex(b); return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`; }
function rgba(c, a) { const A = hex(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; }
// 输入关键帧 [[秒数, 值], …]，用三次缓入缓出连接。u 按周期折返。
function steps(keys, u, ease = eIO) {
  u = mod(u, CYC);
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (u < keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return lerp(a, b, ease((u - t0) / (t1 - t0))); }
  return keys[keys.length - 1][1];
}
// 输入光标路径 [[秒数, x, y], …]，用三次缓入缓出连接。
function path(keys, u) {
  u = mod(u, CYC);
  if (u <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) if (u < keys[i][0]) { const a = keys[i - 1], b = keys[i], f = eIO((u - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
  const l = keys[keys.length - 1]; return [l[1], l[2]];
}
// 浏览器窗口。页面使用 511×170 坐标系，g 为 0、1、2 时切换桌面配色。
const WIN = { x: 14, y: 8, w: 511, h: 192, r: 10, bar: 22 };
const VW = WIN.w, VH = WIN.h - WIN.bar;
function frame(k, g = 0, url = 'example.com') {
  k.fillStyle = C.desk; k.fillRect(0, 0, CW, CH);
  k.save(); k.shadowColor = 'rgba(30,30,33,.14)'; k.shadowBlur = 16; k.shadowOffsetY = 4;
  k.fillStyle = C.win; rr(k, WIN.x, WIN.y, WIN.w, WIN.h, WIN.r); k.fill(); k.restore();
  k.save(); rr(k, WIN.x, WIN.y, WIN.w, WIN.h, WIN.r); k.clip();
  k.fillStyle = C.bar; k.fillRect(WIN.x, WIN.y, WIN.w, WIN.bar); k.fillStyle = C.rule; k.fillRect(WIN.x, WIN.y + WIN.bar - 1, WIN.w, 1); k.restore();
  [0, 1, 2].forEach(i => { k.fillStyle = C.g3; k.beginPath(); k.arc(WIN.x + 14 + i * 11, WIN.y + 11, 3.4, 0, 7); k.fill(); });
  k.fillStyle = C.faint; rr(k, WIN.x + WIN.w / 2 - 100, WIN.y + 4.5, 200, 13, 6.5); k.fill();
  txt(k, url, WIN.x + WIN.w / 2, WIN.y + 11.5, `500 9px ${EN}`, C.sub, 'center', 'middle');
}
function view(k, fn, bg = '#fff') {
  k.save(); rr(k, WIN.x, WIN.y + WIN.bar, VW, VH, [0, 0, WIN.r, WIN.r]); k.clip(); k.translate(WIN.x, WIN.y + WIN.bar);
  k.fillStyle = bg; k.fillRect(0, 0, VW, VH); fn(); k.restore();
}
// 只绘制滚动滑块。pos 为归一化位置，ratio 为内容的可见比例。
function sbar(k, pos, ratio = 0.42, col = 'rgba(30,30,33,.35)') { const th = (VH - 8) * ratio; k.fillStyle = col; rr(k, VW - 8, 4 + (VH - 8 - th) * clamp(pos), 4.5, th, 2.25); k.fill(); }
// 用 n 条横线模拟文字，末行稍短。
function bars(k, x, y, w, n, col = C.faint, hh = 5, gap = 10, last = 0.62) {
  k.fillStyle = col; for (let i = 0; i < n; i++) { rr(k, x, y + i * gap, i === n - 1 && n > 1 ? w * last : w, hh, hh / 2); k.fill(); }
}
// 箭头光标；press 增大时稍微缩小。
function cursor(k, x, y, press = 0, col = C.ink) {
  const s = 1.15 * (1 - 0.12 * press);
  k.save(); k.translate(x, y); k.scale(s, s); k.beginPath();
  [[0, 0], [0, 16.5], [4.2, 12.6], [7, 19], [9.8, 17.8], [7.1, 11.6], [12.6, 11.6]].forEach(([a, b], i) => i ? k.lineTo(a, b) : k.moveTo(a, b));
  k.closePath(); k.lineJoin = 'round'; k.lineWidth = 1.6; k.strokeStyle = '#fff'; k.fillStyle = col; k.fill(); k.stroke(); k.restore();
}
// 拖动标记：用带按压圆环的圆点表示抓取状态。
function grabber(k, x, y, on) {
  k.save(); k.fillStyle = rgba(C.ink, 0.85); k.strokeStyle = '#fff'; k.lineWidth = 2;
  k.beginPath(); k.arc(x, y, on ? 7 : 8.5, 0, 7); k.fill(); k.stroke();
  if (on) { k.strokeStyle = rgba(C.ink, 0.3); k.lineWidth = 2; k.beginPath(); k.arc(x, y, 13, 0, 7); k.stroke(); }
  k.restore();
}
// 每个 id 缓存一张离屏画布。按调用方缩放比例设置分辨率，使用 w×h 坐标绘制。
const LAY = {};
function layer(k, id, w, h, res) {
  const m = k.getTransform(), s = res || Math.min(4, Math.max(1, Math.hypot(m.a, m.b)));
  let c = LAY[id]; if (!c) c = LAY[id] = document.createElement('canvas');
  const W = Math.max(1, Math.ceil(w * s)), H = Math.max(1, Math.ceil(h * s));
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const g = c.getContext('2d'); g.clearRect(0, 0, W, H); g.save(); g.scale(W / w, H / h);
  return [c, g, W / w];
}
// 用 f(i, j) 的颜色填充低分辨率网格，再平滑放大到 (x, y, w, h)，模拟着色器。
function field(k, id, x, y, w, h, nx, ny, f) {
  const [c, g] = layer(k, id, nx, ny, 1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { g.fillStyle = f(i, j); g.fillRect(i, j, 1, 1); }
  g.restore(); k.save(); k.imageSmoothingEnabled = true; k.imageSmoothingQuality = 'high'; k.drawImage(c, x, y, w, h); k.restore();
}
// 固定种子的伪随机数，每次绘制得到相同序列。
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
// 用色块、圆、三角形和条纹模拟封面、照片与卡片图片，v 控制配色和形状。
const ARTS = [
  [C.blue, C.blueL, '#FFFFFF'], [C.blueL, C.blue, '#FFFFFF'], [C.blueXL, C.blueM, C.blue],
  [C.blueM, '#FFFFFF', C.blue], [C.blueXL, C.blue, C.blueM], [C.blue, C.blueM, C.blueXL]
];
function art(k, x, y, w, h, v = 0, r = 6) {
  const [a, b, c] = ARTS[mod(v, ARTS.length)], m = Math.min(w, h);
  k.save(); rr(k, x, y, w, h, r); k.clip();
  k.fillStyle = a; k.fillRect(x, y, w, h);
  const t = mod(v, 3);
  if (t === 0) { k.fillStyle = b; k.beginPath(); k.arc(x + w * 0.62, y + h * 0.42, m * 0.3, 0, 7); k.fill(); k.fillStyle = c; k.fillRect(x, y + h * 0.7, w, h * 0.3); }
  else if (t === 1) { k.fillStyle = b; k.beginPath(); k.moveTo(x, y + h); k.lineTo(x + w * 0.45, y + h * 0.25); k.lineTo(x + w * 0.9, y + h); k.fill(); k.fillStyle = c; k.beginPath(); k.arc(x + w * 0.78, y + h * 0.28, m * 0.14, 0, 7); k.fill(); }
  else { k.fillStyle = b; for (let i = 0; i < 3; i++) k.fillRect(x, y + h * (0.18 + i * 0.26), w, h * 0.1); k.fillStyle = c; k.beginPath(); k.arc(x + w * 0.3, y + h * 0.5, m * 0.22, 0, 7); k.fill(); }
  k.restore();
}
const CELLS = [];
