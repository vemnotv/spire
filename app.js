// Spire's website: the loader, the panel a chosen part opens, the sessions replayed, the levels.
// The world itself is world.js. No tracking; nothing is fetched from anywhere but this site.
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];

// ---------------------------------------------------------------- the loader, and the world behind it
const loader = $('#loader'), count = $('#loader-count'), line = $('#loader-line'), bar = $('#loader-bar');
const LINES = ['Your model', 'Your machine', 'Your editor', 'Nothing leaves it'];
let world = null, ready = false, shown = 0;
const loading = import('./world.js').then(m => { world = m; }).catch(() => { document.body.classList.add('no-world'); }).finally(() => { ready = true; });
const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
const began = performance.now();
(function tick(now) {
  // It counts as far as the work has really got: to 90 while the world is fetched, the rest when it is here.
  const cap = ready ? 100 : 90, want = Math.min(cap, (now - began) / 16);
  shown += (want - shown) * 0.12; if (cap === 100 && shown > 99.4) shown = 100;
  const n = Math.round(shown);
  count.textContent = n; bar.style.transform = `scaleX(${shown / 100})`; line.textContent = LINES[Math.min(LINES.length - 1, Math.floor(n / 26))];
  if (n < 100) return requestAnimationFrame(tick);
  Promise.all([loading, fonts]).then(() => setTimeout(() => {
    loader.classList.add('done'); document.body.classList.remove('loading');
    if (world) { world.begin(); hook(); }
    setTimeout(() => loader.remove(), 1300);
  }, 260));
})(began);

// ---------------------------------------------------------------- a part, chosen
function hook() {
  const stage = $('.world'), panel = $('#detail'), name = $('#detail-name'), say = $('#detail-say'), tiles = $('#detail-tiles');
  world.onChoose(key => {
    if (!key) { panel.classList.remove('open'); stage.classList.remove('chosen'); setTimeout(() => { if (!panel.classList.contains('open')) panel.hidden = true; }, 900); return; }
    const part = world.PARTS[key];
    name.textContent = part.name; say.textContent = part.say;
    tiles.innerHTML = ''; part.tiles.forEach(([head, body]) => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = head; li.append(b, body); tiles.append(li); });
    panel.hidden = false; stage.classList.add('chosen'); requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('open')));
  });
  const back = () => world.release();
  $('#detail-close').addEventListener('click', back); $('#detail-back').addEventListener('click', back);
  $('.detail-acts a').addEventListener('click', back);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') back(); });
}

