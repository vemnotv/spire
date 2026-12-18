// Spire's website: "your machine", as a small world. Every part of Spire is a thing in it; click one.
// three.js is served from this site (vendor/); nothing is fetched from anywhere else.
import * as THREE from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const INK = 0x14112b, GROUND = 0x1b1740, IVORY = 0xf4efe4, VIOLET = 0x6d5bff, DARK = 0x0d0b1f, SIGNAL = 0x66f0ff, OK = 0x7dffb0;
const canvas = document.getElementById('world');
const ease = { out: t => 1 - Math.pow(1 - t, 4), back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, io: t => t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2 };

// What each thing is, in the words of the panel that opens for it.
export const PARTS = {
  model: { name: 'The model', at: [-4.5, -4.5], say: 'An open model, running on your own graphics card. Spire reads its template and settings out of the file and shows what fits before it loads anything.', tiles: [['Yours', 'Any GGUF file that llama.cpp can load'], ['Local', 'With a local model, nothing leaves the machine'], ['Or a service', 'Your own key for Anthropic, Google or an OpenAI-compatible server'], ['Fitted', 'It says what a model costs in speed on your card, first']] },
  editor: { name: 'The editor', at: [1, -13], say: 'A whole code editor, not a chat window with files. The agent works with the same tools you do, and you can do all of it yourself.', tiles: [['Language servers', 'Errors, go to definition, rename, as you type'], ['Split panes', 'Multiple cursors, an outline, a list of problems'], ['Diffs', 'Every change the agent makes shows in the gutter'], ['Undo', 'One step takes back everything a turn changed']] },
  terminal: { name: 'The terminal', at: [10, -8], say: 'Terminals inside the window, as many as you open. When you allow it, the agent builds, tests and runs here, on your machine.', tiles: [['Yours first', 'Running commands is a level only you switch on'], ['Seen', 'Each command and what it printed is in the transcript'], ['Refused, with a reason', 'A command past its level is not run, and it is told why'], ['Debugger', 'Breakpoints, stepping and variables beside it']] },
  tests: { name: 'The proof', at: [11, 1], say: 'After an answer, Spire runs your own tests. A failure goes back to the model, not to you; what could not be checked is said just as plainly.', tiles: [['Your suite', 'The project’s own tests, not a guess at them'], ['Held', 'An answer waits while its tests fail'], ['Weighed', 'Tests that pass without checking the change are called out'], ['Honest', '“Nothing was run” is said when nothing was']] },
  gate: { name: 'The gate', at: [6.5, 6], say: 'Every session runs at one of three levels, chosen beside the message box: Look, Edit files, Run commands. Spire never raises its own.', tiles: [['Look', 'Read, search and answer; nothing changes'], ['Edit files', 'Change the project and nothing outside it'], ['Run commands', 'Build, test and run; yours to switch on'], ['Asked, not worked around', 'A model that reaches too far is told to ask you']] },
  tools: { name: 'Tool servers', at: [17, -4.5], say: 'Other programs plug in as tools: Blender and Roblox Studio among them. A server a project brings is named and never started until you add it.', tiles: [['MCP', 'The protocol every agent’s tools speak'], ['Skills', 'A project’s written skills are followed to the letter'], ['Web', 'Search and fetch, off until you turn it on'], ['Yours to judge', 'You say how far each server’s tools may reach']] },
  memory: { name: 'Memory', at: [-11, 5], say: 'What Spire keeps between conversations is plain text in a folder you can read. It is off until you turn it on, and a note you ask for is always kept.', tiles: [['Plain text', 'Notes you can open, edit and delete'], ['Recall', 'Earlier conversations can be searched'], ['Per project', 'What it knows of one project stays with it'], ['Off by default', 'Nothing is written unless you say so']] },
  git: { name: 'Git', at: [-15, -3], say: 'Stage, commit and read history without leaving the window, and have the diff read back to you before it goes in.', tiles: [['Review', 'A second reading of the change, on request'], ['History', 'Who last touched the line you are on'], ['Worktrees', 'Workers get a copy of their own to change'], ['Yours', 'Nothing is committed or pushed for you']] },
  project: { name: 'Your project', at: [-9, -13], say: 'The folder you opened. The agent maps it, reads what matters and names each file as it opens it, so you always know what it has looked at.', tiles: [['Mapped first', 'A map of the project before any file is read'], ['Named', 'Every file read is in the transcript'], ['Inside only', 'It cannot reach outside the folder that is open'], ['As it is', 'Any language, any size; nothing is uploaded']] }
};

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color(GROUND);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200);
const DIR = new THREE.Vector3(1, 0.82, 1).normalize(), RIGHT = new THREE.Vector3(1, 0, -1).normalize();
const look = new THREE.Vector3(0, 0, 0); let zoom = 1, VIEW = 25;

