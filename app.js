// Spire's website: the program's backdrops, drawn live, and its sessions replayed.
// No library, no tracking, nothing fetched.
(function () {
  'use strict';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  // ---- The scene: Nexus, Tokyo Rain or Code Rain, as the program names them.
  var SCENES = {
    'nexus': { a: [124, 106, 255], b: [88, 150, 224] },
    'tokyo-rain': { a: [236, 116, 158], b: [96, 158, 244] },
    'code-rain': { a: [96, 220, 156], b: [60, 170, 190] }
  };
  var scene = 'nexus';
  try { var kept = localStorage.getItem('spire-scene'); if (SCENES[kept]) scene = kept; } catch (e) {}

  var canvas = document.getElementById('backdrop');
  var ctx = canvas && canvas.getContext('2d');
  var W = 0, H = 0, things = [], hand = { x: -9999, y: -9999 }, last = 0, running = false;

  function rgba(c, alpha) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')'; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function size() {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  function seed() {
    things = [];
    var i, area = W * H;
    if (scene === 'nexus') {
      var n = Math.max(28, Math.min(110, Math.round(area / 16000)));
      for (i = 0; i < n; i++) things.push({ x: rand(0, W), y: rand(0, H), vx: rand(-0.08, 0.08), vy: rand(-0.08, 0.08), r: rand(0.8, 2.2), s: Math.random(), t: Math.random() });
    } else if (scene === 'tokyo-rain') {
      var m = Math.max(40, Math.min(220, Math.round(area / 7000)));
      for (i = 0; i < m; i++) things.push({ x: rand(-W * 0.2, W), y: rand(-H, H), l: rand(18, 70), v: rand(5, 13), pink: Math.random() < 0.38, o: rand(0.08, 0.3) });
    } else {
      var cols = Math.ceil(W / 18);
      for (i = 0; i < cols; i++) things.push({ x: i * 18 + 4, y: rand(-H, H), v: rand(1.2, 3.6), n: Math.floor(rand(6, 22)), g: [], on: Math.random() < 0.55 });
    }
  }

  var GLYPHS = '01{}[]()<>=+-*/;:.,_|&!?#$%abcdefxyz';
  function part(p, reach, push) {
    // Whatever falls or drifts parts round the hand, as it does in the program.
    var dx = p.x - hand.x, dy = p.y - hand.y, d2 = dx * dx + dy * dy;
    if (d2 < reach * reach && d2 > 0.01) { var d = Math.sqrt(d2), f = (1 - d / reach) * push; p.x += dx / d * f; p.y += dy / d * f; }
  }

  function draw(now) {
    var dt = Math.min(2.5, (now - last) / 16.67 || 1); last = now;
    var S = SCENES[scene], i, p;
    ctx.clearRect(0, 0, W, H);
    if (scene === 'nexus') {
      for (i = 0; i < things.length; i++) {
        p = things[i]; p.x += p.vx * dt; p.y += p.vy * dt; part(p, 130, 1.4);
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20; if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
      }
      ctx.lineWidth = 1;
      for (i = 0; i < things.length; i++) {
        for (var j = i + 1; j < things.length; j++) {
          var a = things[i], b = things[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
          if (d < 19000) {
            var near = 1 - d / 19000;
            ctx.strokeStyle = rgba(S.b, 0.13 * near); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            // A signal runs along a link now and then.
            if ((i * 7 + j) % 11 === 0) {
              var k = ((now / 2600) + a.t) % 1;
              ctx.fillStyle = rgba(S.a, 0.7 * near); ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 1.4, 0, 6.283); ctx.fill();
            }
          }
        }
      }
      for (i = 0; i < things.length; i++) {
        p = things[i]; var tw = 0.35 + 0.25 * Math.sin(now / 900 + p.s * 30);
        ctx.fillStyle = rgba(p.s < 0.5 ? S.a : S.b, tw); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        ctx.fillStyle = rgba(S.a, tw * 0.12); ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, 6.283); ctx.fill();
      }
    } else if (scene === 'tokyo-rain') {
      ctx.lineCap = 'round';
      for (i = 0; i < things.length; i++) {
        p = things[i]; p.y += p.v * dt; p.x += p.v * 0.22 * dt; part(p, 110, 6);
        if (p.y - p.l > H) { p.y = rand(-120, -20); p.x = rand(-W * 0.2, W); }
        ctx.strokeStyle = rgba(p.pink ? S.a : S.b, p.o); ctx.lineWidth = p.pink ? 1.4 : 1;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.l * 0.22, p.y - p.l); ctx.stroke();
      }
    } else {
      ctx.font = '13px "JetBrains Mono", Consolas, monospace'; ctx.textBaseline = 'top';
      for (i = 0; i < things.length; i++) {
        p = things[i]; if (!p.on) continue;
        p.y += p.v * dt;
        if (p.y - p.n * 17 > H) { p.y = rand(-300, -40); p.v = rand(1.2, 3.6); p.on = Math.random() < 0.7; }
        for (var g = 0; g < p.n; g++) {
          var y = p.y - g * 17; if (y < -20 || y > H) continue;
          if (!p.g[g] || Math.random() < 0.012) p.g[g] = GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
          var q = { x: p.x, y: y }; part(q, 90, 14);
          ctx.fillStyle = g === 0 ? rgba([210, 255, 230], 0.55) : rgba(g % 5 === 0 ? S.b : S.a, 0.32 * (1 - g / p.n));
          ctx.fillText(p.g[g], q.x, q.y);
        }
      }
      if (Math.random() < 0.02) { var c = things[Math.floor(Math.random() * things.length)]; if (c) c.on = true; }
    }
  }

  function frame(now) { if (!running) return; draw(now); window.requestAnimationFrame(frame); }
  function start() {
    if (!ctx) return;
    if (still) { draw(0); return; }               // one quiet picture, and no motion
    if (!running) { running = true; last = performance.now(); window.requestAnimationFrame(frame); }
  }
  function stop() { running = false; }

  function choose(name, keep) {
    if (!SCENES[name]) return;
    scene = name; root.setAttribute('data-scene', name);
    var buttons = document.querySelectorAll('[data-scene-pick]');
    for (var i = 0; i < buttons.length; i++) buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-scene-pick') === name));
    if (keep) { try { localStorage.setItem('spire-scene', name); } catch (e) {} }
    seed(); if (still && ctx) draw(0);
  }

  if (canvas && ctx) {
    window.addEventListener('resize', size);
    window.addEventListener('pointermove', function (e) { hand.x = e.clientX; hand.y = e.clientY; }, { passive: true });
    window.addEventListener('pointerleave', function () { hand.x = hand.y = -9999; });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    size();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-scene-pick]');
    if (b) choose(b.getAttribute('data-scene-pick'), true);
  });
  choose(scene, false);
  start();

  // ---- The replay: what Spire did in three sessions, shortened, as it showed it.
  var stage = document.getElementById('replay');
  if (!stage) return;
  var log = stage.querySelector('.w-log'), code = stage.querySelector('.w-code'), tree = stage.querySelector('.w-tree');
  var path = stage.querySelector('.w-status .path'), proj = stage.querySelector('.proj'), level = stage.querySelector('[data-level]');

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  // One pass, so a word inside what was already coloured is not coloured again.
  var TOKEN = /(#.*$|--.*$)|(f?"[^"]*")|\b(def|class|if|not|in|raise|return|self|from|import|assert|local|function|end)\b|\b(\d+)\b/g;
  function paint(line) {
    return esc(line).replace(TOKEN, function (all, comment, string, keyword, number) {
      return '<span class="' + (comment ? 'c' : string ? 's' : keyword ? 'k' : 'n') + '">' + all + '</span>';
    });
  }
  function show(file, lines, fresh) {
    var html = '<div class="w-tabs"><span class="on">' + esc(file) + '</span></div><div class="w-lines">';
    for (var i = 0; i < lines.length; i++) html += '<div' + (fresh && fresh.indexOf(i) >= 0 ? ' class="new"' : '') + '><i>' + (i + 1) + '</i><span>' + paint(lines[i]) + '</span></div>';
    code.innerHTML = html + '</div>'; path.textContent = file;
  }
  function summary(html) { code.innerHTML = '<div class="w-tabs"><span class="on">what changed</span></div><div class="w-sum">' + html + '</div>'; }
  function files(list, touched) {
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var f = list[i], dir = f.charAt(f.length - 1) === '/', deep = f.charAt(0) === ' ';
      html += '<div class="' + (dir ? 'dir' : '') + (deep ? ' in' : '') + (touched && touched.indexOf(f.trim()) >= 0 ? ' touched' : '') + '">' + esc(f.trim()) + '</div>';
    }
    tree.innerHTML = html;
  }
  function say(kind, html) { var p = document.createElement('p'); p.className = kind; p.innerHTML = html; log.appendChild(p); while (log.children.length > 12) log.removeChild(log.firstChild); }

  var BEFORE = ['from shop.pricing import discount, line_total, with_tax', '', '', 'class Cart:'];
  var CART = ['from shop.pricing import discount, line_total, with_tax', '', 'CODES = {"SAVE10": 10}', '', '', 'class Cart:', '    def apply_code(self, code: str):', '        if code not in CODES:', '            raise ValueError(f"unknown discount code: {code!r}")', '        self.apply_coupon(CODES[code])'];
  var SHOP = ['shop/', ' cart.py', ' pricing.py', 'tests/', ' test_cart.py'];
  var GAME = ['src/', ' Client/Grass.luau', ' Client/WorldClient.luau', ' Shared/Config.luau', 'README.md'];

  var REELS = {
    feature: { proj: 'shop', level: 'Edit files', steps: [
      [0, function () { files(SHOP); show('shop/cart.py (part)', BEFORE); }],
      [500, function () { say('ask', 'Add a discount code SAVE10 that takes 10% off the cart total, with a test for it.'); }],
      [900, function () { say('tool', '→ <b>project_map</b>'); }],
      [500, function () { say('tool', '→ <b>read_file</b> shop/cart.py'); }],
      [300, function () { say('tool', '→ <b>read_file</b> shop/pricing.py'); }],
      [300, function () { say('tool', '→ <b>read_file</b> tests/test_cart.py'); }],
      [1100, function () { say('tool', '→ <b>edit_file</b> shop/cart.py'); files(SHOP, ['cart.py']); show('shop/cart.py (part)', CART, [2, 3, 6, 7, 8, 9]); }],
      [1000, function () { say('tool', '→ <b>edit_file</b> tests/test_cart.py'); files(SHOP, ['cart.py', 'test_cart.py']); }],
      [900, function () { say('tool', '→ <b>run_tests</b>'); }],
      [1200, function () { say('ok', '← run_tests ok: 5 passed'); }],
      [800, function () { say('tool', 'changed:'); say('tool', '&nbsp;&nbsp;shop/cart.py <b>+7</b>'); say('tool', '&nbsp;&nbsp;tests/test_cart.py <b>+16</b>'); }]
    ] },
    rework: { proj: 'game', level: 'Edit files', steps: [
      [0, function () { files(GAME); summary('nothing changed yet'); path.textContent = 'src/Client/Grass.luau'; }],
      [500, function () { say('ask', 'creating new systems is not making the existing systems less trivial the grass animations and everything else is at this moment utterly terrible'); }],
      [1000, function () { say('tool', '→ <b>project_map</b>'); }],
      [500, function () { say('tool', '→ <b>read_file</b> Grass.luau, Config.luau, WorldClient.luau'); }],
      [1300, function () { say('tool', '→ <b>plan</b> rewrite Grass.luau: noise-driven wind field + spring response instead of stacked sines'); }],
      [1300, function () { say('tool', '→ <b>write_file</b> src/Client/Grass.luau'); files(GAME, ['Client/Grass.luau']); summary('src/Client/Grass.luau   <b>+45</b> <u>-25</u>'); }],
      [1000, function () { say('tool', '→ <b>edit_file</b> src/Shared/Config.luau'); files(GAME, ['Client/Grass.luau', 'Shared/Config.luau']); summary('src/Client/Grass.luau   <b>+45</b> <u>-25</u><br>src/Shared/Config.luau  <b>+12</b> <u>-8</u>'); }],
      [1200, function () { say('say', 'The grass is rewritten at the core rather than layered again. Every layer was still a pure function of time, so it kept reading as mechanical. Now the wind is a noise field and each blade chases it with a spring.'); }],
      [1500, function () { say('say', 'Nothing was run: no build or Roblox instance here, so the tuning is unchecked.'); }]
    ] },
    refused: { proj: 'game', level: 'Edit files', steps: [
      [0, function () { files(GAME); summary('nothing changed'); path.textContent = 'src/Client/Grass.luau'; }],
      [500, function () { say('ask', 'creating new systems is not making the existing systems less trivial the grass animations and everything else is at this moment utterly terrible'); }],
      [900, function () { say('tool', '→ <b>read_file</b> src/Client/Grass.luau'); }],
      [1100, function () { say('tool', '→ <b>use_tool</b> roblox-studio__list_roblox_studios'); }],
      [1000, function () { say('no', '`roblox-studio__list_roblox_studios` was not run: this session is set to read and change files, but not run commands.'); }],
      [1500, function () { say('no', 'Do the work with the tools that are allowed, or ask the person to raise what this session may do: the control beside the message box in the agent panel.'); }],
      [1600, function () { say('say', 'The tool isn’t available in this session (read and write files only), so I can’t inspect the place. The per-blade fix is correct either way.'); }]
    ] }
  };

  var timer = null, current = 'feature';
  function play(name) {
    window.clearTimeout(timer); current = name;
    var reel = REELS[name], i = 0;
    log.innerHTML = ''; proj.textContent = reel.proj; level.textContent = reel.level;
    var picks = document.querySelectorAll('[data-reel]');
    for (var k = 0; k < picks.length; k++) picks[k].setAttribute('aria-pressed', String(picks[k].getAttribute('data-reel') === name));
    if (still) { for (i = 0; i < reel.steps.length; i++) reel.steps[i][1](); return; }
    (function next() {
      if (i >= reel.steps.length) return;
      var step = reel.steps[i++]; timer = window.setTimeout(function () { step[1](); next(); }, step[0]);
    })();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-reel]');
    if (b) play(b.getAttribute('data-reel'));
  });
  // Begun when it comes into view, so nobody arrives at the end of it.
  if ('IntersectionObserver' in window && !still) {
    var seen = new IntersectionObserver(function (entries) { if (entries[0].isIntersecting) { seen.disconnect(); play(current); } }, { threshold: 0.35 });
    seen.observe(stage);
  } else { play(current); }
})();
