// Spire's website: the program's scenes, drawn live, and its sessions replayed.
// No library, no tracking, nothing fetched.
(function () {
  'use strict';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var TAU = 6.2832;

  // ---------------------------------------------------------------- scenes
  var NAMES = { 'tokyo-rain': 'Tokyo Rain', 'nexus': 'Nexus', 'code-rain': 'Code Rain' };
  var HUES = {
    'tokyo-rain': { a: [255, 79, 163], b: [79, 216, 255] },
    'nexus': { a: [157, 134, 255], b: [90, 168, 255] },
    'code-rain': { a: [77, 255, 166], b: [53, 214, 230] }
  };
  function rgba(c, alpha) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')'; }
  function seeded(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var GLYPHS = '01{}[]()<>=+-*/;:.,_|&!?#$%abcdefxyz';

  // One scene on one canvas. `small` is a card's preview: fewer things, no pointer.
  function Scene(canvas, name, small) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.name = name; this.small = small;
    this.hand = { x: -9999, y: -9999 }; this.W = 0; this.H = 0; this.layers = []; this.things = [];
  }
  Scene.prototype.size = function (W, H, dpr) {
    this.W = W; this.H = H; this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.dpr = dpr; this.seed();
  };
  Scene.prototype.set = function (name) { this.name = name; this.seed(); };

  // A skyline, drawn once: towers with lit windows and a few signs.
  function skyline(W, H, horizon, depth, hue, rnd, dpr) {
    var c = document.createElement('canvas'); c.width = Math.round((W + 160) * dpr); c.height = Math.round(H * dpr);
    var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var x = -20, shade = [8 + depth * 9, 9 + depth * 10, 22 + depth * 22], scale = 1 - depth * 0.28;
    while (x < W + 180) {
      var w = (26 + rnd() * 70) * scale, h = (H * (0.16 + rnd() * 0.36)) * (1 - depth * 0.42) + 20, top = horizon - h;
      g.fillStyle = 'rgb(' + shade[0] + ',' + shade[1] + ',' + shade[2] + ')'; g.fillRect(x, top, w, h + 4);
      if (rnd() < 0.3) { g.fillRect(x + w * 0.42, top - 14 - rnd() * 26, 2, 40); }             // a mast
      if (rnd() < 0.25) { g.fillRect(x + w * 0.15, top - 8, w * 0.7, 8); }                      // a set-back
      var step = 7 * scale + 2, cols = Math.floor((w - 6) / step), rows = Math.floor((h - 8) / (step * 1.25));
      for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) {
        if (rnd() < 0.2 - depth * 0.05) {
          var warm = rnd() < 0.55, lit = warm ? [255, 214, 150] : (rnd() < 0.5 ? hue.a : hue.b);
          g.fillStyle = rgba(lit, (0.25 + rnd() * 0.55) * (1 - depth * 0.45));
          g.fillRect(x + 4 + q * step, top + 6 + r * step * 1.25, step * 0.5, step * 0.6);
        }
      }
      if (depth < 2 && rnd() < 0.3 && h > 90) {                                                 // a sign
        var col = rnd() < 0.5 ? hue.a : hue.b, sh = 30 + rnd() * 70, sx = x + (rnd() < 0.5 ? 2 : w - 7), sy = top + 12 + rnd() * (h * 0.3);
        g.shadowColor = rgba(col, 1); g.shadowBlur = 22; g.fillStyle = rgba(col, 0.95); g.fillRect(sx, sy, 5 * scale + 1, sh * scale);
        g.shadowBlur = 0;
      }
      x += w + rnd() * 5 - 1;
    }
    return c;
  }

  Scene.prototype.seed = function () {
    var W = this.W, H = this.H, i, rnd = seeded(7), area = W * H, hue = HUES[this.name], few = this.small ? 0.5 : 1;
    this.things = []; this.layers = [];
    if (!W) return;
    if (this.name === 'tokyo-rain') {
      this.horizon = H * 0.7;
      for (i = 2; i >= 0; i--) this.layers.push({ img: skyline(W, H, this.horizon, i, hue, rnd, this.dpr), depth: i });
      var m = Math.max(50, Math.min(420, Math.round(area / 3600 * few)));
      for (i = 0; i < m; i++) { var near = Math.random(); this.things.push({ x: Math.random() * W * 1.25 - W * 0.1, y: Math.random() * H, l: 14 + near * 60, v: 7 + near * 15, o: 0.05 + near * 0.3, w: near > 0.75 ? 1.5 : 1, pink: Math.random() < 0.3 }); }
    } else if (this.name === 'nexus') {
      var n = Math.max(24, Math.min(140, Math.round(area / 12000 * few)));
      for (i = 0; i < n; i++) this.things.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22, r: 0.8 + Math.random() * 2.2, s: Math.random(), t: Math.random() });
    } else {
      var gap = this.small ? 13 : 18, cols = Math.ceil(W / gap);
      for (i = 0; i < cols; i++) this.things.push({ x: i * gap + 4, y: Math.random() * H * 2 - H, v: 1.4 + Math.random() * 3.4, n: Math.floor(8 + Math.random() * 22), g: [], on: Math.random() < 0.7 });
    }
  };
  Scene.prototype.part = function (p, reach, push) {
    var dx = p.x - this.hand.x, dy = p.y - this.hand.y, d2 = dx * dx + dy * dy;
    if (d2 < reach * reach && d2 > 0.01) { var d = Math.sqrt(d2), f = (1 - d / reach) * push; p.x += dx / d * f; p.y += dy / d * f; }
  };
  Scene.prototype.draw = function (now, dt) {
    var g = this.ctx, W = this.W, H = this.H, hue = HUES[this.name], T = this.things, i, p, grad;
    if (!W) return;
    if (this.name === 'tokyo-rain') {
      var hz = this.horizon;
      grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#04050d'); grad.addColorStop(0.42, '#0c0b24'); grad.addColorStop(0.68, '#3a1244'); grad.addColorStop(0.71, '#12081f'); grad.addColorStop(1, '#04050b');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      // the glow of the city behind its towers
      grad = g.createRadialGradient(W * 0.5, hz, 10, W * 0.5, hz, W * 0.62);
      grad.addColorStop(0, rgba(hue.a, 0.42)); grad.addColorStop(0.45, rgba(hue.b, 0.12)); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      var sway = this.small ? 0 : (this.hand.x > -999 ? (this.hand.x / W - 0.5) : 0);
      for (i = 0; i < this.layers.length; i++) { var L = this.layers[i]; g.drawImage(L.img, -80 - sway * (3 - L.depth) * 14, 0, W + 160, H); }
      // the wet street: the city again, upside down and smeared
      g.save(); g.beginPath(); g.rect(0, hz, W, H - hz); g.clip();
      g.globalAlpha = 0.34; g.translate(0, hz * 2); g.scale(1, -1);
      for (i = 0; i < this.layers.length; i++) g.drawImage(this.layers[i].img, -80, 0, W + 160, H);
      g.restore();
      grad = g.createLinearGradient(0, hz, 0, H); grad.addColorStop(0, 'rgba(4,5,11,.15)'); grad.addColorStop(1, 'rgba(4,5,11,.96)');
      g.fillStyle = grad; g.fillRect(0, hz, W, H - hz);
      for (i = 0; i < 9; i++) {                                                                 // streaks of light on the water
        var sx = (i * 0.123 + 0.04) % 1 * W, col = i % 2 ? hue.a : hue.b, flick = 0.1 + 0.05 * Math.sin(now / 700 + i * 2.1);
        grad = g.createLinearGradient(0, hz, 0, hz + (H - hz) * 0.8); grad.addColorStop(0, rgba(col, flick * 2.4)); grad.addColorStop(1, rgba(col, 0));
        g.fillStyle = grad; g.fillRect(sx, hz, 3 + (i % 3) * 4, (H - hz) * 0.8);
      }
      g.lineCap = 'round';
      for (i = 0; i < T.length; i++) {
        p = T[i]; p.y += p.v * dt; p.x -= p.v * 0.2 * dt; if (!this.small) this.part(p, 120, 7);
        if (p.y - p.l > H) { p.y = -20 - Math.random() * 100; p.x = Math.random() * W * 1.25 - W * 0.05; }
        g.strokeStyle = rgba(p.pink ? hue.a : [190, 215, 255], p.o); g.lineWidth = p.w;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.l * 0.2, p.y - p.l); g.stroke();
      }
    } else if (this.name === 'nexus') {
      g.fillStyle = '#05060d'; g.fillRect(0, 0, W, H);
      var blobs = [[0.24, 0.3, hue.a, 0.26], [0.78, 0.62, hue.b, 0.22], [0.55, 0.1, hue.b, 0.12]];
      for (i = 0; i < blobs.length; i++) {
        var bx = (blobs[i][0] + 0.05 * Math.sin(now / 9000 + i * 2)) * W, by = (blobs[i][1] + 0.06 * Math.cos(now / 11000 + i)) * H, br = Math.max(W, H) * 0.5;
        grad = g.createRadialGradient(bx, by, 0, bx, by, br); grad.addColorStop(0, rgba(blobs[i][2], blobs[i][3])); grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad; g.fillRect(0, 0, W, H);
      }
      var far = this.small ? 5200 : 21000;
      for (i = 0; i < T.length; i++) {
        p = T[i]; p.x += p.vx * dt; p.y += p.vy * dt; if (!this.small) this.part(p, 150, 1.6);
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20; if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
      }
      g.lineWidth = 1;
      for (i = 0; i < T.length; i++) for (var j = i + 1; j < T.length; j++) {
        var a = T[i], b = T[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
        if (d < far) {
          var nr = 1 - d / far;
          g.strokeStyle = rgba(hue.b, 0.24 * nr); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
          if ((i * 7 + j) % 9 === 0) { var k = ((now / 2400) + a.t) % 1; g.fillStyle = rgba([255, 255, 255], 0.85 * nr); g.beginPath(); g.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 1.5, 0, TAU); g.fill(); }
        }
      }
      for (i = 0; i < T.length; i++) {
        p = T[i]; var tw = 0.5 + 0.3 * Math.sin(now / 900 + p.s * 30);
        g.fillStyle = rgba(p.s < 0.5 ? hue.a : hue.b, tw * 0.16); g.beginPath(); g.arc(p.x, p.y, p.r * 6, 0, TAU); g.fill();
        g.fillStyle = rgba(p.s < 0.5 ? hue.a : hue.b, tw); g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
      }
    } else {
      g.fillStyle = '#030807'; g.fillRect(0, 0, W, H);
      grad = g.createRadialGradient(W * 0.5, H * 0.1, 0, W * 0.5, H * 0.1, Math.max(W, H) * 0.8); grad.addColorStop(0, rgba(hue.a, 0.14)); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      var fs = this.small ? 10 : 14, lh = fs + 4;
      g.font = fs + 'px "JetBrains Mono", Consolas, monospace'; g.textBaseline = 'top';
      for (i = 0; i < T.length; i++) {
        p = T[i]; if (!p.on) continue;
        p.y += p.v * dt;
        if (p.y - p.n * lh > H) { p.y = -40 - Math.random() * 260; p.v = 1.4 + Math.random() * 3.4; p.on = Math.random() < 0.8; }
        for (var s = 0; s < p.n; s++) {
          var y = p.y - s * lh; if (y < -20 || y > H) continue;
          if (!p.g[s] || Math.random() < 0.014) p.g[s] = GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
          var q = { x: p.x, y: y }; if (!this.small) this.part(q, 100, 16);
          g.fillStyle = s === 0 ? 'rgba(225,255,240,.95)' : rgba(s % 5 === 0 ? hue.b : hue.a, 0.62 * (1 - s / p.n));
          g.fillText(p.g[s], q.x, q.y);
        }
      }
      if (Math.random() < 0.04) { var c = T[Math.floor(Math.random() * T.length)]; if (c) c.on = true; }
    }
  };

  var scene = 'tokyo-rain';
  try { var kept = localStorage.getItem('spire-scene'); if (HUES[kept]) scene = kept; } catch (e) {}
  var main = null, minis = [], last = 0, running = false, minisSeen = false;
  var back = document.getElementById('backdrop');
  if (back && back.getContext) {
    main = new Scene(back, scene, false);
    var fit = function () { main.size(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, 1.5)); if (still) main.draw(0, 1); };
    window.addEventListener('resize', fit); fit();
    window.addEventListener('pointermove', function (e) { main.hand.x = e.clientX; main.hand.y = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', function () { main.hand.x = main.hand.y = -9999; });
  }
  var cards = document.querySelectorAll('canvas[data-mini]');
  for (var mi = 0; mi < cards.length; mi++) { var ms = new Scene(cards[mi], cards[mi].getAttribute('data-mini'), true); ms.size(480, 270, 1); ms.draw(0, 1); minis.push(ms); }

  var tick = 0;
  function frame(now) {
    if (!running) return;
    var dt = Math.min(2.5, (now - last) / 16.67 || 1); last = now; tick++;
    if (main) main.draw(now, dt);
    if (minisSeen && tick % 2 === 0) for (var i = 0; i < minis.length; i++) minis[i].draw(now, dt * 2);
    window.requestAnimationFrame(frame);
  }
  function start() { if (still || running) return; running = true; last = performance.now(); window.requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) running = false; else start(); });

  function choose(name, keep) {
    if (!HUES[name]) return;
    scene = name; root.setAttribute('data-scene', name);
    var buttons = document.querySelectorAll('[data-scene-pick]'), i;
    for (i = 0; i < buttons.length; i++) buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-scene-pick') === name));
    var says = document.querySelectorAll('[data-scene-name]');
    for (i = 0; i < says.length; i++) says[i].textContent = NAMES[name];
    if (keep) { try { localStorage.setItem('spire-scene', name); } catch (e) {} }
    if (main) { main.set(name); if (still) main.draw(0, 1); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-scene-pick]');
    if (b) choose(b.getAttribute('data-scene-pick'), true);
  });
  choose(scene, false); start();

  // ---------------------------------------------------------------- the window, drawn
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  // One pass, so a word inside what was already coloured is not coloured again.
  var TOKEN = /(#.*$|--.*$)|(f?"[^"]*")|\b(def|class|if|not|in|raise|return|self|from|import|assert|local|function|end)\b|\b(\d+)\b/g;
  function paint(line) {
    return esc(line).replace(TOKEN, function (all, comment, string, keyword) { return '<span class="' + (comment ? 'c' : string ? 's' : keyword ? 'k' : 'n') + '">' + all + '</span>'; });
  }
  function Win(el) {
    this.log = el.querySelector('.w-log'); this.code = el.querySelector('.w-code'); this.tree = el.querySelector('.w-tree');
    this.path = el.querySelector('.path'); this.proj = el.querySelector('.proj'); this.level = el.querySelector('[data-level]');
  }
  Win.prototype.show = function (file, lines, fresh) {
    var html = '<div class="w-tabs"><span>' + esc(file) + '</span></div><div class="w-lines">';
    for (var i = 0; i < lines.length; i++) html += '<div' + (fresh && fresh.indexOf(i) >= 0 ? ' class="new"' : '') + '><i>' + (i + 1) + '</i><span>' + paint(lines[i]) + '</span></div>';
    this.code.innerHTML = html + '</div>'; this.path.textContent = file;
  };
  Win.prototype.summary = function (html) { this.code.innerHTML = '<div class="w-tabs"><span>what changed</span></div><div class="w-sum">' + html + '</div>'; };
  Win.prototype.files = function (list, touched) {
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var f = list[i], dir = f.charAt(f.length - 1) === '/', deep = f.charAt(0) === ' ';
      html += '<div class="' + (dir ? 'dir' : '') + (deep ? ' in' : '') + (touched && touched.indexOf(f.trim()) >= 0 ? ' touched' : '') + '">' + esc(f.trim()) + '</div>';
    }
    this.tree.innerHTML = html;
  };
  Win.prototype.say = function (kind, html) { var p = document.createElement('p'); p.className = kind; p.innerHTML = html; this.log.appendChild(p); while (this.log.children.length > 12) this.log.removeChild(this.log.firstChild); };
  Win.prototype.clear = function () { this.log.innerHTML = ''; };

  var BEFORE = ['from shop.pricing import discount, line_total, with_tax', '', '', 'class Cart:', '    def __init__(self):', '        self.lines = {}', '        self.coupon_percent = 0'];
  var CART = ['from shop.pricing import discount, line_total, with_tax', '', 'CODES = {"SAVE10": 10}', '', '', 'class Cart:', '    def apply_code(self, code: str):', '        if code not in CODES:', '            raise ValueError(f"unknown discount code: {code!r}")', '        self.apply_coupon(CODES[code])'];
  var TEST = ['def test_save10_takes_ten_percent_off():', '    cart = Cart()', '    cart.add("mug", 1000, 1)', '    cart.apply_code("SAVE10")', '    assert cart.subtotal() == 900', '', 'def test_an_unknown_code_is_refused():', '    cart = Cart()', '    with pytest.raises(ValueError):', '        cart.apply_code("SAVE99")'];
  var SHOP = ['shop/', ' cart.py', ' pricing.py', 'tests/', ' test_cart.py'];
  var GAME = ['src/', ' Client/Grass.luau', ' Client/WorldClient.luau', ' Shared/Config.luau', 'README.md'];
  var ASK = 'Add a discount code SAVE10 that takes 10% off the cart total, with a test for it.';
  var COMPLAINT = 'creating new systems is not making the existing systems less trivial the grass animations and everything else is at this moment utterly terrible';

  // ---- the hero's window: three sessions, in time
  var heroEl = document.getElementById('hero-window');
  if (heroEl) {
    var hw = new Win(heroEl);
    var REELS = {
      feature: { proj: 'shop', steps: [
        [0, function () { hw.files(SHOP); hw.show('shop/cart.py', BEFORE); }],
        [500, function () { hw.say('ask', ASK); }],
        [900, function () { hw.say('tool', '→ <b>project_map</b>'); }],
        [450, function () { hw.say('tool', '→ <b>read_file</b> shop/cart.py'); }],
        [300, function () { hw.say('tool', '→ <b>read_file</b> shop/pricing.py'); }],
        [300, function () { hw.say('tool', '→ <b>read_file</b> tests/test_cart.py'); }],
        [1100, function () { hw.say('tool', '→ <b>edit_file</b> shop/cart.py'); hw.files(SHOP, ['cart.py']); hw.show('shop/cart.py', CART, [2, 3, 6, 7, 8, 9]); }],
        [1300, function () { hw.say('tool', '→ <b>edit_file</b> tests/test_cart.py'); hw.files(SHOP, ['cart.py', 'test_cart.py']); hw.show('tests/test_cart.py', TEST, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); }],
        [1100, function () { hw.say('tool', '→ <b>run_tests</b>'); }],
        [1200, function () { hw.say('ok', '← run_tests ok: 5 passed'); }],
        [800, function () { hw.say('tool', 'changed: shop/cart.py <b>+7</b>, tests/test_cart.py <b>+16</b>'); }]
      ] },
      rework: { proj: 'game', steps: [
        [0, function () { hw.files(GAME); hw.summary('nothing changed yet'); hw.path.textContent = 'src/Client/Grass.luau'; }],
        [500, function () { hw.say('ask', COMPLAINT); }],
        [1000, function () { hw.say('tool', '→ <b>project_map</b>'); }],
        [500, function () { hw.say('tool', '→ <b>read_file</b> Grass.luau, Config.luau, WorldClient.luau'); }],
        [1300, function () { hw.say('tool', '→ <b>plan</b> rewrite Grass.luau: noise-driven wind field + spring response instead of stacked sines'); }],
        [1300, function () { hw.say('tool', '→ <b>write_file</b> src/Client/Grass.luau'); hw.files(GAME, ['Client/Grass.luau']); hw.summary('src/Client/Grass.luau   <b>+45</b> <u>-25</u>'); }],
        [1000, function () { hw.say('tool', '→ <b>edit_file</b> src/Shared/Config.luau'); hw.files(GAME, ['Client/Grass.luau', 'Shared/Config.luau']); hw.summary('src/Client/Grass.luau   <b>+45</b> <u>-25</u><br>src/Shared/Config.luau  <b>+12</b> <u>-8</u>'); }],
        [1200, function () { hw.say('say', 'The grass is rewritten at the core rather than layered again. Every layer was still a pure function of time, so it kept reading as mechanical. Now the wind is a noise field and each blade chases it with a spring.'); }],
        [1500, function () { hw.say('say', 'Nothing was run: no build or Roblox instance here, so the tuning is unchecked.'); }]
      ] },
      refused: { proj: 'game', steps: [
        [0, function () { hw.files(GAME); hw.summary('nothing changed'); hw.path.textContent = 'src/Client/Grass.luau'; }],
        [500, function () { hw.say('ask', COMPLAINT); }],
        [900, function () { hw.say('tool', '→ <b>read_file</b> src/Client/Grass.luau'); }],
        [1100, function () { hw.say('tool', '→ <b>use_tool</b> roblox-studio__list_roblox_studios'); }],
        [1000, function () { hw.say('no', '`roblox-studio__list_roblox_studios` was not run: this session is set to read and change files, but not run commands.'); }],
        [1500, function () { hw.say('no', 'Do the work with the tools that are allowed, or ask the person to raise what this session may do: the control beside the message box in the agent panel.'); }],
        [1600, function () { hw.say('say', 'The tool isn’t available in this session (read and write files only), so I can’t inspect the place. The per-blade fix is correct either way.'); }]
      ] }
    };
    var timer = null, current = 'feature';
    var play = function (name) {
      window.clearTimeout(timer); current = name;
      var reel = REELS[name], i = 0;
      hw.clear(); hw.proj.textContent = reel.proj;
      var picks = document.querySelectorAll('[data-reel]');
      for (var k = 0; k < picks.length; k++) picks[k].setAttribute('aria-pressed', String(picks[k].getAttribute('data-reel') === name));
      if (still) { for (i = 0; i < reel.steps.length; i++) reel.steps[i][1](); return; }
      (function next() {
        if (i >= reel.steps.length) return;
        var step = reel.steps[i++]; timer = window.setTimeout(function () { step[1](); next(); }, step[0]);
      })();
    };
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-reel]'); if (b) play(b.getAttribute('data-reel')); });
    window.setTimeout(function () { play(current); }, still ? 0 : 900);
  }

  // ---- the turn's window: the first session, by scroll
  var turnEl = document.getElementById('turn-window');
  if (turnEl) {
    var tw = new Win(turnEl), stepOf = turnEl.querySelector('.step-of'), shown = -1;
    var LINES = [
      [['ask', ASK]],
      [['tool', '→ <b>project_map</b>'], ['tool', '→ <b>read_file</b> shop/cart.py'], ['tool', '→ <b>read_file</b> shop/pricing.py'], ['tool', '→ <b>read_file</b> tests/test_cart.py']],
      [['tool', '→ <b>edit_file</b> shop/cart.py']],
      [['tool', '→ <b>edit_file</b> tests/test_cart.py'], ['tool', '→ <b>run_tests</b>'], ['ok', '← run_tests ok: 5 passed']],
      [['say', 'SAVE10 takes 10% off the subtotal, before tax. An unknown code is refused with a ValueError.'], ['tool', 'changed: shop/cart.py <b>+7</b>, tests/test_cart.py <b>+16</b>']]
    ];
    var chapter = function (n) {
      if (n === shown) return; shown = n;
      tw.clear();
      for (var c = 0; c <= n; c++) for (var l = 0; l < LINES[c].length; l++) tw.say(LINES[c][l][0], LINES[c][l][1]);
      if (n < 2) { tw.files(SHOP); tw.show('shop/cart.py', BEFORE); }
      else if (n === 2) { tw.files(SHOP, ['cart.py']); tw.show('shop/cart.py', CART, [2, 3, 6, 7, 8, 9]); }
      else if (n === 3) { tw.files(SHOP, ['cart.py', 'test_cart.py']); tw.show('tests/test_cart.py', TEST, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); }
      else { tw.files(SHOP, ['cart.py', 'test_cart.py']); tw.summary('shop/cart.py          <b>+7</b><br>tests/test_cart.py    <b>+16</b><br><br><b>5 passed</b>, run on this machine'); }
      if (stepOf) stepOf.textContent = 'step ' + (n + 1) + ' of 5';
      var items = document.querySelectorAll('[data-chapter]');
      for (var i = 0; i < items.length; i++) items[i].classList.toggle('on', i === n);
    };
    chapter(0);
    var items = document.querySelectorAll('[data-chapter]');
    if ('IntersectionObserver' in window) {
      var mid = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) chapter(Number(entries[i].target.getAttribute('data-chapter')));
      }, { rootMargin: '-42% 0px -42% 0px' });
      for (var ci = 0; ci < items.length; ci++) mid.observe(items[ci]);
    }
  }

  // ---------------------------------------------------------------- scroll: the hero's window levels out, the scene dims
  var stage = document.getElementById('stage'), queued = false;
  function scrolled() {
    queued = false;
    var y = window.scrollY || 0, vh = window.innerHeight || 1;
    var lift = Math.max(0, Math.min(1, y / (vh * 0.55)));
    if (stage && !still) { stage.style.setProperty('--tilt', (16 * (1 - lift)).toFixed(2) + 'deg'); stage.style.setProperty('--scale', (0.94 + 0.06 * lift).toFixed(3)); }
    root.style.setProperty('--veil', (Math.max(0, Math.min(1, (y - vh * 0.5) / vh)) * 0.74).toFixed(3));
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; window.requestAnimationFrame(scrolled); } }, { passive: true });
  scrolled();

  // ---------------------------------------------------------------- arriving, counting
  var FROM = { '95': 9344, '215': 6851, '829': 1723 };
  function count(el) {
    var to = Number(el.getAttribute('data-count')), from = FROM[String(to)] || 0, began = performance.now(), took = 1500;
    (function step(now) {
      var t = Math.min(1, (now - began) / took), eased = 1 - Math.pow(1 - t, 4);
      el.textContent = Math.round(from + (to - from) * eased).toLocaleString('en-US');
      if (t < 1) window.requestAnimationFrame(step);
    })(began);
  }
  var arriving = document.querySelectorAll('.strip, .turn-text h2, .turn-text .soft, .measured h2, .measured .soft, .figures article, .scenes h2, .scene-cards button, .editor h2, .grid article, .control > div, .get');
  if ('IntersectionObserver' in window && !still) {
    var seen = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) {
        var el = entries[i].target; el.classList.add('seen'); seen.unobserve(el);
        var n = el.querySelector && el.querySelector('[data-count]'); if (n) count(n);
        if (el.matches('.scene-cards button')) minisSeen = true;
      }
    }, { threshold: 0.18 });
    for (var ai = 0; ai < arriving.length; ai++) { arriving[ai].classList.add('arrive'); arriving[ai].style.transitionDelay = (ai % 4) * 70 + 'ms'; seen.observe(arriving[ai]); }
  } else { for (var si = 0; si < arriving.length; si++) arriving[si].classList.add('seen'); }

  // ---------------------------------------------------------------- how far it may reach
  var SAYS = [
    'Read, search and answer. Nothing in the project changes.',
    'Edit, move and delete inside the project. Every change shows in a diff. This is where Spire starts.',
    'Build, test and run. Commands can do anything, so this one is yours to switch on.'
  ];
  function reach(n) {
    var tools = document.querySelectorAll('#reach-tools li'), dial = document.querySelectorAll('[data-reach]'), says = document.getElementById('reach-says'), i;
    for (i = 0; i < tools.length; i++) tools[i].classList.toggle('may', Number(tools[i].getAttribute('data-needs')) <= n);
    for (i = 0; i < dial.length; i++) dial[i].setAttribute('aria-pressed', String(Number(dial[i].getAttribute('data-reach')) === n));
    if (says) says.textContent = SAYS[n];
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-reach]'); if (b) reach(Number(b.getAttribute('data-reach'))); });
  reach(1);
})();
