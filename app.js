// Spire's website: the loader, the panel a chosen part opens, and a turn followed through the world as the page scrolls.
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
    onScroll();
    setTimeout(() => loader.remove(), 1300);
  }, 260));
})(began);

// ---------------------------------------------------------------- a part, chosen
let chosenAt = null;
function hook() {
  const panel = $('#detail'), name = $('#detail-name'), say = $('#detail-say'), tiles = $('#detail-tiles');
  world.onChoose(key => {
    if (!key) { chosenAt = null; panel.classList.remove('open'); document.body.classList.remove('chosen'); setTimeout(() => { if (!panel.classList.contains('open')) panel.hidden = true; }, 900); return; }
    const part = world.PARTS[key];
    name.textContent = part.name; say.textContent = part.say;
    tiles.innerHTML = ''; part.tiles.forEach(([head, body]) => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = head; li.append(b, body); tiles.append(li); });
    chosenAt = scrollY; panel.hidden = false; document.body.classList.add('chosen'); requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('open')));
  });
  // what is under the pointer, named beside it: so it is plain that the thing can be opened
  const tip = $('#tip'); let over = null;
  world.onHover(key => { over = key; tip.textContent = key ? world.PARTS[key].name : ''; tip.classList.toggle('on', !!key); });
  addEventListener('pointermove', e => { if (over) tip.style.transform = `translate(${e.clientX + 16}px,${e.clientY + 18}px)`; }, { passive: true });
  world.onChoose(key => { if (key) tip.classList.remove('on'); });
  const back = () => world.release();
  $('#detail-close').addEventListener('click', back); $('#detail-back').addEventListener('click', back);
  $('.detail-acts a').addEventListener('click', back);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') back(); });
}