// ---------------------------------------------------------------- the window, drawn
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// One pass, so a word inside what was already coloured is not coloured again.
const TOKEN = /(#.*$|--.*$)|(f?"[^"]*")|\b(def|class|if|not|in|raise|return|self|from|import|assert|with|local|function|end)\b|\b(\d+)\b/g;
const paint = l => esc(l).replace(TOKEN, (all, c, s, k) => `<span class="${c ? 'c' : s ? 's' : k ? 'k' : 'n'}">${all}</span>`);
const el = $('#hero-window');
if (el) {
  const log = $('.w-log', el), code = $('.w-code', el), tree = $('.w-tree', el), path = $('.path', el), proj = $('.proj', el);
  const show = (file, lines, fresh = []) => { code.innerHTML = `<div class="w-tabs"><span>${esc(file)}</span></div><div class="w-lines">` + lines.map((l, i) => `<div${fresh.includes(i) ? ' class="new"' : ''}><i>${i + 1}</i><span>${paint(l)}</span></div>`).join('') + '</div>'; path.textContent = file; };
  const summary = html => { code.innerHTML = `<div class="w-tabs"><span>what changed</span></div><div class="w-sum">${html}</div>`; };
  const files = (list, touched = []) => { tree.innerHTML = list.map(f => `<div class="${f.endsWith('/') ? 'dir' : ''}${f.startsWith(' ') ? ' in' : ''}${touched.includes(f.trim()) ? ' touched' : ''}">${esc(f.trim())}</div>`).join(''); };
  const say = (kind, html) => { const p = document.createElement('p'); p.className = kind; p.innerHTML = html; log.appendChild(p); while (log.children.length > 12) log.removeChild(log.firstChild); };

  const BEFORE = ['from shop.pricing import discount, line_total, with_tax', '', '', 'class Cart:', '    def __init__(self):', '        self.lines = {}', '        self.coupon_percent = 0'];
  const CART = ['from shop.pricing import discount, line_total, with_tax', '', 'CODES = {"SAVE10": 10}', '', '', 'class Cart:', '    def apply_code(self, code: str):', '        if code not in CODES:', '            raise ValueError(f"unknown discount code: {code!r}")', '        self.apply_coupon(CODES[code])'];
  const TEST = ['def test_save10_takes_ten_percent_off():', '    cart = Cart()', '    cart.add("mug", 1000, 1)', '    cart.apply_code("SAVE10")', '    assert cart.subtotal() == 900', '', 'def test_an_unknown_code_is_refused():', '    cart = Cart()', '    with pytest.raises(ValueError):', '        cart.apply_code("SAVE99")'];
  const SHOP = ['shop/', ' cart.py', ' pricing.py', 'tests/', ' test_cart.py'], GAME = ['src/', ' Client/Grass.luau', ' Client/WorldClient.luau', ' Shared/Config.luau', 'README.md'];
  const COMPLAINT = 'creating new systems is not making the existing systems less trivial the grass animations and everything else is at this moment utterly terrible';
  const REELS = {
    feature: { proj: 'shop', steps: [
      [0, () => { files(SHOP); show('shop/cart.py', BEFORE); }],
      [600, () => say('ask', 'Add a discount code SAVE10 that takes 10% off the cart total, with a test for it.')],
      [900, () => say('tool', '→ <b>project_map</b>')], [450, () => say('tool', '→ <b>read_file</b> shop/cart.py')], [300, () => say('tool', '→ <b>read_file</b> shop/pricing.py')], [300, () => say('tool', '→ <b>read_file</b> tests/test_cart.py')],
      [1100, () => { say('tool', '→ <b>edit_file</b> shop/cart.py'); files(SHOP, ['cart.py']); show('shop/cart.py', CART, [2, 3, 6, 7, 8, 9]); }],
      [1500, () => { say('tool', '→ <b>edit_file</b> tests/test_cart.py'); files(SHOP, ['cart.py', 'test_cart.py']); show('tests/test_cart.py', TEST, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); }],
      [1200, () => say('tool', '→ <b>run_tests</b>')], [1200, () => say('ok', '← run_tests ok: 5 passed')],
      [800, () => say('tool', 'changed: shop/cart.py <b>+7</b>, tests/test_cart.py <b>+16</b>')]
    ] },
    rework: { proj: 'game', steps: [
      [0, () => { files(GAME); summary('nothing changed yet'); path.textContent = 'src/Client/Grass.luau'; }],
      [600, () => say('ask', COMPLAINT)], [1000, () => say('tool', '→ <b>project_map</b>')], [500, () => say('tool', '→ <b>read_file</b> Grass.luau, Config.luau, WorldClient.luau')],
      [1300, () => say('tool', '→ <b>plan</b> rewrite Grass.luau: noise-driven wind field + spring response instead of stacked sines')],
      [1300, () => { say('tool', '→ <b>write_file</b> src/Client/Grass.luau'); files(GAME, ['Client/Grass.luau']); summary('src/Client/Grass.luau   <b>+45</b> <u>-25</u>'); }],
      [1000, () => { say('tool', '→ <b>edit_file</b> src/Shared/Config.luau'); files(GAME, ['Client/Grass.luau', 'Shared/Config.luau']); summary('src/Client/Grass.luau   <b>+45</b> <u>-25</u>\nsrc/Shared/Config.luau  <b>+12</b> <u>-8</u>'); }],
      [1200, () => say('say', 'The grass is rewritten at the core rather than layered again. Every layer was still a pure function of time, so it kept reading as mechanical. Now the wind is a noise field and each blade chases it with a spring.')],
      [1500, () => say('say', 'Nothing was run: no build or Roblox instance here, so the tuning is unchecked.')]
    ] },
    refused: { proj: 'game', steps: [
      [0, () => { files(GAME); summary('nothing changed'); path.textContent = 'src/Client/Grass.luau'; }],
      [600, () => say('ask', COMPLAINT)], [900, () => say('tool', '→ <b>read_file</b> src/Client/Grass.luau')], [1100, () => say('tool', '→ <b>use_tool</b> roblox-studio__list_roblox_studios')],
      [1000, () => say('no', '`roblox-studio__list_roblox_studios` was not run: this session is set to read and change files, but not run commands.')],
      [1500, () => say('no', 'Do the work with the tools that are allowed, or ask the person to raise what this session may do: the control beside the message box in the agent panel.')],
      [1600, () => say('say', 'The tool isn’t available in this session (read and write files only), so I can’t inspect the place. The per-blade fix is correct either way.')]
    ] }
  };
  const ORDER = ['feature', 'rework', 'refused']; let timer = 0, picked = false;
  const play = name => {
    clearTimeout(timer); const reel = REELS[name]; let i = 0; log.innerHTML = ''; proj.textContent = reel.proj;
    $$('[data-reel]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.reel === name)));
    (function next() {
      // Left alone, the next session follows; once somebody has chosen, theirs stays.
      if (i >= reel.steps.length) { if (!picked) timer = setTimeout(() => play(ORDER[(ORDER.indexOf(name) + 1) % 3]), 4200); return; }
      const step = reel.steps[i++]; timer = setTimeout(() => { step[1](); next(); }, step[0]);
    })();
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-reel]'); if (b) { picked = true; play(b.dataset.reel); } });
  files(SHOP); show('shop/cart.py', BEFORE);
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); play('feature'); } }, { threshold: 0.3 }).observe(el);
}

// ---------------------------------------------------------------- arriving
const arrive = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); arrive.unobserve(e.target); } }), { threshold: 0.2 });
$$('.giant, .sheet').forEach(n => arrive.observe(n));

// ---------------------------------------------------------------- how far it may reach
const SAYS = ['Read, search and answer. Nothing in the project changes.', 'Edit, move and delete inside the project. Every change shows in a diff. This is where Spire starts.', 'Build, test and run. Commands can do anything, so this one is yours to switch on.'];
const reach = n => { $$('#reach-tools li').forEach(li => li.classList.toggle('may', Number(li.dataset.needs) <= n)); $$('[data-reach]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.reach) === n))); $('#reach-says').textContent = SAYS[n]; };
document.addEventListener('click', e => { const b = e.target.closest('[data-reach]'); if (b) reach(Number(b.dataset.reach)); });
reach(1);

// ---------------------------------------------------------------- the button that follows, once the world is behind
const follow = $('#follow'), last = $('#get');
const onScroll = () => { const y = scrollY, h = innerHeight; follow.classList.toggle('on', y > h * 0.7 && last.getBoundingClientRect().top > h * 0.6); };
addEventListener('scroll', onScroll, { passive: true }); onScroll();
