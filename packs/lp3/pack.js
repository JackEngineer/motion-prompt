/* Motion Prompt · pack "lp3" · MIT License (c) 2026 Shohei Ohtaki · https://github.com/showheyohtaki/motion-prompt */
MotionPrompt.pack('lp3', function () {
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

  // @element 01
  // 01 滚动叙事：左侧文字向上滚动，右侧固定的天空从清晨切换到正午和夜晚。
  CELLS[0] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 0);
    const s = steps([[0.25, 0], [1.05, 1], [1.85, 1], [2.65, 2], [3.6, 2], [4.4, 0]], u);   // 正在阅读的段落，范围为 0～2。
    const STEP = en
      ? [['07:00', 'Morning', 'Sunrise'], ['12:00', 'Noon', 'Clear skies'], ['21:00', 'Night', 'First stars']]
      : [['07:00', '晨', '日出时分'], ['12:00', '午', '晴空万里'], ['21:00', '夜', '繁星初现']];
    view(k, () => {
      // 左侧文字列，每段滚动 120 像素。
      k.save(); k.translate(0, -s * 120);
      STEP.forEach(([tm, a, b], i) => {
        const on = clamp(1 - Math.abs(s - i) * 1.4), y = 46 + i * 120;
        txt(k, `0${i + 1}`, 28, y, `700 11px ${MONO}`, mix(C.g3, C.blue, on));
        txt(k, `${a}  ${b}`, 28, y + 26, `800 19px ${JP}`, mix(C.g3, C.ink, on));
        bars(k, 28, y + 40, 178, 3, mix(C.soft, C.faint, on));
      });
      k.restore();
      // 右侧固定插图，不随文字滚动。
      const X = 236, Y = 12, PW = 252, PH = 146;
      k.save(); rr(k, X, Y, PW, PH, 10); k.clip();
      const top = s < 1 ? mix(C.blueXL, C.blueM, s) : mix(C.blueM, C.blue, s - 1);
      const bot = s < 1 ? mix('#FFFFFF', C.blueXL, s) : mix(C.blueXL, C.blueM, s - 1);
      const g = k.createLinearGradient(0, Y, 0, Y + PH); g.addColorStop(0, top); g.addColorStop(1, bot); k.fillStyle = g; k.fillRect(X, Y, PW, PH);
      // 夜晚的星星。
      const st = clamp((s - 1.35) / 0.6), R = rng(241);
      for (let i = 0; i < 22; i++) { const sx = X + R() * PW, sy = Y + R() * 80, a = st * (0.5 + 0.5 * R()); k.fillStyle = `rgba(255,255,255,${a})`; k.beginPath(); k.arc(sx, sy, 1 + R() * 1.2, 0, 7); k.fill(); }
      // 太阳从清晨的左下方升到正午上方，再向右落下；随后出现月亮。
      const th = Math.PI * (0.92 - 0.42 * Math.min(s, 1) - 0.5 * clamp(s - 1));
      const sunA = 1 - clamp((s - 1.25) / 0.45);
      k.fillStyle = rgba('#FFFFFF', sunA); k.beginPath(); k.arc(X + PW / 2 + Math.cos(th) * 104, Y + 118 - Math.sin(th) * 92, 17, 0, 7); k.fill();
      k.fillStyle = rgba('#FFFFFF', sunA * 0.45); k.beginPath(); k.arc(X + PW / 2 + Math.cos(th) * 104, Y + 118 - Math.sin(th) * 92, 25, 0, 7); k.fill();
      const mo = clamp((s - 1.45) / 0.5);
      if (mo > 0) { const mx = X + 192, my = Y + 40 + (1 - mo) * 30; k.fillStyle = rgba('#FFFFFF', mo * 0.25); k.beginPath(); k.arc(mx, my, 22, 0, 7); k.fill(); k.fillStyle = rgba('#FFFFFF', mo); k.beginPath(); k.arc(mx, my, 13, 0, 7); k.fill(); k.fillStyle = rgba(C.blueL, mo); k.beginPath(); k.arc(mx - 4, my - 3, 3, 0, 7); k.arc(mx + 4, my + 4, 2, 0, 7); k.fill(); }
      // 山丘颜色也随时间变化。
      const h1 = s < 1 ? mix(C.blueL, C.blueM, s) : mix(C.blueM, C.blueL, s - 1), h2 = s < 1 ? mix(C.blueM, C.blue, s) : mix(C.blue, C.blueM, s - 1);
      k.fillStyle = h1; k.beginPath(); k.moveTo(X, Y + PH); k.quadraticCurveTo(X + 70, Y + 96, X + 150, Y + 116); k.quadraticCurveTo(X + 210, Y + 128, X + PW, Y + 104); k.lineTo(X + PW, Y + PH); k.fill();
      k.fillStyle = h2; k.beginPath(); k.moveTo(X, Y + 128); k.quadraticCurveTo(X + 110, Y + 112, X + PW, Y + 136); k.lineTo(X + PW, Y + PH); k.lineTo(X, Y + PH); k.fill();
      // 显示最接近当前段落的时刻。
      const near = Math.round(s), la = clamp(1 - Math.abs(s - near) * 3);
      k.fillStyle = `rgba(255,255,255,${0.88 * la})`; rr(k, X + 12, Y + 12, 58, 22, 11); k.fill();
      txt(k, STEP[near][0], X + 41, Y + 23.5, `700 11px ${MONO}`, rgba(C.ink, la), 'center', 'middle');
      k.restore();
      sbar(k, s / 2, 0.42);
    });
  };

  // @element 02
  // 02 序列帧动画：按滚动量逐帧切换商品图，让易拉罐呈现旋转效果。
  CELLS[1] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 0);
    const s = steps([[0.3, 0], [2.3, 1], [2.9, 1], [4.4, 0]], u);       // 归一化滚动量，范围为 0～1。
    const N = 36, f = Math.min(N - 1, Math.floor(s * N + 1e-6));           // 当前帧编号，36 帧完成一圈。
    const ang = f / N * TAU;
    view(k, () => {
      k.fillStyle = C.soft; k.fillRect(0, 0, VW, VH);
      txt(k, en ? 'NEW FLAVOR' : '全新口味', 32, 50, `800 11px ${EN}`, C.blue, 'left', 'alphabetic', '2px');
      txt(k, en ? 'Lemon soda' : '柠檬汽水', 32, 80, `800 22px ${JP}`, C.ink);
      bars(k, 32, 96, 150, 3);
      // 进度与帧编号。
      k.fillStyle = C.faint; rr(k, 32, 136, 150, 5, 2.5); k.fill();
      k.fillStyle = C.blue; rr(k, 32, 136, 150 * (f + 1) / N, 5, 2.5); k.fill();
      const counter = `${String(f + 1).padStart(3, '0')} / ${N}`;
      txt(k, en ? `frame ${counter}` : `第 ${counter} 帧`, 32, 158, `600 10px ${MONO}`, C.sub);
      // 商品展示台。
      const X = 330, Y = 86;
      const st = k.createRadialGradient(X, Y + 10, 10, X, Y + 10, 130); st.addColorStop(0, C.blueBg); st.addColorStop(1, rgba(C.blueBg, 0)); k.fillStyle = st; k.fillRect(200, 0, 311, VH);
      k.fillStyle = 'rgba(30,30,33,.14)'; k.beginPath(); k.ellipse(X, Y + 66, 52, 8, 0, 0, 7); k.fill();
      // 圆柱形易拉罐，标签图案随旋转角度横向移动。
      const R = 36, H0 = Y - 56, H1 = Y + 62;
      k.save(); k.beginPath(); k.moveTo(X - R, H0); k.lineTo(X - R, H1); k.ellipse(X, H1, R, 7, 0, Math.PI, 0, true); k.lineTo(X + R, H0); k.closePath(); k.clip();
      k.fillStyle = C.blueL; k.fillRect(X - R, H0 - 8, R * 2, H1 - H0 + 16);
      // 蓝色条带、圆点与标志：经度 phi 对应 x = R sin(phi + ang)，仅绘制 cos > 0 的正面。
      for (let i = 0; i < 12; i++) {
        const phi = i / 12 * TAU + ang, cz = Math.cos(phi);
        if (cz <= 0) continue;
        const x = X + R * Math.sin(phi);
        k.fillStyle = i % 2 ? C.blue : '#FFFFFF'; k.beginPath(); k.ellipse(x, H0 + 22, 5 * cz, 5, 0, 0, 7); k.fill();
        k.fillStyle = C.blueM; k.beginPath(); k.ellipse(x, H1 - 20, 3.5 * cz, 3.5, 0, 0, 7); k.fill();
      }
      k.fillStyle = C.blue; k.fillRect(X - R, Y - 18, R * 2, 36);
      const lc = Math.cos(ang);
      if (lc > 0.05) { const lx = X + R * Math.sin(ang); k.save(); k.translate(lx, Y); k.scale(lc, 1); txt(k, en ? 'LEMON' : '柠檬', 0, 1, `900 15px ${EN}`, '#fff', 'center', 'middle', '1px'); k.restore(); }
      const bc = Math.cos(ang + Math.PI);
      if (bc > 0.05) { const bx = X + R * Math.sin(ang + Math.PI); k.save(); k.translate(bx, Y); k.scale(bc, 1); txt(k, en ? 'SODA' : '汽水', 0, 1, `900 15px ${EN}`, C.blueL, 'center', 'middle', '1px'); k.restore(); }
      // 立体阴影。
      const sh = k.createLinearGradient(X - R, 0, X + R, 0); sh.addColorStop(0, 'rgba(30,30,33,.28)'); sh.addColorStop(0.35, 'rgba(255,255,255,.28)'); sh.addColorStop(0.55, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(30,30,33,.3)');
      k.fillStyle = sh; k.fillRect(X - R, H0 - 8, R * 2, H1 - H0 + 16); k.restore();
      // 罐盖。
      k.fillStyle = C.faint; k.beginPath(); k.ellipse(X, H0, R, 7, 0, 0, 7); k.fill(); k.strokeStyle = C.g3; k.lineWidth = 1.5; k.beginPath(); k.ellipse(X, H0, R - 4, 5, 0, 0, 7); k.stroke();
      sbar(k, s, 0.3);
    });
  };

  // @element 03
  // 03 速度倾斜：滚动越快，图片倾斜越大；停止后恢复直立。
  CELLS[2] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    u = snapU(u);
    frame(k, 0);
    const Y = t => steps([[0.25, 0], [1.25, 240], [1.95, 240], [2.55, 480], [3.25, 480], [4.45, 720]], t);   // 滚动量，每个周期前进 720 像素，即六段。
    const y = Y(u), dt = 1 / 60;
    const Ys = t => Y(t) + 720 * Math.floor(t / CYC);                    // 跨周期连续的滚动量。
    const v = (Ys(u + dt) - Ys(u - dt)) / (2 * dt);                       // 滚动速度，单位为像素每秒。
    const sk = clamp(v / 130, 0, 9) * Math.PI / 180;                      // 每增加 130 像素每秒倾斜 1°，最大为 9°。
    view(k, () => {
      k.fillStyle = '#fff'; k.fillRect(0, 0, VW, VH);
      const COLS = [40, 190, 340], TW = 130, TH = 96, PITCH = 120;
      for (let c = 0; c < 3; c++) {
        const off = mod(y + c * 40, PITCH * 6);
        for (let r = -1; r < 3; r++) {
          const row = r + Math.floor(off / PITCH), ty = r * PITCH - mod(off, PITCH) + 14;
          const v2 = mod(row * 3 + c, 6);
          k.save(); k.translate(COLS[c] + TW / 2, ty + TH / 2); k.transform(1, Math.tan(sk), 0, 1, 0, 0);
          art(k, -TW / 2, -TH / 2, TW, TH, v2, 8);
          k.restore();
        }
      }
      // 右下角速度刻度。
      k.fillStyle = 'rgba(30,30,33,.82)'; rr(k, 380, 136, 112, 24, 12); k.fill();
      txt(k, lang === 'en' ? 'skew' : '倾角', 394, 148.5, `600 10px ${MONO}`, 'rgba(255,255,255,.7)', 'left', 'middle');
      txt(k, `${(sk * 180 / Math.PI).toFixed(1)}°`, 478, 148.5, `700 11px ${MONO}`, C.blueL, 'right', 'middle');
      sbar(k, mod(y, 720) / 720, 0.25);
    });
  };

  // @element 04
  // 04 分栏反向滚动：左右两列反向移动，使下一组内容同时对齐。
  CELLS[3] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 0);
    const s = steps([[0.35, 0], [1.15, 1], [1.95, 1], [2.75, 2], [3.6, 2], [4.45, 0]], u);   // 当前组，范围为 0～2。
    const HW = VW / 2;
    const SEC = [[C.blue, '01', en ? 'COLOR' : '色彩', 0], [C.blueL, '02', en ? 'SHAPE' : '形状', 1], [C.blueM, '03', en ? 'MOTION' : '动感', 3]];
    view(k, () => {
      // 左列按 0、1、2 自上而下排列，向上移动。
      k.save(); k.beginPath(); k.rect(0, 0, HW, VH); k.clip();
      SEC.forEach(([col, no, word], i) => {
        const y = (i - s) * VH;
        if (y > VH || y < -VH) return;
        k.fillStyle = col; k.fillRect(0, y, HW, VH);
        const dark = col === C.blueL || col === C.blueM;
        txt(k, no, 28, y + 44, `700 12px ${MONO}`, dark ? C.ink : 'rgba(255,255,255,.75)');
        txt(k, word, 26, y + 96, `900 40px ${EN}`, dark ? C.ink : '#fff', 'left', 'alphabetic', '1px');
        bars(k, 28, y + 116, 150, 2, dark ? 'rgba(30,30,33,.25)' : 'rgba(255,255,255,.45)');
      });
      k.restore();
      // 右列按 2、1、0 自上而下排列，向下移动。
      k.save(); k.beginPath(); k.rect(HW, 0, HW, VH); k.clip();
      SEC.forEach(([col, no, word, v], i) => {
        const y = (s - i) * VH;
        if (y > VH || y < -VH) return;
        art(k, HW, y, HW, VH, v, 0);
      });
      k.restore();
      // 中央分隔线与组别标记。
      k.fillStyle = '#fff'; k.fillRect(HW - 1, 0, 2, VH);
      for (let i = 0; i < 3; i++) { const on = clamp(1 - Math.abs(s - i) * 1.5); k.fillStyle = `rgba(255,255,255,${0.45 + 0.55 * on})`; k.beginPath(); k.arc(HW, 58 + i * 27, 3.5 + 2 * on, 0, 7); k.fill(); k.strokeStyle = 'rgba(30,30,33,.25)'; k.lineWidth = 1; k.stroke(); }
      // 移动时显示方向相反的箭头。
      const ds = steps([[0.35, 0], [1.15, 1], [1.95, 1], [2.75, 2], [3.6, 2], [4.45, 0]], u + 0.02) - s;
      if (Math.abs(ds) > 1e-4) {
        const d = ds > 0 ? 1 : -1;
        k.fillStyle = '#fff';
        const tri = (x, y, up) => { k.beginPath(); k.moveTo(x, y + (up ? -7 : 7)); k.lineTo(x - 8, y + (up ? 5 : -5)); k.lineTo(x + 8, y + (up ? 5 : -5)); k.fill(); };
        tri(HW - 22, 146, d > 0); tri(HW + 22, 146, d < 0);
      }
    });
  };

  // @element 05
  // 05 收缩页眉：满宽页眉随滚动收缩成悬浮的胶囊形导航，返回顶部时展开。
  CELLS[4] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 0);
    const y = steps([[0.4, 0], [1.9, 150], [2.9, 150], [4.3, 0]], u);     // 滚动量。
    const q = eIO(clamp(y / 70));                                         // 收缩进度，滚动 70 像素时完全收缩。
    view(k, () => {
      // 页面内容。
      k.save(); k.translate(0, -y);
      art(k, 0, 0, VW, 150, 0, 0);
      txt(k, en ? 'SUMMER' : '夏日', 30, 98, `900 38px ${EN}`, '#fff', 'left', 'alphabetic', '2px');
      txt(k, en ? 'COLLECTION' : '系列', 32, 120, `800 14px ${EN}`, 'rgba(255,255,255,.85)', 'left', 'alphabetic', '3px');
      for (let i = 0; i < 4; i++) { art(k, 24 + i * 120, 170, 106, 84, i + 2, 8); bars(k, 24 + i * 120, 262, 90, 2); }
      art(k, 24, 300, 466, 70, 4, 8);
      k.restore();
      // 页眉宽度 511→310、高度 46→34、上方留白 0→10、圆角 0→17，背景从白变黑。
      const hw = lerp(VW, 310, q), hh = lerp(46, 34, q), hx = (VW - hw) / 2, hy = lerp(0, 10, q), r = lerp(0, 17, q);
      k.save(); k.shadowColor = `rgba(30,30,33,${0.08 + 0.22 * q})`; k.shadowBlur = 6 + 10 * q; k.shadowOffsetY = 2 + 3 * q;
      k.fillStyle = mix('#FFFFFF', C.ink, q * 0.92); rr(k, hx, hy, hw, hh, r); k.fill(); k.restore();
      const ink = mix(C.ink, '#FFFFFF', q), cy = hy + hh / 2;
      k.fillStyle = C.blue; k.beginPath(); k.arc(hx + lerp(22, 20, q), cy, lerp(7, 6, q), 0, 7); k.fill();
      txt(k, en ? 'PALETTE' : '调色盘', hx + lerp(34, 31, q), cy + 0.5, `800 ${lerp(13, 11, q)}px ${EN}`, ink, 'left', 'middle', '1px');
      const nav = en ? ['Shop', 'Story', 'Blog'] : ['商店', '故事', '日志'];
      nav.forEach((s, i) => txt(k, s, hx + hw - lerp(232, 168, q) + i * lerp(56, 40, q), cy + 0.5, `600 ${lerp(12, 10.5, q)}px ${EN}`, ink, 'left', 'middle'));
      const bw = lerp(82, 30, q), bh = lerp(28, 24, q);
      k.fillStyle = C.blue; rr(k, hx + hw - bw - lerp(14, 6, q), cy - bh / 2, bw, bh, bh / 2); k.fill();
      k.globalAlpha = 1 - q; txt(k, en ? 'Cart' : '购物车', hx + hw - bw / 2 - lerp(14, 6, q), cy + 0.5, `700 11px ${JP}`, '#fff', 'center', 'middle'); k.globalAlpha = 1;
      if (q > 0) { k.globalAlpha = q; k.strokeStyle = '#fff'; k.lineWidth = 1.8; const bx = hx + hw - bw / 2 - 6, by = cy; k.beginPath(); k.moveTo(bx - 6, by - 4); k.lineTo(bx - 4, by + 4); k.lineTo(bx + 5, by + 4); k.lineTo(bx + 6, by - 2); k.lineTo(bx - 5, by - 2); k.stroke(); k.globalAlpha = 1; }
      sbar(k, y / 150, 0.45);
    });
  };

  // @element 06
  // 06 页脚揭示：页脚固定在正文下方，滚动到底部时正文向上移开，露出页脚。
  CELLS[5] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 0);
    const y = steps([[0.35, 0], [2.0, 130], [3.0, 130], [4.35, 0]], u);   // 滚动 130 像素时完全露出页脚。
    const q = y / 130;
    view(k, () => {
      // 固定页脚，其内部内容略微上移入场。
      const FY = VH - 130;
      k.fillStyle = C.blue; k.fillRect(0, FY, VW, 130);
      const fy = FY + 26 * (1 - q);
      txt(k, en ? 'Let\'s make' : '我们一起', 28, fy + 48, `900 28px ${EN}`, '#fff');
      txt(k, en ? 'something.' : '做点新东西。', 28, fy + 80, `900 28px ${EN}`, C.blueL);
      const links = en ? [['Work', 'About'], ['Blog', 'Contact']] : [['作品', '关于我们'], ['日志', '联系']];
      links.forEach((col, i) => col.forEach((s, j) => txt(k, s, 290 + i * 80, fy + 44 + j * 22, `600 12px ${EN}`, 'rgba(255,255,255,.85)')));
      k.fillStyle = '#FFFFFF'; k.beginPath(); k.arc(462, fy + 66, 16, 0, 7); k.fill();
      k.strokeStyle = C.blue; k.lineWidth = 2.2; k.beginPath(); k.moveTo(456, fy + 66); k.lineTo(468, fy + 66); k.moveTo(463, fy + 61); k.lineTo(468, fy + 66); k.lineTo(463, fy + 71); k.stroke();
      // 正文覆盖在页脚上方，随滚动向上移动。
      k.save(); k.translate(0, -y);
      k.shadowColor = `rgba(30,30,33,${0.35 * Math.min(1, q * 4)})`; k.shadowBlur = 18; k.shadowOffsetY = 6;
      k.fillStyle = '#fff'; rr(k, 0, -10, VW, VH + 10, [0, 0, 14 * Math.min(1, q * 3), 14 * Math.min(1, q * 3)]); k.fill();
      k.shadowColor = 'transparent';
      txt(k, en ? 'WORKS' : '精选作品', 28, 40, `800 11px ${EN}`, C.blue, 'left', 'alphabetic', '2px');
      for (let i = 0; i < 3; i++) { art(k, 28 + i * 156, 54, 142, 78, i + 1, 8); bars(k, 28 + i * 156, 142, 110, 2); }
      k.restore();
      sbar(k, q, 0.55);
    });
  };

  // @element 07
  // 07 封面流：中央封面正对观众，两侧封面倾斜叠放；切换时下一张转到正面，地面显示倒影。
  CELLS[6] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 0);
    const p = steps([[0.25, 0], [0.75, 1], [1.05, 1], [1.55, 2], [1.85, 2], [2.35, 3], [3.0, 3], [4.3, 0]], u);   // 正面封面编号，范围为 0～3。
    const NAMES = en ? ['Sunset Club', 'Lemon Tree', 'Mint Night', 'Pink Noise', 'Blue Hour', 'Deep Sea'] : ['日落俱乐部', '柠檬树', '薄荷之夜', '粉红噪声', '蓝色时刻', '深海'];
    view(k, () => {
      const bg = k.createLinearGradient(0, 0, 0, VH); bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(1, C.desk); k.fillStyle = bg; k.fillRect(0, 0, VW, VH);
      const CX = 255, CY = 70, S = 88;
      const items = [];
      for (let i = Math.floor(p) - 5; i <= Math.ceil(p) + 5; i++) items.push(i);
      items.sort((a, b) => Math.abs(b - p) - Math.abs(a - p));            // 从远到近绘制。
      for (const i of items) {
        const rel = i - p, ar = Math.abs(rel), sg = Math.sign(rel);
        const x = CX + (ar < 1 ? rel * 74 : sg * (74 + (ar - 1) * 30));    // 首个侧面封面距离中心 74 像素，其后每张再增加 30 像素。
        const a = clamp(ar) * 62 * Math.PI / 180 * sg;                     // 最大旋转角度为 62°。
        if (Math.abs(x - CX) > 300) continue;
        const sx = Math.cos(a), skw = Math.sin(a) * 0.28;
        const draw = (flip) => {
          k.save(); k.translate(x, CY + (flip ? S : 0)); k.transform(sx, -skw, 0, flip ? -1 : 1, 0, 0);
          art(k, -S / 2, flip ? -S : -S / 2, S, S, mod(i, 6), 3);
          if (!flip) { txt(k, String(mod(i, 6) + 1).padStart(2, '0'), -S / 2 + 8, -S / 2 + 16, `800 10px ${MONO}`, rgba(C.ink, 0.55)); }
          k.restore();
        };
        k.globalAlpha = 0.22; draw(true); k.globalAlpha = 1;
        draw(false);
        k.fillStyle = `rgba(255,255,255,${0.45 * clamp(ar)})`;                // 侧向封面变暗。
        k.save(); k.translate(x, CY); k.transform(sx, -skw, 0, 1, 0, 0); k.fillRect(-S / 2, -S / 2, S, S); k.restore();
      }
      // 用地面渐变淡化倒影。
      const fl = k.createLinearGradient(0, CY + S / 2, 0, VH); fl.addColorStop(0, rgba(C.desk, 0.35)); fl.addColorStop(0.6, rgba(C.desk, 1)); k.fillStyle = fl; k.fillRect(0, CY + S / 2, VW, VH);
      // 显示当前正面封面的曲名。
      const near = Math.round(p), la = clamp(1 - Math.abs(p - near) * 3);
      txt(k, NAMES[mod(near, 6)], CX, 140, `800 13px ${EN}`, rgba(C.ink, la), 'center');
      txt(k, en ? 'LP3 Records' : '第三辑唱片', CX, 156, `500 10px ${EN}`, rgba(C.sub, la), 'center');
      // 切换位置指示点。
      k.fillStyle = C.faint; rr(k, 150, 162, 210, 4, 2); k.fill();
      k.fillStyle = C.blue; rr(k, 150 + 210 * p / 5, 160, 36, 8, 4); k.fill();
    });
  };

  // @element 08
  // 08 无限画布：拖动连续铺满作品的画布，可向任意方向浏览而不触及边缘。
  CELLS[7] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    u = snapU(u);
    frame(k, 0);
    // 每个周期拖动两次，先向左上，再向左；横向前进六张、纵向前进两行。瓷砖按 6×2 重复，因此无接缝。
    const TX = 96, TY = 84;
    const d1 = eIO(P(u, 0.3, 1.9)), d2 = eIO(P(u, 2.5, 4.2));
    const ox = -(TX * 3) * d1 - (TX * 3) * d2, oy = -(TY * 2) * d1 + 0 * d2 + 14 * Math.sin(Math.PI * d2);
    view(k, () => {
      k.fillStyle = C.soft; k.fillRect(0, 0, VW, VH);
      // 浅色方格背景。
      k.strokeStyle = rgba(C.blue, 0.08); k.lineWidth = 1;
      for (let x = mod(ox, 24); x < VW; x += 24) { k.beginPath(); k.moveTo(x, 0); k.lineTo(x, VH); k.stroke(); }
      for (let y = mod(oy, 24); y < VH; y += 24) { k.beginPath(); k.moveTo(0, y); k.lineTo(VW, y); k.stroke(); }
      const i0 = Math.floor(-ox / TX) - 1, j0 = Math.floor(-oy / TY) - 1;
      for (let j = j0; j < j0 + 4; j++) for (let i = i0; i < i0 + 7; i++) {
        const x = ox + i * TX + (mod(j, 2) ? 48 : 0) + 10, y = oy + j * TY + 12;
        const v = mod(i * 5 + j * 3, 6), sz = mod(i + j * 3, 3);
        const tw = [74, 64, 70][sz], th = [58, 52, 46][sz];
        k.save(); k.shadowColor = 'rgba(30,30,33,.14)'; k.shadowBlur = 8; k.shadowOffsetY = 3; art(k, x, y, tw, th, v, 6); k.restore();
      }
      // 拖动时显示按压圆环；间歇时松开并返回原位。
      const on = (u > 0.3 && u < 1.9) || (u > 2.5 && u < 4.2);
      const gx = on ? (u < 2 ? 380 - 120 * d1 : 400 - 150 * d2) : (u >= 1.9 && u < 2.5 ? lerp(260, 400, eIO(P(u, 1.9, 2.5))) : u >= 4.2 ? lerp(250, 380, eIO(P(u, 4.2, 4.7))) : 380);
      const gy = on ? (u < 2 ? 120 - 60 * d1 : 90 + 14 * Math.sin(Math.PI * d2)) : (u >= 1.9 && u < 2.5 ? lerp(60, 90, eIO(P(u, 1.9, 2.5))) : u >= 4.2 ? lerp(90, 120, eIO(P(u, 4.2, 4.7))) : 120);
      grabber(k, gx, gy, on);
      // 右上角提示。
      k.fillStyle = 'rgba(30,30,33,.82)'; rr(k, 392, 10, 106, 20, 10); k.fill();
      txt(k, lang === 'en' ? 'DRAG TO EXPLORE' : '拖动浏览', 445, 20.5, `700 8.5px ${EN}`, '#fff', 'center', 'middle', '1px');
    });
  };

  // @element 09
  // 09 程序坞菜单：光标经过底部图标时，邻近图标放大抬起，并推开周围图标。
  CELLS[8] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 1);
    const [cx, cy] = path([[0, 560, 150], [0.5, 470, 136], [2.2, 110, 136], [2.6, 110, 136], [4.2, 470, 136], [4.7, 560, 150]], u);
    view(k, () => {
      const bg = k.createLinearGradient(0, 0, VW, VH); bg.addColorStop(0, C.blueBg); bg.addColorStop(0.55, C.blueXL); bg.addColorStop(1, C.blueL); k.fillStyle = bg; k.fillRect(0, 0, VW, VH);
      k.fillStyle = 'rgba(255,255,255,.55)'; k.beginPath(); k.arc(90, 30, 60, 0, 7); k.fill();
      txt(k, '10:24', 482, 46, `200 30px ${EN}`, C.ink, 'right');
      txt(k, en ? 'Tuesday, Nov 24' : '11 月 24 日 星期二', 481, 62, `600 10px ${EN}`, C.sub, 'right');
      // 图标倍率为 1 + 0.85·exp(−(d/46)²)，d 为与光标的水平距离。光标离开后缓慢恢复为 1。
      const N = 7, BASE = 34, GAP = 8, ICONS = [C.blue, C.blueM, C.blue, C.blueM, C.blue, C.blueM, C.blue];
      const lab = en ? ['Home', 'Photos', 'Notes', 'Music', 'Maps', 'Settings', 'Trash'] : ['主页', '照片', '备忘', '音乐', '地图', '设置', '废纸篓'];
      let in1 = clamp(P(u, 0.35, 0.65)) * (1 - clamp(P(u, 4.15, 4.45)));
      const base0 = (VW - (N * BASE + (N - 1) * GAP)) / 2;
      const sc = [];
      for (let i = 0; i < N; i++) { const bx = base0 + i * (BASE + GAP) + BASE / 2, d = (cx - bx); sc.push(1 + 0.85 * Math.exp(-(d / 46) * (d / 46)) * in1); }
      const total = sc.reduce((a, s) => a + s * BASE, 0) + (N - 1) * GAP;
      // 底座根据图标总宽度伸缩。
      const DY = 152;
      k.fillStyle = 'rgba(255,255,255,.55)'; k.strokeStyle = 'rgba(255,255,255,.9)'; k.lineWidth = 1;
      rr(k, (VW - total) / 2 - 10, DY - BASE - 12, total + 20, BASE + 20, 14); k.fill(); k.stroke();
      let x = (VW - total) / 2, hov = -1, best = 0;
      for (let i = 0; i < N; i++) {
        const s = sc[i] * BASE; if (sc[i] > best) { best = sc[i]; hov = i; }
        const ix = x, iy = DY - 4 - s;
        k.save(); k.shadowColor = 'rgba(30,30,33,.2)'; k.shadowBlur = 6; k.shadowOffsetY = 2;
        k.fillStyle = ICONS[i]; rr(k, ix, iy, s, s, s * 0.24); k.fill(); k.restore();
        // 图标内部符号。
        k.fillStyle = 'rgba(255,255,255,.9)'; const m = s / 2;
        if (i % 3 === 0) { k.beginPath(); k.arc(ix + m, iy + m, s * 0.2, 0, 7); k.fill(); }
        else if (i % 3 === 1) { k.beginPath(); k.moveTo(ix + s * 0.28, iy + s * 0.7); k.lineTo(ix + m, iy + s * 0.3); k.lineTo(ix + s * 0.72, iy + s * 0.7); k.fill(); }
        else { rr(k, ix + s * 0.3, iy + s * 0.3, s * 0.4, s * 0.4, s * 0.06); k.fill(); }
        x += s + GAP;
      }
      // 显示放大最多的图标名称。
      if (best > 1.55) {
        let lx = (VW - total) / 2; for (let i = 0; i < hov; i++) lx += sc[i] * BASE + GAP; lx += sc[hov] * BASE / 2;
        const a = clamp((best - 1.55) / 0.2), ty = DY - 10 - sc[hov] * BASE - 14;
        k.globalAlpha = a; k.fillStyle = 'rgba(30,30,33,.85)'; rr(k, lx - 26, ty - 10, 52, 19, 9.5); k.fill(); txt(k, lab[hov], lx, ty + 0.5, `700 10px ${JP}`, '#fff', 'center', 'middle'); k.globalAlpha = 1;
      }
      cursor(k, cx, cy);
    });
  };

  // @element 10
  // 10 全息卡片：卡片随光标倾斜，彩虹箔面和反光追随光标移动。
  CELLS[9] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 1);
    const cx = 255 + 112 * Math.sin(W1 * u), cy = 86 + 40 * Math.sin(2 * W1 * u);     // 光标沿八字路径移动。
    const nx = (cx - 255) / 112, ny = (cy - 86) / 40;                                  // -1〜1
    const ry = nx * 0.42, rx = -ny * 0.3;                                              // 倾斜角度，单位为弧度。
    view(k, () => {
      const bg = k.createRadialGradient(255, 80, 10, 255, 80, 300); bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(1, C.blueXL); k.fillStyle = bg; k.fillRect(0, 0, VW, VH);
      const CWd = 172, CHd = 112;
      const [c, g, sc] = layer(k, 'holo', CWd, CHd);
      // 卡片底色。
      const base = g.createLinearGradient(0, 0, CWd, CHd); base.addColorStop(0, C.blueM); base.addColorStop(1, C.blue); g.fillStyle = base; rr(g, 0, 0, CWd, CHd, 10); g.fill();
      // 彩虹箔带随光标横坐标移动。
      g.save(); rr(g, 0, 0, CWd, CHd, 10); g.clip();
      const off = nx * 70 + ny * 30;
      const fo = g.createLinearGradient(-60 + off, -40, 120 + off, 150);
      [C.blue, C.blueL, '#FFFFFF', C.blueM, C.blue, C.blueXL, C.blueL].forEach((col, i) => fo.addColorStop(i / 6, col));
      g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.95; g.fillStyle = fo; g.fillRect(0, 0, CWd, CHd);
      // 细密斜线，只在高光带内明显显示。
      g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.7; g.strokeStyle = '#fff'; g.lineWidth = 1;
      for (let i = -CHd; i < CWd; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + CHd, CHd); g.stroke(); }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      // 星形角色图案。
      g.save(); g.translate(CWd / 2, 52); g.fillStyle = C.blueL; g.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 13 : 30, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); g.fill(); g.fillStyle = C.ink; [-7, 7].forEach(ex => { g.beginPath(); g.arc(ex, 0, 2.6, 0, 7); g.fill(); }); g.restore();
      g.fillStyle = C.blue; rr(g, 10, 10, 44, 15, 7.5); g.fill(); txt(g, en ? '★ RARE' : '★ 稀有', 32, 18, `800 8.5px ${EN}`, '#fff', 'center', 'middle');
      txt(g, en ? 'No.241' : '编号 241', 12, CHd - 12, `700 9px ${MONO}`, 'rgba(255,255,255,.85)');
      txt(g, en ? 'STARLING' : '星灵', CWd - 12, CHd - 12, `800 11px ${EN}`, '#fff', 'right', 'alphabetic', '1.5px');
      // 光标所在侧的白色反光。
      const gx = CWd / 2 + nx * 70, gy = CHd / 2 + ny * 40;
      const gl = g.createRadialGradient(gx, gy, 2, gx, gy, 90); gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalCompositeOperation = 'screen'; g.fillStyle = gl; g.fillRect(0, 0, CWd, CHd); g.globalCompositeOperation = 'source-over';
      g.restore(); g.restore();
      // 卡片投影。
      k.save(); k.fillStyle = 'rgba(30,30,33,.16)'; k.filter = 'none';
      k.beginPath(); k.ellipse(255 - nx * 14, 160, 78, 6, 0, 0, 7); k.fill(); k.restore();
      // 通过分条绘制模拟透视，向远处倾斜的一侧略微收窄。
      k.save(); k.translate(255, 84);
      k.transform(Math.cos(ry), Math.sin(ry) * 0.16, -Math.sin(rx) * 0.16, Math.cos(rx), 0, 0);
      k.drawImage(c, -CWd / 2, -CHd / 2, CWd, CHd);
      k.strokeStyle = 'rgba(255,255,255,.45)'; k.lineWidth = 1; rr(k, -CWd / 2 + 0.5, -CHd / 2 + 0.5, CWd - 1, CHd - 1, 10); k.stroke();
      k.restore();
      cursor(k, cx, cy, 0, C.ink);
    });
  };

  // @element 11
  // 11 图片轨迹：光标经过之处依次留下图片，旧图片逐渐缩小消失。
  CELLS[10] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 1);
    const pos = t => [255 + 185 * Math.sin(W1 * t), 88 + 46 * Math.sin(2 * W1 * t + 0.6)];   // 光标的八字轨迹。
    const DT = CYC / 40, LIFE = 0.85;                                     // 每 0.1175 秒生成一张，0.85 秒后消失。
    view(k, () => {
      k.fillStyle = C.blueBg; k.fillRect(0, 0, VW, VH);
      txt(k, en ? 'PORTFOLIO' : '作品集', VW / 2, 98, `900 54px ${EN}`, rgba(C.ink, 0.92), 'center', 'alphabetic', '4px');
      txt(k, en ? 'Photo / Art / Motion — 2026' : '摄影 / 艺术 / 动态设计 · 2026', VW / 2, 124, `600 11px ${EN}`, C.sub, 'center');
      const n0 = Math.floor(u / DT);
      for (let j = Math.ceil(LIFE / DT); j >= 0; j--) {
        const n = n0 - j, t0 = n * DT, age = u - t0;
        if (age < 0 || age > LIFE) continue;
        const [x, y] = pos(t0), q = age / LIFE;
        const s = (q < 0.12 ? eBack(q / 0.12) : 1) * (1 - eIn(clamp((q - 0.55) / 0.45)));
        const m = mod(n, 40), rot = (mod(m * 37, 11) - 5) * 0.025;     // 每个周期 40 张，编号按 40 循环，保持接缝连续。
        k.save(); k.translate(x, y); k.rotate(rot); k.scale(s, s);
        k.shadowColor = 'rgba(30,30,33,.25)'; k.shadowBlur = 8; k.shadowOffsetY = 3;
        k.fillStyle = '#fff'; k.fillRect(-29, -36, 58, 72); k.shadowColor = 'transparent';
        art(k, -25, -32, 50, 64, mod(m, 6), 2);
        k.restore();
      }
      const [cx, cy] = pos(u); cursor(k, cx, cy);
    });
  };

  // @element 12
  // 12 流体模拟：光标路径生成彩色烟雾，烟雾旋转扩散并逐渐变淡。
  CELLS[11] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    u = snapU(u);
    frame(k, 1);
    const pos = t => [255 + 170 * Math.sin(W1 * t), 86 + 48 * Math.sin(2 * W1 * t)];   // 光标沿八字路径移动。
    const DT = CYC / 40, LIFE = 1.4;
    const COL = [C.blue, C.blueM, C.blue, C.blueL, C.blueM].map(hex);
    // 每 0.1175 秒生成一个烟雾粒子，存活 1.4 秒。
    const B = [];
    for (let n = Math.floor(u / DT) - Math.ceil(LIFE / DT); n <= Math.floor(u / DT); n++) {
      const t0 = n * DT, age = u - t0; if (age < 0 || age > LIFE) continue;
      const m = mod(n, 40), [x, y] = pos(t0), a = m * 0.9 + age * 2.4;
      const r = 12 + 30 * age, wgt = Math.exp(-age * 2.1) * clamp(age / 0.1);
      B.push([x + Math.cos(a) * 26 * age, y + Math.sin(a) * 26 * age - 10 * age, r, wgt, COL[mod(m, 5)]]);
    }
    view(k, () => {
      const NX = 128, NY = 43, sx = VW / NX, sy = VH / NY, ph = W1 * u;
      const bg = hex(C.blueBg);
      field(k, 'fluid', 0, 0, VW, VH, NX, NY, (i, j) => {
        let px = (i + 0.5) * sx, py = (j + 0.5) * sy;
        // 扭曲采样坐标，模拟旋涡流动。
        px += 7 * Math.sin(py * 0.07 + ph * 2); py += 6 * Math.cos(px * 0.05 - ph);
        let r = 0, g = 0, b = 0, sw = 0;
        for (const [bx, by, br, bw, c] of B) {
          const dx = px - bx, dy = py - by, e = bw * Math.exp(-(dx * dx + dy * dy) / (br * br));
          if (e < 0.003) continue; r += c[0] * e; g += c[1] * e; b += c[2] * e; sw += e;
        }
        if (sw <= 0) return `rgb(${bg[0]},${bg[1]},${bg[2]})`;
        const q = Math.min(1, sw * 1.6);                                  // 烟雾浓度；颜色由重叠粒子的加权平均决定。
        return `rgb(${lerp(bg[0], r / sw, q) | 0},${lerp(bg[1], g / sw, q) | 0},${lerp(bg[2], b / sw, q) | 0})`;
      });
      txt(k, lang === 'en' ? 'Touch the color.' : '滑动，让色彩流动。', 30, 150, `800 15px ${EN}`, C.ink);
      const [cx, cy] = pos(u); cursor(k, cx, cy, 0, C.ink);
    });
  };

  // @element 13
  // 13 刮刮卡：硬币刮去表面涂层，露出中奖内容；刮到一定程度后整层淡出。
  CELLS[12] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 1);
    const X = 150, Y = 30, CWd = 211, CHd = 106;
    const tri = x => 1 - Math.abs(mod(x, 2) - 1);                        // 0→1→0 的三角波。
    const coin = t => [X + 24 + (CWd - 48) * tri((t - 0.45) / 0.42), Y + 20 + (CHd - 40) * clamp((t - 0.45) / 2.0)];
    view(k, () => {
      k.fillStyle = C.blueBg; k.fillRect(0, 0, VW, VH);
      txt(k, en ? 'LUCKY DRAW' : '幸运抽奖', VW / 2, 20, `800 10px ${EN}`, C.blue, 'center', 'middle', '3px');
      // 涂层下的中奖内容。
      const pop = eBack(clamp((u - 2.6) / 0.35)) * (u < 4.1 ? 1 : 1);
      k.save(); k.shadowColor = 'rgba(30,30,33,.18)'; k.shadowBlur = 12; k.shadowOffsetY = 4; k.fillStyle = '#FFFFFF'; rr(k, X, Y, CWd, CHd, 12); k.fill(); k.restore();
      const R = rng(13);
      for (let i = 0; i < 26; i++) { k.fillStyle = PAL[i % 5]; const x = X + 8 + R() * (CWd - 16), y = Y + 8 + R() * (CHd - 16); k.save(); k.translate(x, y); k.rotate(R() * 3); k.fillRect(-3, -1.5, 6, 3); k.restore(); }
      k.save(); k.translate(X + CWd / 2, Y + CHd / 2); const ps = 1 + 0.08 * Math.sin(Math.PI * clamp((u - 2.6) / 0.35)); k.scale(ps, ps);
      txt(k, en ? 'You win!' : '中奖了！', 0, -14, `900 20px ${JP}`, C.ink, 'center', 'middle');
      txt(k, en ? '30% OFF' : '七折', 0, 16, `900 26px ${EN}`, C.blue, 'center', 'middle', '1px'); k.restore();
      // 在离屏画布绘制涂层，再擦除硬币经过的部分。
      const fadeOut = clamp((u - 2.55) / 0.35), fadeIn = clamp((u - 4.1) / 0.45);
      const showFresh = u >= 4.1;
      const alpha = showFresh ? fadeIn : 1 - fadeOut;
      if (alpha > 0) {
        const [c, g] = layer(k, 'scratch', CWd, CHd);
        const fg = g.createLinearGradient(0, 0, CWd, CHd); fg.addColorStop(0, C.blueM); fg.addColorStop(0.5, C.blueL); fg.addColorStop(1, C.blueM); g.fillStyle = fg; rr(g, 0, 0, CWd, CHd, 12); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; for (let i = -CHd; i < CWd; i += 16) { g.beginPath(); g.moveTo(i, CHd); g.lineTo(i + CHd, 0); g.stroke(); }
        txt(g, en ? 'Scratch here' : '刮开这里', CWd / 2, CHd / 2 + 1, `800 14px ${JP}`, '#fff', 'center', 'middle', '1px');
        if (!showFresh && u > 0.45) {
          g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; g.lineWidth = 24; g.lineCap = 'round'; g.lineJoin = 'round';
          g.beginPath(); const t1 = Math.min(u, 2.45);
          for (let t = 0.45; t <= t1 + 1e-9; t += 1 / 60) { const [x, y] = coin(Math.min(t, t1)); t === 0.45 ? g.moveTo(x - X, y - Y) : g.lineTo(x - X, y - Y); }
          const [ex, ey] = coin(t1); g.lineTo(ex - X, ey - Y); g.stroke(); g.globalCompositeOperation = 'source-over';
        }
        g.restore();
        k.globalAlpha = alpha; k.drawImage(c, X, Y, CWd, CHd); k.globalAlpha = 1;
      }
      // 刮动时硬币位于卡片上，其余时间停在右下角。
      const on = u > 0.45 && u < 2.45;
      const [qx, qy] = on ? coin(u) : u <= 0.45 ? [lerp(420, coin(0.45)[0], eIO(P(u, 0.05, 0.45))), lerp(140, coin(0.45)[1], eIO(P(u, 0.05, 0.45)))] : [lerp(coin(2.45)[0], 420, eIO(P(u, 2.45, 2.9))), lerp(coin(2.45)[1], 140, eIO(P(u, 2.45, 2.9)))];
      k.save(); k.shadowColor = 'rgba(30,30,33,.3)'; k.shadowBlur = 6; k.shadowOffsetY = 2;
      k.fillStyle = '#FFFFFF'; k.beginPath(); k.arc(qx, qy, 13, 0, 7); k.fill(); k.restore();
      k.strokeStyle = C.blue; k.lineWidth = 2; k.beginPath(); k.arc(qx, qy, 9.5, 0, 7); k.stroke();
      txt(k, '★', qx, qy + 0.5, `700 10px ${EN}`, C.blue, 'center', 'middle');
    });
  };

  // @element 14
  // 14 滑动卡片：右滑点赞、左滑跳过；顶层卡片倾斜飞出，底层卡片向前补位。
  CELLS[13] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 1);
    const like = en ? 'LIKE' : '喜欢';
    const skip = en ? 'NOPE' : '跳过';
    const CARDS = en
      ? [['Lemon tart', '★ 4.8 · 1,204 saves', 3], ['Mint mojito', '★ 4.6 · 862 saves', 2]]
      : [['柠檬挞', '★ 4.8 · 收藏 1,204', 3], ['薄荷莫吉托', '★ 4.6 · 收藏 862', 2]];
    // 第一张在 0.3～1.1 秒右移、1.1～1.45 秒飞出；第二张在 2.4～3.2 秒左移、3.2～3.55 秒飞出。
    const sw = (t0) => { const d = 90 * eIO(P(u, t0, t0 + 0.8)), f = eIn(P(u, t0 + 0.8, t0 + 1.15)); return d + f * 320; };
    const out1 = sw(0.3), out2 = -sw(2.4);
    const up1 = eOut(P(u, 1.1, 1.5)), up2 = eOut(P(u, 3.2, 3.6));       // 底层卡片向前补位的进度。
    view(k, () => {
      k.fillStyle = C.blueXL; k.fillRect(0, 0, VW, VH);
      txt(k, en ? 'TODAY\'S RECIPES' : '今日食谱', 26, 30, `800 10px ${EN}`, C.blue, 'left', 'middle', '2px');
      txt(k, en ? '← Skip' : '← 跳过', 70, 150, `700 11px ${JP}`, rgba(C.sub, 0.45 + 0.55 * clamp(-out2 / 90)), 'center', 'middle');
      txt(k, en ? 'Like →' : '喜欢 →', 440, 150, `700 11px ${JP}`, rgba(C.blue, 0.45 + 0.55 * clamp(out1 / 90) * (u < 2 ? 1 : 0)), 'center', 'middle');
      const card = (idx, dx, depth, stamp, al = 1) => {
        if (al <= 0) return;
        const [ttl, sub, v] = CARDS[idx], s = 1 - depth * 0.06, dy = depth * 9;
        k.save(); k.globalAlpha = al; k.translate(255 + dx, 86 + dy); k.rotate(dx * 0.0016); k.scale(s, s);
        k.shadowColor = 'rgba(30,30,33,.18)'; k.shadowBlur = 12; k.shadowOffsetY = 4; k.fillStyle = '#fff'; rr(k, -78, -72, 156, 144, 14); k.fill(); k.shadowColor = 'transparent';
        art(k, -70, -64, 140, 86, v, 9);
        txt(k, ttl, -68, 40, `800 12.5px ${JP}`, C.ink); txt(k, sub, -68, 58, `500 10px ${JP}`, C.sub);
        if (stamp) { const [lb, col, a] = stamp; if (a > 0) { k.save(); k.globalAlpha = a; k.rotate(lb === like ? -0.25 : 0.25); k.fillStyle = 'rgba(255,255,255,.92)'; rr(k, -36, -44, 72, 28, 6); k.fill(); k.strokeStyle = col; k.lineWidth = 3; k.stroke(); txt(k, lb, 0, -29.5, `900 15px ${EN}`, col, 'center', 'middle', '2px'); k.restore(); } }
        k.restore();
      };
      // 从后向前绘制第三张、第二张、顶层卡片。
      if (u < 2.0) {
        card(1, 0, 3 - up1, null, up1); card(0, 0, 2 - up1, null); card(1, 0, 1 - up1, null);
        card(0, out1, 0, [like, C.blue, clamp(out1 / 60)]);
      } else {
        card(0, 0, 3 - up2, null, up2); card(1, 0, 2 - up2, null); card(0, 0, 1 - up2, null);
        card(1, out2, 0, [skip, C.sub, clamp(-out2 / 60)]);
      }
      // 抓取标记。
      const on1 = u > 0.3 && u < 1.1, on2 = u > 2.4 && u < 3.2;
      const gx = 270 + (on1 ? out1 : on2 ? out2 : u < 2.4 && u >= 1.1 ? lerp(90, 0, eIO(P(u, 1.1, 1.7))) : u >= 3.2 ? lerp(-90, 0, eIO(P(u, 3.2, 3.8))) : 0);
      grabber(k, gx, 110, on1 || on2);
    });
  };

  // @element 15
  // 15 翻页字符：字符板沿中线翻转，经过若干过渡字符后停到目标字符；各列从左至右依次延迟。
  CELLS[14] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 1);
    const cities = en ? ['TOKYO', 'PARIS', 'SEOUL'] : ['东京', '巴黎', '首尔'];
    const times = ['09:30', '11:05', '13:40'];
    const WORDS = cities.map((city, i) => city.padEnd(5) + ' ' + times[i]);
    const START = [0.5, 2.0, 3.5];                                        // 0→1、1→2、2→0 三次切换的开始时间。
    const CH = en ? ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:' : ' 东京巴黎首尔0123456789:';
    const FL = 0.09, STAG = 0.045;                                        // 每次翻页 0.09 秒，相邻字符延迟 0.045 秒。
    // 返回第 i 个字符在时间 u 的 [当前字符, 下一字符, 翻页进度]。
    const state = i => {
      let seg = 2; for (let s = 0; s < 3; s++) if (u >= START[s] + i * STAG) seg = s;
      if (u < START[0] + i * STAG) seg = 2;
      const from = WORDS[seg][i], to = WORDS[(seg + 1) % 3][i];
      const t = u - START[seg] - i * STAG + (u < START[0] + i * STAG ? CYC : 0);
      if (from === to) return [to, to, 0];
      const nf = 3 + mod(i * 5 + seg, 3);                                // 包含过渡字符在内，共翻转 3～5 次。
      const seq = [from]; for (let j = 1; j < nf; j++) seq.push(CH[mod(CH.indexOf(from) + j * 7 + i, CH.length)]); seq.push(to);
      const step = Math.floor(t / FL);
      if (step >= nf) return [to, to, 0];
      return [seq[step], seq[step + 1], (t - step * FL) / FL];
    };
    view(k, () => {
      k.fillStyle = C.blueBg; k.fillRect(0, 0, VW, VH);
      k.fillStyle = C.ink; rr(k, 24, 30, 463, 110, 14); k.fill();
      txt(k, en ? 'DEPARTURES' : '发车时刻', 44, 52, `800 10px ${EN}`, C.blue, 'left', 'middle', '3px');
      txt(k, en ? 'Local time' : '当地时间', 467, 52, `800 11px ${JP}`, 'rgba(255,255,255,.7)', 'right', 'middle');
      const N = 11, FW = 34, FH = 54, G = 4, x0 = (VW - (N * FW + (N - 1) * G)) / 2, y0 = 66, mid = y0 + FH / 2;
      const glyph = (c, x, i) => txt(k, c, x + FW / 2, mid + 1.5, `800 30px ${MONO}`, i >= 6 ? C.blueL : '#fff', 'center', 'middle');
      const half = (c, x, i, top, sy = 1) => {       // 上半片或下半片，通过 sy 围绕中线缩放。
        k.save(); k.beginPath(); k.rect(x, top ? y0 : mid, FW, FH / 2); k.clip();
        k.translate(0, mid); k.scale(1, sy); k.translate(0, -mid);
        k.fillStyle = C.mark; rr(k, x, y0, FW, FH, 5); k.fill(); glyph(c, x, i);
        if (sy < 1) { k.fillStyle = `rgba(0,0,0,${0.35 * (1 - sy)})`; k.fillRect(x, y0, FW, FH); }
        k.restore();
      };
      for (let i = 0; i < N; i++) {
        const x = x0 + i * (FW + G), [a, b, f] = state(i);
        if (f <= 0) { half(a, x, i, true); half(a, x, i, false); }
        else {
          half(b, x, i, true); half(a, x, i, false);                     // 底层上半片绘制下一字符，下半片绘制当前字符。
          if (f < 0.5) half(a, x, i, true, 1 - f * 2);                   // 前半程翻下当前字符的上半片。
          else half(b, x, i, false, f * 2 - 1);                          // 后半程展开下一字符的下半片。
        }
        k.fillStyle = C.ink; k.fillRect(x, mid - 0.75, FW, 1.5);
      }
      bars(k, 44, 128, 120, 1, 'rgba(255,255,255,.18)', 4);
    });
  };

  // @element 16
  // 16 FLIP 动画：筛选时不匹配的卡片缩小消失，其余卡片从旧位置平滑移动到新位置。
  CELLS[15] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 1);
    const TYPE = [0, 1, 0, 1, 1, 0, 0, 1], V = [1, 0, 4, 2, 3, 1, 4, 5];   // 0 为照片（山形），1 为插画（圆与条纹）。
    const slot = n => [24 + (n % 4) * 118, 44 + Math.floor(n / 4) * 62];
    const after = []; let c = 0; TYPE.forEach((t, i) => { after[i] = t === 0 ? c++ : -1; });
    // 0.6 秒点击照片，0.6～0.85 秒插画消失，0.75～1.4 秒照片移动；2.6 秒返回全部，2.6～3.2 秒复位，3.0～3.35 秒插画出现。
    const mv = eIO(P(u, 0.75, 1.4)) * (1 - eIO(P(u, 2.6, 3.2)));
    const gone = eOut(P(u, 0.6, 0.85)) * (1 - eOut(P(u, 3.0, 3.35)));
    const [cx, cy] = path([[0, 430, 140], [0.45, 130, 26], [1.4, 130, 26], [2.0, 320, 150], [2.45, 62, 26], [3.4, 62, 26], [4.4, 430, 140]], u);
    const press = Math.max(clamp(1 - Math.abs(u - 0.6) / 0.08), clamp(1 - Math.abs(u - 2.6) / 0.08));
    const sel = u >= 0.6 && u < 2.6 ? 1 : 0;
    view(k, () => {
      k.fillStyle = '#fff'; k.fillRect(0, 0, VW, VH);
      (en ? ['All', 'Photos', 'Art'] : ['全部', '照片', '插画']).forEach((s, i) => {
        const x = 24 + i * 72, on = i === (sel ? 1 : 0);
        k.fillStyle = on ? C.ink : C.soft; rr(k, x, 12, 64, 22, 11); k.fill();
        txt(k, s, x + 32, 23.5, `700 10.5px ${JP}`, on ? '#fff' : C.ink, 'center', 'middle');
      });
      txt(k, `${sel ? 4 : 8} ${en ? 'items' : '项'}`, 487, 23.5, `600 10px ${JP}`, C.sub, 'right', 'middle');
      for (let i = 0; i < 8; i++) {
        const [x0, y0] = slot(i);
        if (TYPE[i] === 1) {
          if (gone >= 1) continue;
          const s = 1 - 0.25 * gone; k.save(); k.globalAlpha = 1 - gone; k.translate(x0 + 53, y0 + 26); k.scale(s, s); art(k, -53, -26, 106, 52, V[i], 7); k.restore();
          continue;
        }
        const [x1, y1] = slot(after[i]), x = lerp(x0, x1, mv), y = lerp(y0, y1, mv);
        // 移动期间用虚线框标出 First，即原始位置。
        if (mv > 0.02 && mv < 0.98 && (x0 !== x1 || y0 !== y1)) { k.save(); k.setLineDash([4, 4]); k.strokeStyle = rgba(C.blue, 0.45); k.lineWidth = 1.2; rr(k, x0 + 0.5, y0 + 0.5, 105, 51, 7); k.stroke(); k.restore(); }
        k.save(); k.shadowColor = 'rgba(30,30,33,.16)'; k.shadowBlur = 8; k.shadowOffsetY = 3; art(k, x, y, 106, 52, V[i], 7); k.restore();
      }
      cursor(k, cx, cy, press);
    });
  };

  // @element 17
  // 17 液态玻璃：圆角玻璃条在彩色标题上移动，放大并扭曲下方图文。
  CELLS[16] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 2);
    view(k, () => {
      // 先把背景与标题一起绘制到离屏画布，供透镜扭曲采样。
      const [bgc, g, sc] = layer(k, 'lg-bg', VW, VH);
      const base = g.createLinearGradient(0, 0, VW, VH); base.addColorStop(0, C.blue); base.addColorStop(1, C.blueM); g.fillStyle = base; g.fillRect(0, 0, VW, VH);
      g.filter = `blur(${22 * sc}px)`;
      [[C.blueL, 110 + 40 * Math.sin(W1 * u), 40 + 14 * Math.cos(W1 * u), 62], ['#FFFFFF', 400 + 30 * Math.cos(W1 * u), 140, 70], [C.blueXL, 280, 10 + 12 * Math.sin(2 * W1 * u), 54]]
        .forEach(([col, x, y, r]) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      g.filter = 'none';
      txt(g, en ? 'LIGHT' : '光影', 30, 74, `900 46px ${EN}`, '#fff', 'left', 'alphabetic', '2px');
      txt(g, en ? 'IN MOTION' : '流转', 30, 112, `900 34px ${EN}`, 'rgba(255,255,255,.92)', 'left', 'alphabetic', '2px');
      g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 2; i++) { rr(g, 32, 128 + i * 11, i ? 120 : 190, 5, 2.5); g.fill(); }
      g.fillStyle = '#fff'; rr(g, 380, 22, 100, 26, 13); g.fill(); txt(g, en ? 'JOIN NOW' : '立即加入', 430, 35.5, `800 11px ${EN}`, C.blue, 'center', 'middle', '1px');
      g.restore();
      k.drawImage(bgc, 0, 0, VW, VH);
      // 透镜左右往返，并略微上下移动。
      const LW = 176, LH = 58, lx = 255 + 140 * Math.sin(W1 * u) - LW / 2, ly = 64 + 16 * Math.sin(2 * W1 * u) - LH / 2;
      const ccx = lx + LW / 2, ccy = ly + LH / 2;
      const lens = (inset, z) => { k.save(); rr(k, lx + inset, ly + inset, LW - inset * 2, LH - inset * 2, LH / 2 - inset); k.clip();
        k.translate(ccx, ccy); k.scale(z, z); k.translate(-ccx, -ccy); k.drawImage(bgc, 0, 0, VW, VH); k.restore(); };
      k.save(); k.shadowColor = 'rgba(30,30,33,.35)'; k.shadowBlur = 18; k.shadowOffsetY = 6; k.fillStyle = 'rgba(255,255,255,.01)'; rr(k, lx, ly, LW, LH, LH / 2); k.fill(); k.restore();
      // 边缘折射更强，外圈放大倍率高于内圈。
      lens(0, 1.7); lens(7, 1.38); lens(13, 1.22);
      // 叠加薄白膜、上缘高光和下缘色散。
      k.fillStyle = 'rgba(255,255,255,.10)'; rr(k, lx, ly, LW, LH, LH / 2); k.fill();
      const hl = k.createLinearGradient(0, ly, 0, ly + LH); hl.addColorStop(0, 'rgba(255,255,255,.95)'); hl.addColorStop(0.35, 'rgba(255,255,255,0)'); hl.addColorStop(0.8, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(255,255,255,.6)');
      k.strokeStyle = hl; k.lineWidth = 2; rr(k, lx + 1, ly + 1, LW - 2, LH - 2, LH / 2 - 1); k.stroke();
      k.strokeStyle = rgba(C.blueM, 0.5); k.lineWidth = 1; rr(k, lx + 3, ly + 3.5, LW - 6, LH - 6, LH / 2 - 3); k.stroke();
      // 玻璃条内的三个导航图标。
      for (let i = 0; i < 3; i++) { k.fillStyle = i === 1 ? '#fff' : 'rgba(255,255,255,.7)'; k.beginPath(); k.arc(ccx + (i - 1) * 46, ccy, i === 1 ? 8 : 6, 0, 7); k.fill(); }
    });
  };

  // @element 18
  // 18 竖纹玻璃：竖槽玻璃后的色块与文字被逐槽压缩并晕开，玻璃板缓慢左右移动。
  CELLS[17] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 2);
    view(k, () => {
      const blobs = g => {
        const base = g.createLinearGradient(0, 0, VW, VH); base.addColorStop(0, C.blue); base.addColorStop(1, C.blueM); g.fillStyle = base; g.fillRect(0, 0, VW, VH);
        [['#FFFFFF', 330 + 70 * Math.sin(W1 * u), 70 + 30 * Math.cos(W1 * u), 52], [C.blueL, 420 + 40 * Math.cos(W1 * u + 1), 130, 40], [C.blueXL, 250, 20 + 20 * Math.sin(2 * W1 * u), 34]]
          .forEach(([col, x, y, r]) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 7; g.beginPath(); g.arc(400 - 30 * Math.sin(W1 * u), 88, 46, 0, 7); g.stroke();
        txt(g, en ? 'SOFT' : '柔光', 32, 80, `900 50px ${EN}`, '#fff', 'left', 'alphabetic', '3px');
        txt(g, en ? 'FOCUS' : '对焦', 32, 128, `900 50px ${EN}`, C.blueXL, 'left', 'alphabetic', '3px');
      };
      const [bc, bg] = layer(k, 'fl-bg', VW, VH); blobs(bg); bg.restore();
      const [cc, cg, s] = layer(k, 'fl-blur', VW, VH); cg.filter = `blur(${2.5 * s}px)`; blobs(cg); cg.filter = 'none'; cg.restore();
      k.drawImage(bc, 0, 0, VW, VH);
      // 玻璃板左边缘在 150～250 像素间往返。每条 16 像素的槽将背后 40 像素的内容水平镜像并压缩。
      const PX = 200 + 50 * Math.sin(W1 * u), RW = 16;
      for (let x = PX; x < VW; x += RW) {
        const src = clamp(x - RW * 0.75, 0, VW - RW * 2.5);
        k.save(); k.translate(x + RW, 0); k.scale(-1, 1); k.drawImage(cc, src * s, 0, RW * 2.5 * s, VH * s, 0, 0, RW, VH); k.restore();
        const sh = k.createLinearGradient(x, 0, x + RW, 0);
        sh.addColorStop(0, 'rgba(255,255,255,.34)'); sh.addColorStop(0.25, 'rgba(255,255,255,.06)'); sh.addColorStop(0.7, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(30,30,33,.18)');
        k.fillStyle = sh; k.fillRect(x, 0, RW, VH);
      }
      k.fillStyle = 'rgba(255,255,255,.08)'; k.fillRect(PX, 0, VW - PX, VH);
      k.fillStyle = 'rgba(255,255,255,.7)'; k.fillRect(PX, 0, 1.5, VH);
    });
  };

  // @element 19
  // 19 液态金属：文字与球体内的反射持续流动，呈现熔融金属质感。
  CELLS[18] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 2);
    // 金属色阶依次为黑、蓝、浅蓝、白、中蓝、白、极浅蓝、蓝、黑。
    const RAMP = [C.ink, C.blue, C.blueL, '#FFFFFF', C.blueM, '#FFFFFF', C.blueXL, C.blue, C.ink].map(hex);
    const ramp = t => { t = mod(t, 1) * (RAMP.length - 1); const i = Math.floor(t), f = t - i, a = RAMP[i], b = RAMP[Math.min(i + 1, RAMP.length - 1)];
      return `rgb(${lerp(a[0], b[0], f) | 0},${lerp(a[1], b[1], f) | 0},${lerp(a[2], b[2], f) | 0})`; };
    view(k, () => {
      const bg = k.createLinearGradient(0, 0, 0, VH); bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(1, C.desk); k.fillStyle = bg; k.fillRect(0, 0, VW, VH);
      const ph = W1 * u;
      const [c, g] = layer(k, 'metal', VW, VH);
      field(g, 'metal-f', 0, 0, VW, VH, 128, 43, (i, j) => {
        const x = i * 4, y = j * 4;
        const v = Math.sin(x * 0.03 + 2.3 * Math.sin(y * 0.045 + ph) + ph) + 0.55 * Math.sin(y * 0.08 - x * 0.018 + 2 * ph) + 0.3 * Math.sin((x + y) * 0.05 - ph);
        return ramp(v * 0.22 + y * 0.002);
      });
      // 把文字与球体合并成遮罩，再裁切金属纹理。
      const [mc, mg] = layer(k, 'metal-m', VW, VH);
      txt(mg, en ? 'FLOW' : '流动', 30, 112, `900 84px ${EN}`, '#000', 'left', 'alphabetic', '2px');
      mg.beginPath(); mg.arc(414, 80, 52, 0, 7); mg.fill(); mg.restore();
      g.globalCompositeOperation = 'destination-in'; g.drawImage(mc, 0, 0, VW, VH);
      g.globalCompositeOperation = 'source-over';
      // 球体明暗。
      const sg = g.createRadialGradient(396, 60, 6, 414, 80, 56); sg.addColorStop(0, 'rgba(255,255,255,.55)'); sg.addColorStop(0.55, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(30,30,33,.55)');
      g.fillStyle = sg; g.beginPath(); g.arc(414, 80, 52, 0, 7); g.fill();
      g.restore();
      k.save(); k.shadowColor = rgba(C.blue, 0.25); k.shadowBlur = 14; k.drawImage(c, 0, 0, VW, VH); k.restore();
      txt(k, en ? 'Liquid metal type & objects' : '液态金属文字与造型', 32, 140, `600 11px ${EN}`, C.sub);
      k.fillStyle = 'rgba(30,30,33,.08)'; k.beginPath(); k.ellipse(414, 150, 46, 6, 0, 0, 7); k.fill();
    });
  };

  // @element 20
  // 20 焦散：水底的光网随波纹流动，上方叠加泳池标题和泳圈。
  CELLS[19] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 2);
    const ph = W1 * u;
    const A = hex(C.blue), B = hex(C.blueM), L = hex('#FFFFFF');
    view(k, () => {
      // 叠加方向和频率不同的三组波，公式为 w = sin(f·主轴坐标 + m·a + 1.6·sin(0.6f·垂轴坐标 + n·a))。
      // 波形之和越接近零越亮，亮度为 (1 − |和| / 1.6)^6。a = 2πt/4.7，m 和 n 为整数，保证 4.7 秒循环。
      const WV = [[0.35, 0.050, 1, -1], [2.45, 0.043, -1, 2], [4.15, 0.057, 2, 1]].map(([th, f, m, n]) => [Math.cos(th), Math.sin(th), f, m, n]);
      const NX = 128, NY = 43;
      field(k, 'caustic', 0, 0, VW, VH, NX, NY, (i, j) => {
        const px = (i + 0.5) * VW / NX, py = (j + 0.5) * VH / NY;
        let sum = 0;
        for (const [c, s2, f, m, n] of WV) { const u1 = px * c + py * s2, u2 = -px * s2 + py * c; sum += Math.sin(f * u1 + m * ph + 1.6 * Math.sin(0.6 * f * u2 + n * ph)); }
        const v = Math.pow(clamp(1 - Math.abs(sum) / 1.6), 6);
        const d = j / NY;
        const r = lerp(A[0], B[0], d), g = lerp(A[1], B[1], d), bb = lerp(A[2], B[2], d);
        return `rgb(${lerp(r, L[0], v) | 0},${lerp(g, L[1], v) | 0},${lerp(bb, L[2], v) | 0})`;
      });
      // 泳圈及其投在水底的阴影。
      const fx = 400 + 10 * Math.sin(W1 * u), fy = 70 + 5 * Math.sin(2 * W1 * u);
      k.fillStyle = 'rgba(30,30,33,.18)'; k.beginPath(); k.ellipse(fx + 18, fy + 44, 44, 16, 0, 0, 7); k.fill();
      k.save(); k.translate(fx, fy); k.rotate(0.15 * Math.sin(W1 * u));
      for (let i = 0; i < 8; i++) { k.fillStyle = i % 2 ? '#fff' : C.blue; k.beginPath(); k.arc(0, 0, 38, i * Math.PI / 4, (i + 1) * Math.PI / 4); k.arc(0, 0, 18, (i + 1) * Math.PI / 4, i * Math.PI / 4, true); k.fill(); }
      k.fillStyle = 'rgba(255,255,255,.35)'; k.beginPath(); k.ellipse(-14, -22, 12, 5, -0.6, 0, 7); k.fill();
      k.restore();
      k.save(); k.shadowColor = 'rgba(30,30,33,.3)'; k.shadowBlur = 8;
      txt(k, en ? 'POOL DAYS' : '泳池时光', 30, 58, `800 11px ${EN}`, 'rgba(255,255,255,.9)', 'left', 'alphabetic', '3px');
      txt(k, en ? 'Dive into summer.' : '夏日，潜入水底。', 28, 96, `900 28px ${JP}`, '#fff'); k.restore();
      k.fillStyle = '#fff'; rr(k, 30, 116, 96, 26, 13); k.fill(); txt(k, en ? 'Book now' : '立即预约', 78, 129.5, `800 11px ${JP}`, C.blue, 'center', 'middle');
    });
  };

  // @element 21
  // 21 叶影斑驳：墙面光带内的模糊叶影缓慢摇动，受光位置略亮且偏暖。
  CELLS[20] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 2);
    view(k, () => {
      const wall = k.createLinearGradient(0, 0, VW, VH); wall.addColorStop(0, C.desk); wall.addColorStop(1, C.blueBg); k.fillStyle = wall; k.fillRect(0, 0, VW, VH);
      // 从窗外斜照进来的光带。
      k.save(); k.globalCompositeOperation = 'screen';
      const lg = k.createLinearGradient(150, 0, 420, VH); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.35, 'rgba(255,255,255,.95)'); lg.addColorStop(0.75, 'rgba(255,255,255,.7)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      k.fillStyle = lg; k.beginPath(); k.moveTo(170, 0); k.lineTo(470, 0); k.lineTo(380, VH); k.lineTo(60, VH); k.fill(); k.restore();
      // 在离屏画布绘制并模糊叶影，再以蓝色叠加。
      const [c, g, s] = layer(k, 'leaf', VW, VH);
      g.filter = `blur(${4.5 * s}px)`; g.fillStyle = C.blue; g.strokeStyle = C.blue;
      const BR = [[520, -20, 2.55, 6, 0], [470, 190, 3.55, 5, 1.7], [-20, -10, 0.75, 5, 3.1]];
      for (const [bx, by, ang0, n, o] of BR) {
        const ang = ang0 + 0.06 * Math.sin(W1 * u + o);
        g.lineWidth = 2.5; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(ang) * 230, by + Math.sin(ang) * 230); g.stroke();
        for (let i = 0; i < n * 2; i++) {
          const d = 40 + i * 18, side = i % 2 ? 1 : -1;
          const lx = bx + Math.cos(ang) * d + Math.cos(ang + side * 1.2) * 16, ly = by + Math.sin(ang) * d + Math.sin(ang + side * 1.2) * 16;
          const rot = ang + side * 0.9 + 0.22 * Math.sin(2 * W1 * u + i * 1.3 + o);
          g.beginPath(); g.ellipse(lx, ly, 17, 7, rot, 0, 7); g.fill();
        }
      }
      g.filter = 'none'; g.restore();
      k.save(); k.globalAlpha = 0.3; k.drawImage(c, 0, 0, VW, VH); k.restore();
      // 页面内容。
      txt(k, en ? 'MORNING CERAMICS' : '晨光陶艺', 30, 50, `800 10px ${EN}`, C.blue, 'left', 'alphabetic', '3px');
      txt(k, en ? 'Vessels for sunlight' : '盛满阳光的器皿', 28, 86, `900 26px ${JP}`, C.ink);
      bars(k, 30, 100, 160, 2, 'rgba(30,30,33,.15)');
      k.fillStyle = C.ink; rr(k, 30, 126, 92, 26, 13); k.fill(); txt(k, en ? 'SHOP' : '选购', 76, 139.5, `800 11px ${EN}`, '#fff', 'center', 'middle', '2px');
      // 花瓶。
      k.fillStyle = 'rgba(30,30,33,.12)'; k.beginPath(); k.ellipse(330, 156, 40, 7, 0, 0, 7); k.fill();
      k.fillStyle = C.blueM; k.beginPath(); k.moveTo(312, 70); k.bezierCurveTo(292, 110, 296, 156, 330, 156); k.bezierCurveTo(364, 156, 368, 110, 348, 70); k.closePath(); k.fill();
      k.fillStyle = 'rgba(255,255,255,.35)'; k.beginPath(); k.ellipse(316, 112, 5, 22, 0.1, 0, 7); k.fill();
      k.strokeStyle = C.blue; k.lineWidth = 2; k.beginPath(); k.moveTo(330, 72); k.quadraticCurveTo(338, 40, 352, 26); k.moveTo(326, 72); k.quadraticCurveTo(314, 46, 300, 36); k.stroke();
      k.fillStyle = C.blue; k.beginPath(); k.arc(352, 26, 6, 0, 7); k.arc(300, 36, 5, 0, 7); k.fill();
    });
  };

  // @element 22
  // 22 地形等高线：用等高线表现山体高度，地形整体缓慢起伏变形。
  CELLS[21] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 2);
    const ph = W1 * u;
    // 高度场由四座移动的山峰与缓慢波动叠加而成。
    const HILL = [[150, 70, 70, 1.0, 0], [340, 110, 80, 0.9, 1.6], [470, 30, 60, 0.7, 3.2], [60, 150, 55, 0.6, 4.4]];
    const H = (x, y) => {
      let v = 0.12 * Math.sin(x * 0.02 + ph) * Math.cos(y * 0.03 - ph);
      for (const [hx, hy, r, a, o] of HILL) { const cx = hx + 22 * Math.cos(ph + o), cy = hy + 14 * Math.sin(ph + o); v += a * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r)); }
      return v;
    };
    view(k, () => {
      const bg = k.createLinearGradient(0, 0, VW, VH); bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(1, C.blueBg); k.fillStyle = bg; k.fillRect(0, 0, VW, VH);
      const G = 7, NX = Math.ceil(VW / G) + 1, NY = Math.ceil(VH / G) + 1, Z = [];
      for (let j = 0; j < NY; j++) { Z.push([]); for (let i = 0; i < NX; i++) Z[j].push(H(i * G, j * G)); }
      const LV = 11, COLS = [C.blueL, C.blueM, C.blue];
      k.lineWidth = 1.3; k.lineCap = 'round';
      for (let l = 0; l < LV; l++) {
        const iso = -0.08 + l * 0.1, cf = l / (LV - 1) * (COLS.length - 1), ci = Math.floor(cf);
        k.strokeStyle = mix(COLS[ci], COLS[Math.min(ci + 1, COLS.length - 1)], cf - ci); k.globalAlpha = 0.55 + 0.45 * (l / LV);
        k.beginPath();
        for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
          const a = Z[j][i], b = Z[j][i + 1], c = Z[j + 1][i + 1], d = Z[j + 1][i];
          const pts = [];
          const ed = (p, q, x1, y1, x2, y2) => { if ((p < iso) !== (q < iso)) { const t = (iso - p) / (q - p); pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]); } };
          const x = i * G, y = j * G;
          ed(a, b, x, y, x + G, y); ed(b, c, x + G, y, x + G, y + G); ed(c, d, x + G, y + G, x, y + G); ed(d, a, x, y + G, x, y);
          for (let p = 0; p + 1 < pts.length; p += 2) { k.moveTo(pts[p][0], pts[p][1]); k.lineTo(pts[p + 1][0], pts[p + 1][1]); }
        }
        k.stroke();
      }
      k.globalAlpha = 1;
      k.save(); k.shadowColor = 'rgba(30,30,33,.12)'; k.shadowBlur = 10; k.shadowOffsetY = 3; k.fillStyle = '#FFFFFF'; rr(k, 24, 44, 196, 84, 12); k.fill(); k.restore();
      txt(k, en ? 'GEO LAB OPEN DAY' : '地理实验室开放日', 40, 68, `800 10px ${EN}`, C.blue, 'left', 'alphabetic', '2px');
      txt(k, en ? 'Lines beyond the map' : '画出地图之外的线', 40, 98, `900 21px ${JP}`, C.ink);
      txt(k, en ? 'Dec 6, Sat · Open studio' : '12.6 周六 · 研究所开放日', 40, 116, `600 10px ${JP}`, C.sub);
    });
  };

  // @element 23
  // 23 半调网点：用点的大小表现图像明暗，底图移动时网点随之变大或缩小。
  CELLS[22] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 2);
    const ph = W1 * u;
    // 归一化底图：右侧升起的太阳与流动的波浪。
    const sun = (x, y) => { const cx = 360 + 20 * Math.sin(ph), cy = 70 - 10 * Math.cos(ph); return clamp(1.15 - Math.hypot(x - cx, y - cy) / 70); };
    const wave = (x, y) => clamp((y - (118 + 12 * Math.sin(x * 0.028 - ph) + 6 * Math.sin(x * 0.06 + 2 * ph))) / 40 + 0.15);
    view(k, () => {
      k.fillStyle = C.blueBg; k.fillRect(0, 0, VW, VH);
      const S = 8;
      const screen = (fn, col, ang, ox, oy) => {
        k.save(); k.fillStyle = col;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        for (let a = -30; a < 50; a++) for (let b = -10; b < 80; b++) {
          const x = ox + (a * ca - b * sa) * S, y = oy + (a * sa + b * ca) * S;
          if (x < 180 || x > VW + 4 || y < -4 || y > VH + 4) continue;
          const fade = clamp((x - 180) / 70);
          const r = S * 0.58 * Math.sqrt(fn(x, y)) * fade;
          if (r > 0.35) { k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); }
        }
        k.restore();
      };
      k.save(); k.globalCompositeOperation = 'multiply';
      screen(sun, C.blue, 0.26, 200, -40);
      screen(wave, C.blueM, 1.31, 400, -60);
      screen((x, y) => 0.35 * sun(x, y) * wave(x + 30, y - 30), C.blue, 0.79, 300, -50);
      k.restore();
      txt(k, en ? 'POP' : '波普', 30, 82, `900 50px ${EN}`, C.ink, 'left', 'alphabetic', '3px');
      txt(k, en ? 'PRINT' : '印刷', 30, 128, `900 50px ${EN}`, C.ink, 'left', 'alphabetic', '3px');
      k.fillStyle = C.blue; k.beginPath(); k.arc(186, 66, 8, 0, 7); k.fill();
    });
  };

  // @element 24
  // 24 CRT 效果：叠加水平扫描线、细竖纹、字符色差与辉光、向下滚动的亮带及四角暗角。
  CELLS[23] = (k, w, h, u, lang = DEFAULT_CANVAS_LANG) => {
    const en = lang === 'en';
    u = snapU(u);
    frame(k, 2);
    const ph = W1 * u;
    view(k, () => {
      k.fillStyle = C.desk; k.fillRect(0, 0, VW, VH);
      const X = 16, Y = 12, SW = VW - 32, SH = VH - 24;
      k.save(); rr(k, X, Y, SW, SH, 24); k.clip();
      const sg = k.createRadialGradient(X + SW / 2, Y + SH / 2, 10, X + SW / 2, Y + SH / 2, SW * 0.6); sg.addColorStop(0, C.mark); sg.addColorStop(1, C.ink); k.fillStyle = sg; k.fillRect(X, Y, SW, SH);
      // 将两层偏蓝字符分别左右偏移 1.6 像素，模拟色差。
      const flick = 0.93 + 0.07 * (0.5 + 0.5 * Math.sin(12 * ph));
      const draw = (dx, col, a) => {
        k.save(); k.globalAlpha = a * flick; k.shadowColor = col; k.shadowBlur = 10;
        txt(k, en ? 'PLAY' : '开始', X + SW / 2 + dx, Y + 74, `900 64px ${MONO}`, col, 'center', 'middle', '6px');
        if (dx === 0) { k.shadowColor = C.blueM; k.shadowBlur = 4; txt(k, en ? 'HI-SCORE 024100' : '最高分 024100', X + SW / 2, Y + 26, `700 11px ${MONO}`, C.blueM, 'center', 'middle', '2px'); }
        k.restore();
      };
      k.globalCompositeOperation = 'lighter';
      draw(-1.6, C.blue, 0.9); draw(1.6, C.blueM, 0.8);
      k.globalCompositeOperation = 'source-over';
      draw(0, '#fff', 0.9);
      if (Math.sin(4 * ph) > -0.2) txt(k, en ? '▶ PRESS START' : '▶ 按开始键', X + SW / 2, Y + 122, `700 12px ${MONO}`, C.blueL, 'center', 'middle', '2px');
      // 模拟显像管三色子像素的竖向条纹。
      const RGB = [rgba(C.blue, 0.1), rgba(C.blueM, 0.06), rgba(C.blueXL, 0.05)];
      for (let x = X; x < X + SW; x += 3) for (let c = 0; c < 3; c++) { k.fillStyle = RGB[c]; k.fillRect(x + c, Y, 1, SH); }
      // 水平扫描线。
      k.fillStyle = 'rgba(0,0,0,.32)'; for (let y = Y; y < Y + SH; y += 3) k.fillRect(X, y + 2, SW, 1);
      // 亮带在 4.7 秒内从上向下移动一次。
      const by = Y - 40 + (SH + 80) * (u / CYC);
      const bg2 = k.createLinearGradient(0, by - 24, 0, by + 24); bg2.addColorStop(0, 'rgba(255,255,255,0)'); bg2.addColorStop(0.5, 'rgba(255,255,255,.08)'); bg2.addColorStop(1, 'rgba(255,255,255,0)');
      k.fillStyle = bg2; k.fillRect(X, by - 24, SW, 48);
      // 四角暗角与玻璃反光。
      const vg = k.createRadialGradient(X + SW / 2, Y + SH / 2, SH * 0.45, X + SW / 2, Y + SH / 2, SW * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.65)');
      k.fillStyle = vg; k.fillRect(X, Y, SW, SH);
      k.fillStyle = 'rgba(255,255,255,.05)'; k.beginPath(); k.ellipse(X + SW * 0.3, Y + 10, SW * 0.32, 20, -0.05, 0, 7); k.fill();
      k.restore();
      k.strokeStyle = C.g3; k.lineWidth = 2; rr(k, X, Y, SW, SH, 24); k.stroke();
    });
  };

  // @end
  return { width: CW, height: CH, cycle: LOOP, cells: CELLS, fonts: [] };
});