scene.add(new THREE.HemisphereLight(0xfff6e8, 0x2a2360, 1.15));
const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.position.set(-9, 20, 7); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); sun.shadow.bias = -0.0004; sun.shadow.radius = 5;
scene.add(sun);

// ---- materials and small builders
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, ...o });
const M = { ivory: mat(IVORY), violet: mat(VIOLET, { roughness: 0.45 }), dark: mat(DARK, { roughness: 0.5 }), deep: mat(0x2a2466), glow: new THREE.MeshBasicMaterial({ color: SIGNAL }), ok: new THREE.MeshBasicMaterial({ color: OK }), soft: mat(0xcfc8ef) };
function box(w, h, d, m, r = 0.12) { const g = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), m); g.castShadow = true; g.receiveShadow = true; return g; }
function cyl(r, h, m, seg = 40) { const g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); g.castShadow = true; g.receiveShadow = true; return g; }
function put(o, x, y, z) { o.position.set(x, y, z); return o; }
function face(draw, w = 512, h = 320) {       // a screen, drawn: what the thing is showing
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { tex: t, canvas: c, ctx: g, draw };
}
const MONO = '"JetBrains Mono", Consolas, monospace', DISPLAY = '"Bricolage Grotesque", "Segoe UI", sans-serif';

// ---- the ground: one colour, a quiet grid of dots, and the name written on it
{
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#1b1740'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(244,239,228,.13)'; g.beginPath(); g.arc(64, 64, 3.2, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 70); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
}
function written(text, size, color, weight = 800, font = DISPLAY, spacing = 0) {     // words lying on the ground
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = size > 2 ? 400 : 160; spacing *= px / 160;
  g.font = `${weight} ${px}px ${font}`; if (spacing) g.letterSpacing = spacing + 'px';
  const w = Math.ceil(g.measureText(text).width) + 40; c.width = w; c.height = px * 1.3;
  g.font = `${weight} ${px}px ${font}`; if (spacing) g.letterSpacing = spacing + 'px'; g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, 20, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * w / c.height, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02; return m;
}

// ---- the things
let forced = null;                            // the level the page's dial has set the gate to, or none
export function setLevel(n) { forced = n; }
const things = {}, spin = [], tickers = [];
function thing(key, build) { const g = new THREE.Group(); build(g); const [x, z] = PARTS[key].at; g.position.set(x, 0, z); g.userData.key = key; g.userData.home = g.position.clone(); things[key] = g; scene.add(g); return g; }