// ---------------------------------------------------------------- what happens at each stop, played while the page is there
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// One pass, so a word inside what was already coloured is not coloured again.
const TOKEN = /(#.*$)|(f?"[^"]*")|\b(def|class|if|not|in|raise|return|self|from|import|assert|with)\b|\b(\d+)\b/g;
const paint = l => esc(l).replace(TOKEN, (all, c, s, k) => `<span class="${c ? 'c' : s ? 's' : k ? 'k' : 'n'}">${all}</span>`);
const ASK = 'Add a discount code SAVE10 that takes 10% off the cart total, with a test for it.';
const CART = ['CODES = {"SAVE10": 10}', '', 'class Cart:', '    def apply_code(self, code: str):', '        if code not in CODES:', '            raise ValueError(f"unknown discount code: {code!r}")', '        self.apply_coupon(CODES[code])'];
const TOOLS = [['read_file', 0], ['search', 0], ['project_map', 0], ['find_references', 0], ['edit_file', 1], ['write_file', 1], ['move_file', 1], ['rename_symbol', 1], ['run_tests', 2], ['run_command', 2], ['preview', 2], ['tool servers', 2]];
const LEVELS = ['Look: read, search and answer. Nothing in the project changes.', 'Edit files: change the project, and nothing outside it. Spire starts here.', 'Run commands: build, test and run. Yours to switch on.'];
const REFUSED = '`roblox-studio__list_roblox_studios` was not run: this session is set to read and change files, but not run commands.';
const demos = {}; $$('.demo').forEach(d => { demos[d.dataset.demo] = d; });
const add = (d, cls, html, keep = 7) => { const p = document.createElement('p'); p.className = cls; p.innerHTML = html; d.appendChild(p); const rows = [...d.children].filter(c => !c.classList.contains('tabname')); while (rows.length > keep) d.removeChild(rows.shift()); return p; };
// Each is a list of [wait before, what to do]; a step may return more waiting (typing takes as long as its words).
const PLAYS = {
  ask: d => [
    [200, () => { const p = add(d, 'typing', ''); let i = 0; const t = setInterval(() => { p.textContent = ASK.slice(0, ++i); if (i >= ASK.length) clearInterval(t); }, 28); timers.push(t); return ASK.length * 28 + 500; }],
    [0, () => { d.innerHTML = ''; add(d, 'ask', esc(ASK)); }],
    [700, () => add(d, 'tool', '→ <b>project_map</b>')],
    [500, () => add(d, 'file lit', 'shop/cart.py')], [220, () => add(d, 'file lit', 'shop/pricing.py')], [220, () => add(d, 'file lit', 'tests/test_cart.py')]
  ],
  think: d => [
    [200, () => add(d, 'from', 'model: 35B, local · sent off this machine: nothing')],
    [700, () => add(d, 'tool', '→ <b>read_file</b> shop/cart.py')], [600, () => add(d, 'tool', '→ <b>read_file</b> shop/pricing.py')], [600, () => add(d, 'tool', '→ <b>read_file</b> tests/test_cart.py')]
  ],
  write: d => [[100, () => { add(d, 'tabname', 'shop/cart.py'); add(d, 'tool', '→ <b>edit_file</b> shop/cart.py'); }],
    ...CART.map((l, i) => [i ? 330 : 700, () => add(d, 'line', `<i>${i + 3}</i><span>${paint(l)}</span>`, 6)])],
  run: d => [
    [200, () => add(d, 'from', 'level: Run commands, switched on by you')],
    [600, () => add(d, 'tool', '→ <b>edit_file</b> tests/test_cart.py')],
    [800, () => add(d, 'tool run', '→ <b>run_tests</b><i></i>')],
    [2200, () => { const r = $('.run', d); if (r) r.classList.remove('run'), r.querySelector('i').remove(); add(d, 'ok', '← run_tests ok: 5 passed'); }]
  ],
  prove: d => [
    [200, () => add(d, 'from', 'this session')],
    [400, () => add(d, 'sum', '<span>shop/cart.py</span><b>+7</b>')], [300, () => add(d, 'sum', '<span>tests/test_cart.py</span><b>+16</b>')],
    [500, () => add(d, 'ok', '← run_tests ok: 5 passed')],
    [3200, () => { d.innerHTML = ''; add(d, 'from', 'another session, where nothing could be run'); }],
    [500, () => add(d, 'sum', '<span>src/Client/Grass.luau</span><b>+45 -25</b>')],
    [600, () => add(d, 'no', 'Nothing was run: no build or Roblox instance here, so the tuning is unchecked.')]
  ]
};
let timers = [], playing = null, level = 1, picked = false;
const stopAll = () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; };
function play(name) {
  stopAll(); playing = name; if (!name) return;
  const d = demos[name];
  if (name === 'allow') { if (!picked) { let n = level; timers.push(setInterval(() => { if (!picked) reach(n = (n + 1) % 3); }, 3200)); } return; }
  d.innerHTML = ''; const steps = PLAYS[name](d); let i = 0;
  (function next() {
    if (i >= steps.length) { timers.push(setTimeout(() => play(name), 4200)); return; }       // it goes round again while the page stays
    const [wait, act] = steps[i++]; timers.push(setTimeout(() => { const more = act(); timers.push(setTimeout(next, typeof more === 'number' ? more : 0)); }, wait));
  })();
}
// how far it may reach: the card's buttons, the list in it, and the lamps on the gate in the world
const allow = demos.allow;
allow.innerHTML = `<p class="chips">${TOOLS.map(([n, l]) => `<span data-needs="${l}">${n}</span>`).join('')}</p><p class="say wrap-ok" id="reach-says"></p><p class="no" id="reach-no"></p>`;
function reach(n) {
  level = n; $$('span', allow).forEach(c => c.classList.toggle('may', Number(c.dataset.needs) <= n));
  $$('[data-reach]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.reach) === n)));
  $('#reach-says').textContent = LEVELS[n]; $('#reach-no').textContent = n === 1 ? REFUSED : n === 0 ? 'A change asked for here is not made; the model is told to ask you.' : '';
  if (world) world.setLevel(playing === 'allow' ? n : null);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-reach]'); if (b) { picked = true; stopAll(); reach(Number(b.dataset.reach)); } });
reach(1);

// ---------------------------------------------------------------- the page's scroll is the camera's journey
const trip = $('#turn'), pin = $('.trip-pin'), cards = $$('.card'), rail = $('#rail'), dots = $$('a', rail), last = $('#get'), giant = $('.giant');
const ORDER = ['ask', 'think', 'write', 'run', 'prove', 'allow'];
let at = -1;
function onScroll() {
  const y = scrollY, H = pin.clientHeight, top = trip.offsetTop, f = y <= top ? y / top : 1 + (y - top) / H;
  const now = f < 0.5 ? 0 : Math.min(6, Math.round(f)), cover = last.getBoundingClientRect().top;
  if (world) { world.travel(Math.min(6, f)); world.rest(cover <= 0); if (chosenAt !== null && Math.abs(y - chosenAt) > 90) world.release(); }
  document.body.classList.toggle('away', f > 0.25);
  if (now !== at) {
    at = now; cards.forEach((c, i) => { c.classList.toggle('on', i + 1 === now); c.classList.toggle('past', i + 1 < now); });
    play(now ? ORDER[now - 1] : null); if (world) world.setLevel(now === 6 ? level : null);
  }
  rail.classList.toggle('on', f >= 0.5 && cover > H * 0.75);
  dots.forEach((a, i) => a.style.setProperty('--f', Math.max(0, Math.min(1, f - i)).toFixed(3)));
  if (cover < H * 0.55) giant.classList.add('seen');
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