thing('model', g => {                         // a graphics card, fans turning
  g.add(put(box(5.6, 0.9, 2.3, M.ivory, 0.16), 0, 0.75, 0));
  g.add(put(box(5.3, 0.16, 2.0, M.dark, 0.05), 0, 1.22, 0));
  for (const x of [-1.5, 1.5]) {
    g.add(put(cyl(0.95, 0.1, M.violet), x, 1.3, 0));
    const fan = new THREE.Group(); for (let i = 0; i < 7; i++) { const b = box(0.78, 0.05, 0.2, M.ivory, 0.02); b.position.x = 0.42; b.rotation.y = 0.5; const arm = new THREE.Group(); arm.add(b); arm.rotation.y = i * Math.PI * 2 / 7; fan.add(arm); }
    fan.add(cyl(0.22, 0.12, M.dark)); fan.position.set(x, 1.4, 0); g.add(fan); spin.push([fan, 5]);
  }
  g.add(put(box(0.16, 1.5, 2.3, M.soft, 0.04), -2.9, 0.8, 0));
  g.add(put(box(5.0, 0.12, 0.08, M.glow, 0.02), 0, 0.5, 1.16));
  g.add(put(box(2.4, 0.26, 0.5, M.violet, 0.06), 0.4, 0.16, 0.2));
});
thing('editor', g => {                        // a monitor with code on it
  const scr = face((c, w, h) => {
    c.fillStyle = '#0d0b1f'; c.fillRect(0, 0, w, h);
    const rows = [[0, 150, '#a995ff'], [0, 240, '#f4efe4'], [28, 190, '#66f0ff'], [28, 260, '#f4efe4'], [56, 170, '#7dffb0'], [56, 120, '#f4efe4'], [28, 90, '#a995ff'], [0, 200, '#f4efe4']];
    rows.forEach((r, i) => { if (i === 4 || i === 5) { c.fillStyle = 'rgba(125,255,176,.14)'; c.fillRect(0, 34 + i * 34, w, 28); c.fillStyle = '#7dffb0'; c.fillRect(0, 34 + i * 34, 6, 28); } c.fillStyle = r[2]; c.globalAlpha = .9; c.fillRect(40 + r[0], 42 + i * 34, r[1], 11); c.globalAlpha = 1; });
  });
  const body = box(4.6, 3.0, 0.34, M.ivory, 0.14); body.position.set(0, 2.75, 0); g.add(body);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshBasicMaterial({ map: scr.tex })); s.position.set(0, 2.75, 0.18); g.add(s);
  g.add(put(box(0.5, 1.1, 0.3, M.soft, 0.08), 0, 0.85, -0.1)); g.add(put(box(2.0, 0.2, 1.3, M.ivory, 0.08), 0, 0.12, 0));
  g.add(put(box(3.2, 0.14, 1.0, M.violet, 0.06), 0.2, 0.08, 1.5));
});
thing('terminal', g => {                      // a block with a prompt in it
  const scr = face((c, w, h) => {
    c.fillStyle = '#0d0b1f'; c.fillRect(0, 0, w, h); c.font = `600 44px ${MONO}`; c.fillStyle = '#f4efe4'; c.fillText('$ pytest -q', 34, 80);
    c.fillStyle = '#7dffb0'; c.fillText('5 passed', 34, 150); c.fillStyle = '#f4efe4'; c.fillText('$', 34, 220);
  });
  g.add(put(box(3.6, 2.7, 2.6, M.violet, 0.3), 0, 1.4, 0));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.9), new THREE.MeshBasicMaterial({ map: scr.tex })); s.position.set(0, 1.5, 1.31); g.add(s);
  const cur = box(0.2, 0.3, 0.02, M.glow, 0.01); cur.position.set(-0.86, 0.94, 1.33); g.add(cur); tickers.push(t => { cur.visible = (t * 1.6) % 1 < 0.55; });
  g.add(put(box(3.9, 0.22, 2.9, M.ivory, 0.1), 0, 0.11, 0));
});
thing('tests', g => {                         // three posts that go green, one after the next
  g.add(put(box(4.4, 0.3, 1.8, M.ivory, 0.12), 0, 0.15, 0));
  [-1.4, 0, 1.4].forEach((x, i) => {
    g.add(put(cyl(0.42, 1.5, M.soft), x, 1.05, 0));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.44, 32, 24), new THREE.MeshBasicMaterial({ color: OK })); lamp.position.set(x, 2.0, 0); g.add(lamp);
    tickers.push(t => { const on = ((t * 0.7) % 4) > i + 0.4; lamp.material.color.setHex(on ? OK : 0x3b356e); lamp.scale.setScalar(on ? 1 + 0.06 * Math.sin(t * 6 + i) : 0.86); });
  });
});
thing('gate', g => {                          // a barrier, and three lights for the three levels
  g.add(put(box(0.7, 3.0, 0.7, M.ivory, 0.14), -2.1, 1.5, 0)); g.add(put(box(0.7, 3.0, 0.7, M.ivory, 0.14), 2.1, 1.5, 0));
  const bar = new THREE.Group(); const arm = box(4.0, 0.34, 0.34, M.violet, 0.1); arm.position.x = 2.0; bar.add(arm); bar.position.set(-2.1, 2.2, 0.5); g.add(bar);
  const lamps = [0, 1, 2].map(i => { const l = cyl(0.2, 0.14, new THREE.MeshBasicMaterial({ color: 0x3b356e })); l.rotation.x = Math.PI / 2; l.position.set(2.1, 2.5 - i * 0.6, 0.4); g.add(l); return l; });
  tickers.push(t => { const lvl = forced === null ? Math.floor((t * 0.35) % 3) : forced; lamps.forEach((l, i) => l.material.color.setHex(i <= lvl ? (i === 2 ? 0xffc35c : SIGNAL) : 0x3b356e)); const want = lvl === 2 ? -1.15 : -0.02; bar.rotation.z += (want - bar.rotation.z) * 0.06; });
});
thing('tools', g => {                         // a block of sockets, plugs going in
  g.add(put(box(3.8, 1.5, 2.2, M.ivory, 0.2), 0, 0.75, 0));
  [-1.1, 0, 1.1].forEach((x, i) => {
    g.add(put(box(0.7, 0.5, 0.1, M.dark, 0.05), x, 0.9, 1.11));
    const plug = new THREE.Group(); plug.add(put(box(0.56, 0.38, 0.8, i === 1 ? M.violet : M.soft, 0.08), 0, 0, 0.5)); plug.add(put(box(0.16, 0.16, 1.6, M.dark, 0.05), 0, 0, 1.6)); plug.position.set(x, 0.9, 1.1); g.add(plug);
    tickers.push(t => { plug.position.z = 1.1 + 0.55 * Math.max(0, Math.sin(t * 0.8 + i * 2.1)); });
  });
  g.add(put(box(1.2, 0.12, 0.12, M.glow, 0.03), 0, 1.52, 0.6));
});
thing('memory', g => {                        // a cabinet, a drawer sliding out
  g.add(put(box(2.6, 3.3, 2.2, M.violet, 0.18), 0, 1.65, 0));
  [0, 1, 2].forEach(i => {
    const d = new THREE.Group(); d.add(box(2.2, 0.82, 2.0, M.ivory, 0.08)); d.add(put(box(0.7, 0.14, 0.12, M.dark, 0.04), 0, 0, 1.06)); d.position.set(0, 0.68 + i * 0.98, 0.14); g.add(d);
    tickers.push(t => { d.position.z = 0.14 + 0.8 * Math.max(0, Math.sin(t * 0.6 - i * 1.6)) ** 3; });
  });
});
thing('git', g => {                           // a small tree of commits
  const node = (x, y, z, m) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 24), m); s.position.set(x, y, z); s.castShadow = true; g.add(s); return s; };
  const rod = (a, b) => { const d = new THREE.Vector3().subVectors(b, a), r = cyl(0.11, d.length(), M.soft, 12); r.position.copy(a).addScaledVector(d, 0.5); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); g.add(r); };
  const p = [new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0, 1.8, 0), new THREE.Vector3(0, 3.1, 0), new THREE.Vector3(1.4, 2.6, 0), new THREE.Vector3(1.4, 3.9, 0), new THREE.Vector3(0, 4.4, 0)];
  rod(p[0], p[1]); rod(p[1], p[2]); rod(p[1], p[3]); rod(p[3], p[4]); rod(p[2], p[5]); rod(p[4], p[5]);
  p.forEach((v, i) => node(v.x, v.y, v.z, i === 3 || i === 4 ? M.violet : M.ivory));
  g.add(put(cyl(0.9, 0.18, M.ivory), 0, 0.09, 0));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), M.glow); g.add(tip); tickers.push(t => { const k = (t * 0.35) % 1, a = k < .5 ? p[1] : p[3], b = k < .5 ? p[3] : p[4], u = (k % .5) * 2; tip.position.lerpVectors(a, b, u); });
});
thing('project', g => {                       // a stack of files, the top one lifting
  [0, 1, 2, 3].forEach(i => g.add(put(box(2.9, 0.26, 2.2, i % 2 ? M.soft : M.ivory, 0.06), (i % 2) * 0.16 - 0.08, 0.15 + i * 0.3, (i % 2) * -0.12)));
  const top = new THREE.Group(); top.add(box(2.9, 0.26, 2.2, M.violet, 0.06)); top.add(put(box(1.2, 0.3, 0.5, M.violet, 0.06), -0.8, 0.04, -1.2));
  [0, 1, 2].forEach(i => top.add(put(box(1.9 - i * 0.4, 0.04, 0.12, M.ivory, 0.01), -0.3 - i * 0.2, 0.15, -0.4 + i * 0.4)));
  top.position.set(0, 1.4, 0); g.add(top); tickers.push(t => { top.position.y = 1.5 + 0.28 * Math.sin(t * 1.3); top.rotation.y = 0.12 * Math.sin(t * 0.8); });
});

// ---- the paths between them, and what travels along them
const PATH_Y = 0.03, pathMat = new THREE.MeshBasicMaterial({ color: 0x4a419c });
function strip(a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) + 0.14; const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(dx) > Math.abs(dz) ? len : 0.14, 0.04, Math.abs(dx) > Math.abs(dz) ? 0.14 : len), pathMat); m.position.set((a[0] + b[0]) / 2, PATH_Y, (a[1] + b[1]) / 2); scene.add(m); }
function knot(p) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 24), new THREE.MeshBasicMaterial({ color: 0x8477ff })); m.position.set(p[0], PATH_Y + 0.01, p[1]); scene.add(m); }
const A = k => PARTS[k].at;
// A turn, as it goes: the project is read, the model thinks, the editor changes, the terminal runs, the proof comes back.
const ROUTES = [
  [A('project'), [-4.5, -13], A('model')],
  [A('model'), [1, -4.5], A('editor')],
  [A('editor'), [10, -13], A('terminal')],
  [A('terminal'), [10, 1], A('tests')],
  [A('tests'), [11, 6], A('gate')],
  [A('tests'), [17, 1], A('tools')],
  [[1, -4.5], [1, 1], [10, 1]],
  [A('model'), [-4.5, 5], A('memory')],
  [A('model'), [-15, -4.5], A('git')]
];
ROUTES.forEach(r => { for (let i = 0; i < r.length - 1; i++) strip(r[i], r[i + 1]); r.forEach((p, i) => { if (i > 0 && i < r.length - 1) knot(p); }); });
const pulses = ROUTES.map((r, i) => {
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), new THREE.MeshBasicMaterial({ color: SIGNAL })); const halo = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.22 })); s.add(halo); scene.add(s);
  const segs = []; let total = 0; for (let k = 0; k < r.length - 1; k++) { const l = Math.hypot(r[k + 1][0] - r[k][0], r[k + 1][1] - r[k][1]); segs.push(l); total += l; }
  return { s, r, segs, total, off: i * 0.37, speed: 3.4 };
});

// small things that hover over the ground, as tokens do through a model
const motes = []; const moteGeo = new RoundedBoxGeometry(0.55, 0.16, 0.36, 3, 0.07);
[[4.5, -8.5], [-8, -8], [5.5, 4], [-1, 3.5], [14, -3], [-12, -9], [6, -16], [-8, 1.5], [14, 5], [-2, -9]].forEach((p, i) => {
  const m = new THREE.Mesh(moteGeo, i % 3 === 0 ? M.violet : M.ivory); m.position.set(p[0], 0.9, p[1]); m.castShadow = true; scene.add(m); motes.push([m, i]);
});

// the name, and each thing's label, lying on the ground
let labels = [];
function writeGround() {
  labels.forEach(l => scene.remove(l)); labels = [];
  const name = written('spire', 3.6, '#f4efe4', 800, DISPLAY, -6); name.position.set(5.6, 0.02, -2.2); name.rotation.z = Math.PI / 4; scene.add(name); labels.push(name);
  const drop = { model: 3.3, editor: 2.6, terminal: 3.3, tests: 2.6, gate: 3.0, tools: 3.0, memory: 3.0, git: 2.2, project: 2.9 };
  Object.keys(drop).forEach(k => { const t = written(PARTS[k].name.toUpperCase(), 0.74, 'rgba(244,239,228,.86)', 600, MONO, 8); t.position.set(PARTS[k].at[0] + drop[k], 0.02, PARTS[k].at[1] + drop[k]); t.rotation.z = Math.PI / 4; scene.add(t); labels.push(t); });
}
writeGround(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(writeGround);

// ---- the journey: scrolling goes from thing to thing, as a turn does, and a signal goes with it
export const STOPS = [null, 'project', 'model', 'editor', 'terminal', 'tests', 'gate', null];
const LEGS = {                                 // the way from each stop to the next, along the paths
  1: [A('project'), [-4.5, -13], A('model')],
  2: [A('model'), [1, -4.5], A('editor')],
  3: [A('editor'), [10, -13], A('terminal')],
  4: [A('terminal'), [10, 1], A('tests')],
  5: [A('tests'), [11, 6], A('gate')]
};
let trip = 0;
export function travel(f) { trip = Math.max(0, Math.min(STOPS.length - 1, f)); }
const signal = new THREE.Group();
{ const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const a = new THREE.Mesh(new THREE.SphereGeometry(0.8, 32, 24), new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.4 }));
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 24), new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.12 }));
  const lamp = new THREE.PointLight(SIGNAL, 30, 9); signal.add(core, a, b, lamp); signal.visible = false; scene.add(signal); }
const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.9, 64), new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; scene.add(ring);
function along(leg, u) {                       // a point u of the way along a leg
  let total = 0; const lens = []; for (let i = 0; i < leg.length - 1; i++) { const l = Math.hypot(leg[i + 1][0] - leg[i][0], leg[i + 1][1] - leg[i][1]); lens.push(l); total += l; }
  let d = u * total; for (let i = 0; i < lens.length; i++) { if (d <= lens[i] || i === lens.length - 1) { const k = Math.min(1, d / lens[i]); return [leg[i][0] + (leg[i + 1][0] - leg[i][0]) * k, leg[i][1] + (leg[i + 1][1] - leg[i][1]) * k]; } d -= lens[i]; }
}
const HOME = new THREE.Vector3(-2.4, 0, -2.6);
function pose(i, out) {                        // where the camera looks at a stop, and how close
  const key = STOPS[i], wide = canvas.clientWidth > 900, aspect = canvas.clientWidth / canvas.clientHeight;
  if (!key) { out.t.copy(HOME); out.z = i === 0 ? 1 : 0.86; return out; }
  out.z = wide ? 2.1 : 2.9; out.t.copy(things[key].userData.home).setY(1.2);
  if (wide) out.t.addScaledVector(RIGHT, -(VIEW * aspect / out.z) * 0.2); else out.t.y -= VIEW / out.z * 0.16;
  return out;
}
const pA = { t: new THREE.Vector3(), z: 1 }, pB = { t: new THREE.Vector3(), z: 1 };

// ---- arriving: each thing drops in, one after another
const order = ['project', 'model', 'editor', 'terminal', 'tests', 'gate', 'tools', 'memory', 'git'];
order.forEach(k => { things[k].scale.setScalar(0.0001); });
let born = null;
export function begin() { if (born === null) born = performance.now() / 1000; }

// ---- looking, hovering, choosing
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(-9, -9), want = { x: 0, y: 0 }, have = { x: 0, y: 0 };
let hot = null, chosen = null, focus = 0, dragging = false, lastX = 0, turned = 0;
function keyOf(o) { while (o && !o.userData.key) o = o.parent; return o ? o.userData.key : null; }
function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false);
  const aspect = w / h; VIEW = Math.max(25, 34 / aspect); const hh = VIEW / 2, hw = hh * aspect;
  camera.left = -hw; camera.right = hw; camera.top = hh; camera.bottom = -hh; camera.updateProjectionMatrix();
}
window.addEventListener('resize', fit); fit();
canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1; want.x = ptr.x; want.y = ptr.y; if (dragging && chosen) { turned += (e.clientX - lastX) * 0.012; lastX = e.clientX; } });
canvas.addEventListener('pointerleave', () => { ptr.set(-9, -9); });
canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; });
window.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('click', e => {      // asked of where the click was, so a tap with no hover before it chooses too
  if (chosen) return;
  const r = canvas.getBoundingClientRect(), at = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(at, camera); const hit = ray.intersectObjects(Object.values(things), true)[0]; const k = hit ? keyOf(hit.object) : null; if (k) choose(k);
});
const listeners = [];
export function onChoose(fn) { listeners.push(fn); }
export function choose(key) { chosen = key; turned = 0; listeners.forEach(f => f(key)); canvas.style.cursor = 'grab'; }
export function release() { chosen = null; listeners.forEach(f => f(null)); }

let seen = true;
export function rest(covered) { seen = !covered; }      // the page says when a sheet has covered the world
const clock = new THREE.Clock(); const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(); let active = null;
function frame() {
  requestAnimationFrame(frame);
  if (!seen || document.hidden) { clock.getDelta(); return; }
  const dt = Math.min(0.05, clock.getDelta()), t = performance.now() / 1000;
  // arriving
  if (born !== null && t - born <= 2.5) order.forEach((k, i) => { const u = Math.max(0, Math.min(1, (t - born - 0.25 - i * 0.13) / 0.75)); const g = things[k]; if (k !== chosen && focus < 0.01) { g.scale.setScalar(Math.max(0.0001, ease.back(u))); g.position.y = (1 - ease.out(u)) * 7; } });
  spin.forEach(([o, v]) => { o.rotation.y -= v * dt; });
  tickers.forEach(f => f(t));
  motes.forEach(([m, i]) => { m.position.y = 0.8 + 0.3 * Math.sin(t * 1.2 + i * 1.7); m.rotation.y = t * 0.6 + i; });
  pulses.forEach(p => { let d = ((t * p.speed + p.off * p.total) % (p.total + 4)); if (d > p.total) { p.s.visible = false; return; } p.s.visible = focus < 0.5 && (trip < 0.6 || trip > 6.4); for (let k = 0; k < p.segs.length; k++) { if (d <= p.segs[k]) { const a = p.r[k], b = p.r[k + 1], u = d / p.segs[k]; p.s.position.set(a[0] + (b[0] - a[0]) * u, 0.3, a[1] + (b[1] - a[1]) * u); break; } d -= p.segs[k]; } });
  // hovering
  if (!chosen) { ray.setFromCamera(ptr, camera); const hit = ray.intersectObjects(Object.values(things), true)[0]; const k = hit ? keyOf(hit.object) : null; if (k !== hot) { hot = k; canvas.style.cursor = k ? 'pointer' : ''; } }
  // one thing chosen: it comes forward, the rest stand down
  focus += ((chosen ? 1 : 0) - focus) * Math.min(1, dt * 5);
  Object.keys(things).forEach(k => {
    const g = things[k], mine = k === chosen;
    if (focus > 0.01 || mine) { const s = mine ? 1 : Math.max(0.0001, 1 - ease.io(Math.min(1, focus * 1.3))); if (born !== null && t - born > 2.5) g.scale.setScalar(s); }
    const lift = ((k === hot || k === active) && !chosen) ? 0.5 : 0; if (born !== null && t - born > 2.5) g.position.y += (lift - g.position.y) * Math.min(1, dt * 9);
    if (mine) g.rotation.y += dt * 0.35 + turned, turned = 0;
  });
  labels.forEach(l => { l.material.opacity = 1 - focus; });
  // the camera: drifts with the pointer; goes to the chosen thing and holds it left of centre
  have.x += (want.x - have.x) * 0.04; have.y += (want.y - have.y) * 0.04;
  const target = tmp.copy(HOME); let z = 1;
  if (chosen) { const g = things[chosen]; z = 2.7; const wide = canvas.clientWidth > 900; target.copy(g.userData.home).setY(1.6).addScaledVector(RIGHT, wide ? (VIEW * (canvas.clientWidth / canvas.clientHeight) / z) * 0.23 : 0); if (!wide) target.y -= VIEW / z * 0.2; }
  else {
    const i = Math.min(STOPS.length - 2, Math.floor(trip)), frac = trip - i, u = ease.io(Math.max(0, Math.min(1, (frac - 0.22) / 0.62)));
    pose(i, pA); pose(i + 1, pB); target.lerpVectors(pA.t, pB.t, u); z = pA.z + (pB.z - pA.z) * u;
    target.addScaledVector(RIGHT, have.x * 0.7 / z).add(tmp2.set(have.y * 0.4 / z, 0, have.y * 0.4 / z));
    // the signal: at the stop while the camera rests there, on its way while the camera moves
    const on = trip > 0.6 && trip < 6.4; signal.visible = on && focus < 0.5;
    if (on) { const leg = LEGS[Math.max(1, Math.min(5, i))], k = i < 1 ? 0 : i > 5 ? 1 : u, at = along(leg, k); signal.position.set(at[0], 0.75 + 0.12 * Math.sin(t * 3), at[1]); const moving = Math.sin(Math.PI * k); signal.scale.setScalar(0.5 + 0.6 * moving + 0.05 * Math.sin(t * 5)); }
    const near = Math.round(trip), key = STOPS[near], rest = 1 - Math.min(1, Math.abs(trip - near) * 3.2);
    if (key) { ring.position.x = things[key].userData.home.x; ring.position.z = things[key].userData.home.z; ring.material.opacity = 0.75 * rest * (1 - focus); ring.scale.setScalar(1 + 0.12 * ((t * 0.7) % 1)); active = rest > 0.5 ? key : null; } else { ring.material.opacity = 0; active = null; }
  }
  look.lerp(target, Math.min(1, dt * 4)); zoom += (z - zoom) * Math.min(1, dt * 4);
  camera.zoom = zoom; camera.position.copy(look).addScaledVector(DIR, 60); camera.lookAt(look); camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
frame();
