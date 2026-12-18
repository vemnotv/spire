// Spire's website. No library, no tracking, nothing fetched.
// The spire is drawn live by a shader; the sessions replayed are real ones; the three scenes are the program's own.
(function () {
  'use strict';
  var TAU = 6.2832;

  // ================================================================ the spire, drawn live
  var FRAG = [
    'precision highp float;',
    'uniform vec2 r; uniform float t; uniform vec2 m; uniform vec2 off; uniform float sc; uniform float zoom;',
    'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float hexPrism(vec3 p,float w,float h){vec3 q=abs(p);return max(max(q.x*0.8660254+q.z*0.5,q.z)-w,q.y-h);}',
    'float octa(vec3 p,float s){p=abs(p);return (p.x+p.y+p.z-s)*0.57735;}',
    'float spire(vec3 p){',
    '  float k=clamp((p.y+1.7)/3.9,0.,1.);',
    '  float w=mix(0.47,0.0,pow(k,0.82));',
    '  vec3 q=p; q.xz*=rot(p.y*0.55+t*0.12);',
    '  vec3 q2=p; q2.xz*=rot(-p.y*0.42+0.5+t*0.12);',
    '  float a=hexPrism(q-vec3(0.,0.25,0.),w,1.95);',
    '  float b=hexPrism(q2-vec3(0.,0.25,0.),w*1.07+0.012,1.95);',
    '  return max(a,b)*0.55;',
    '}',
    'vec2 map(vec3 p){',
    '  float d=spire(p); float id=0.;',
    '  for(int i=0;i<5;i++){',
    '    float fi=float(i); float a=t*(0.16+0.035*fi)+fi*1.2566; float rad=1.15+0.2*fi;',
    '    vec3 c=vec3(cos(a)*rad,-0.7+0.6*fi+0.15*sin(t*0.5+fi*2.),sin(a)*rad);',
    '    vec3 q=p-c; q.xy*=rot(t*0.4+fi); q.yz*=rot(t*0.3+fi*2.);',
    '    float o=octa(q,0.06+0.018*fi);',
    '    if(o<d){d=o;id=1.;}',
    '  }',
    '  return vec2(d,id);',
    '}',
    'vec3 normal(vec3 p){vec2 e=vec2(0.0016,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}',
    'vec3 sky(vec3 d){',
    '  float a=pow(max(dot(d,normalize(vec3(-0.6,0.5,0.6))),0.),6.);',
    '  float b=pow(max(dot(d,normalize(vec3(0.8,0.25,-0.3))),0.),10.);',
    '  float c=pow(max(d.y,0.),3.);',
    '  return vec3(0.56,0.72,1.0)*a*2.1+vec3(0.74,0.62,1.0)*b*1.5+vec3(0.25,0.35,0.6)*c*0.5;',
    '}',
    'vec4 march(vec3 ro,vec3 rd,int steps){',
    '  float d=0.; float glow=0.; float id=0.; bool hit=false;',
    '  for(int i=0;i<80;i++){',
    '    if(i>=steps)break;',
    '    vec2 h=map(ro+rd*d);',
    '    glow+=0.0045/(0.02+h.x*h.x*14.0);',
    '    if(h.x<0.0016){hit=true;id=h.y;break;}',
    '    d+=h.x; if(d>15.)break;',
    '  }',
    '  vec3 col=vec3(0.);',
    '  if(hit){',
    '    vec3 p=ro+rd*d; vec3 n=normal(p);',
    '    float fr=pow(1.-max(dot(n,-rd),0.),3.);',
    '    vec3 inner=vec3(0.07,0.12,0.26)*(0.3+0.7*smoothstep(-1.7,2.2,p.y));',
    '    col=inner*0.6+sky(reflect(rd,n))*(0.3+fr*1.7)+vec3(0.6,0.76,1.)*fr*0.3;',
    '    if(id>0.5)col*=0.85;',
    '  }',
    '  col+=vec3(0.42,0.6,1.0)*glow*0.075;',
    '  return vec4(col,hit?d:-1.);',
    '}',
    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy-0.5*r)/r.y-off;',
    '  float ang=m.x*0.7+t*0.05;',
    '  vec3 ro=vec3(sin(ang)*6.4,0.3+m.y*0.7+sc*1.6,cos(ang)*6.4);',
    '  vec3 ta=vec3(0.,0.25+sc*0.5,0.);',
    '  vec3 f=normalize(ta-ro); vec3 s=normalize(cross(f,vec3(0.,1.,0.))); vec3 u=cross(s,f);',
    '  vec3 rd=normalize(f*zoom+s*uv.x+u*uv.y);',
    '  vec4 c=march(ro,rd,80); vec3 col=c.rgb;',
    '  float tp=(-1.7-ro.y)/rd.y;',
    '  if(rd.y<0.&&tp>0.&&(c.a<0.||tp<c.a)){',
    '    vec3 fp=ro+rd*tp; float far=length(fp.xz);',
    '    vec4 rc=march(fp+vec3(0.,0.003,0.),reflect(rd,vec3(0.,1.,0.)),44);',
    '    float ring=exp(-abs(far-1.0-0.2*sin(t*0.6))*7.)+0.5*exp(-abs(far-1.9-0.2*sin(t*0.45+1.))*6.);',
    '    col=rc.rgb*0.5*exp(-far*0.3)+vec3(0.3,0.46,0.9)*(0.07*exp(-far*0.8)+0.035*ring*exp(-far*0.25));',
    '  } else if(c.a<0.){',
    '    vec2 g=floor(gl_FragCoord.xy/2.); float h=hash(g);',
    '    col+=vec3(0.75,0.85,1.)*step(0.9988,h)*(0.25+0.75*hash(g+1.))*(0.55+0.45*sin(t*1.4+h*90.));',
    '  }',
    '  col=col/(1.+col*0.55);',
    '  col+=(hash(gl_FragCoord.xy+fract(t))-0.5)*0.014;',
    '  gl_FragColor=vec4(max(col,0.),1.);',
    '}'
  ].join('\n');

  (function spire() {
    var canvas = document.getElementById('spire'); if (!canvas) return;
    var gl = null; try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch (e) {}
    if (!gl) { canvas.style.background = 'radial-gradient(40% 60% at 72% 55%, rgba(143,184,255,.22), transparent 70%)'; return; }
    function shader(kind, src) { var s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = shader(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'), fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['r', 't', 'm', 'off', 'sc', 'zoom'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    var W = 1, H = 1, want = { x: 0, y: 0 }, have = { x: 0, y: 0 }, seen = true, began = performance.now(), slow = 0, quick = 0, scale = 0.3;
    function fit() {
      var w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 1.5) * scale;
      var most = 1500000, k = Math.min(1, Math.sqrt(most / (w * h * dpr * dpr)));
      W = Math.max(2, Math.round(w * dpr * k)); H = Math.max(2, Math.round(h * dpr * k));
      canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H);
      var wide = w > 1000, aspect = w / h;
      gl.uniform2f(U.r, W, H);
      gl.uniform2f(U.off, wide ? 0.25 * aspect : 0, wide ? -0.02 : 0.27);
      gl.uniform1f(U.zoom, wide ? 1.3 : 0.72);
    }
    window.addEventListener('resize', fit); fit();
    window.addEventListener('pointermove', function (e) { want.x = e.clientX / window.innerWidth - 0.5; want.y = e.clientY / window.innerHeight - 0.5; }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(canvas);
    var last = performance.now();
    (function frame(now) {
      window.requestAnimationFrame(frame);
      if (!seen || document.hidden) { last = now; return; }
      // Begun small and given more pixels while the machine keeps up; fewer again if it stops keeping up.
      var took = now - last; last = now;
      if (took < 24) { quick++; slow = 0; if (quick > 10 && scale < 1) { scale = Math.min(1, scale * 1.6); quick = 0; fit(); } }
      else if (took > 55) { slow++; quick = 0; if (slow > 20 && scale > 0.3) { scale = Math.max(0.3, scale * 0.7); slow = 0; fit(); } }
      else { quick = 0; slow = 0; }
      have.x += (want.x - have.x) * 0.045; have.y += (want.y - have.y) * 0.045;
      gl.uniform1f(U.t, (now - began) / 1000);
      gl.uniform2f(U.m, have.x, have.y);
      gl.uniform1f(U.sc, Math.min(1, (window.scrollY || 0) / (window.innerHeight || 1)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    })(last);
  })();

  // ================================================================ the program's three scenes, small
  var HUES = { 'tokyo-rain': { a: [255, 79, 163], b: [79, 216, 255] }, 'nexus': { a: [157, 134, 255], b: [90, 168, 255] }, 'code-rain': { a: [77, 255, 166], b: [53, 214, 230] } };
  function rgba(c, alpha) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')'; }
  function seeded(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var GLYPHS = '01{}[]()<>=+-*/;:.,_|&!?#$%abcdefxyz';

  function skyline(W, H, horizon, depth, hue, rnd) {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d'), x = -10, shade = [8 + depth * 9, 9 + depth * 10, 22 + depth * 22], scale = 1 - depth * 0.28;
    while (x < W + 20) {
      var w = (14 + rnd() * 34) * scale, h = (H * (0.14 + rnd() * 0.34)) * (1 - depth * 0.4) + 10, top = horizon - h;
      g.fillStyle = 'rgb(' + shade[0] + ',' + shade[1] + ',' + shade[2] + ')'; g.fillRect(x, top, w, h + 2);
      var step = 4 * scale + 1.5, cols = Math.floor((w - 3) / step), rows = Math.floor((h - 4) / (step * 1.25));
      for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) if (rnd() < 0.2 - depth * 0.05) {
        var lit = rnd() < 0.55 ? [255, 214, 150] : (rnd() < 0.5 ? hue.a : hue.b);
        g.fillStyle = rgba(lit, (0.25 + rnd() * 0.5) * (1 - depth * 0.4)); g.fillRect(x + 2 + q * step, top + 3 + r * step * 1.25, step * 0.5, step * 0.6);
      }
      if (depth < 2 && rnd() < 0.28 && h > 50) { var col = rnd() < 0.5 ? hue.a : hue.b; g.shadowColor = rgba(col, 1); g.shadowBlur = 12; g.fillStyle = rgba(col, 0.95); g.fillRect(x + (rnd() < 0.5 ? 1 : w - 4), top + 8 + rnd() * h * 0.3, 3, (16 + rnd() * 30) * scale); g.shadowBlur = 0; }
      x += w + rnd() * 3;
    }
    return c;
  }
  function Scene(canvas, name) {
    this.g = canvas.getContext('2d'); this.name = name; this.W = canvas.width; this.H = canvas.height; this.T = []; this.layers = []; this.seen = false;
    var W = this.W, H = this.H, i, rnd = seeded(7), hue = HUES[name];
    if (name === 'tokyo-rain') {
      this.horizon = H * 0.72;
      for (i = 2; i >= 0; i--) this.layers.push(skyline(W, H, this.horizon, i, hue, rnd));
      for (i = 0; i < 70; i++) { var near = Math.random(); this.T.push({ x: Math.random() * W * 1.2, y: Math.random() * H, l: 8 + near * 30, v: 4 + near * 8, o: 0.08 + near * 0.3, pink: Math.random() < 0.3 }); }
    } else if (name === 'nexus') {
      for (i = 0; i < 26; i++) this.T.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25, r: 0.8 + Math.random() * 1.8, s: Math.random(), t: Math.random() });
    } else {
      for (i = 0; i < Math.ceil(W / 13); i++) this.T.push({ x: i * 13 + 3, y: Math.random() * H * 2 - H, v: 1.2 + Math.random() * 2.8, n: Math.floor(8 + Math.random() * 16), g: [], on: Math.random() < 0.7 });
    }
  }
  Scene.prototype.draw = function (now, dt) {
    var g = this.g, W = this.W, H = this.H, hue = HUES[this.name], T = this.T, i, p, grad;
    if (this.name === 'tokyo-rain') {
      var hz = this.horizon;
      grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#04050d'); grad.addColorStop(0.45, '#0c0b24'); grad.addColorStop(0.7, '#3a1244'); grad.addColorStop(0.73, '#12081f'); grad.addColorStop(1, '#04050b');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      for (i = 0; i < this.layers.length; i++) g.drawImage(this.layers[i], 0, 0);
      g.save(); g.beginPath(); g.rect(0, hz, W, H - hz); g.clip(); g.globalAlpha = 0.3; g.translate(0, hz * 2); g.scale(1, -1);
      for (i = 0; i < this.layers.length; i++) g.drawImage(this.layers[i], 0, 0);
      g.restore();
      grad = g.createLinearGradient(0, hz, 0, H); grad.addColorStop(0, 'rgba(4,5,11,.2)'); grad.addColorStop(1, 'rgba(4,5,11,.95)'); g.fillStyle = grad; g.fillRect(0, hz, W, H - hz);
      g.lineCap = 'round'; g.lineWidth = 1;
      for (i = 0; i < T.length; i++) {
        p = T[i]; p.y += p.v * dt; p.x -= p.v * 0.2 * dt;
        if (p.y - p.l > H) { p.y = -10 - Math.random() * 60; p.x = Math.random() * W * 1.2; }
        g.strokeStyle = rgba(p.pink ? hue.a : [190, 215, 255], p.o); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.l * 0.2, p.y - p.l); g.stroke();
      }
    } else if (this.name === 'nexus') {
      g.fillStyle = '#05060d'; g.fillRect(0, 0, W, H);
      var blobs = [[0.25, 0.3, hue.a, 0.3], [0.78, 0.65, hue.b, 0.26]];
      for (i = 0; i < blobs.length; i++) { var bx = (blobs[i][0] + 0.05 * Math.sin(now / 9000 + i * 2)) * W, by = (blobs[i][1] + 0.06 * Math.cos(now / 11000 + i)) * H; grad = g.createRadialGradient(bx, by, 0, bx, by, W * 0.5); grad.addColorStop(0, rgba(blobs[i][2], blobs[i][3])); grad.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = grad; g.fillRect(0, 0, W, H); }
      for (i = 0; i < T.length; i++) { p = T[i]; p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10; if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10; }
      g.lineWidth = 1;
      for (i = 0; i < T.length; i++) for (var j = i + 1; j < T.length; j++) {
        var a = T[i], b = T[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
        if (d < 9000) { var nr = 1 - d / 9000; g.strokeStyle = rgba(hue.b, 0.4 * nr); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
          if ((i * 7 + j) % 5 === 0) { var k = ((now / 2400) + a.t) % 1; g.fillStyle = 'rgba(255,255,255,' + 0.9 * nr + ')'; g.beginPath(); g.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 1.4, 0, TAU); g.fill(); } }
      }
      for (i = 0; i < T.length; i++) { p = T[i]; var tw = 0.55 + 0.3 * Math.sin(now / 900 + p.s * 30); g.fillStyle = rgba(p.s < 0.5 ? hue.a : hue.b, tw * 0.18); g.beginPath(); g.arc(p.x, p.y, p.r * 5, 0, TAU); g.fill(); g.fillStyle = rgba(p.s < 0.5 ? hue.a : hue.b, tw); g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
    } else {
      g.fillStyle = '#030807'; g.fillRect(0, 0, W, H);
      g.font = '10px "JetBrains Mono", Consolas, monospace'; g.textBaseline = 'top';
      for (i = 0; i < T.length; i++) {
        p = T[i]; if (!p.on) continue; p.y += p.v * dt;
        if (p.y - p.n * 14 > H) { p.y = -20 - Math.random() * 160; p.v = 1.2 + Math.random() * 2.8; p.on = Math.random() < 0.8; }
        for (var s = 0; s < p.n; s++) { var y = p.y - s * 14; if (y < -14 || y > H) continue; if (!p.g[s] || Math.random() < 0.014) p.g[s] = GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length)); g.fillStyle = s === 0 ? 'rgba(225,255,240,.95)' : rgba(s % 5 === 0 ? hue.b : hue.a, 0.7 * (1 - s / p.n)); g.fillText(p.g[s], p.x, y); }
      }
      if (Math.random() < 0.05) { var c = T[Math.floor(Math.random() * T.length)]; if (c) c.on = true; }
    }
  };
  var minis = [], cards = document.querySelectorAll('canvas[data-mini]');
  for (var mi = 0; mi < cards.length; mi++) { var one = new Scene(cards[mi], cards[mi].getAttribute('data-mini')); one.draw(0, 1); minis.push(one); }
  if (minis.length) {
    var watch = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { for (var i = 0; i < es.length; i++) for (var k = 0; k < minis.length; k++) if (cards[k] === es[i].target) minis[k].seen = es[i].isIntersecting; }) : null;
    for (var wi = 0; wi < cards.length; wi++) { if (watch) watch.observe(cards[wi]); else minis[wi].seen = true; }
    var before = performance.now();
    (function loop(now) { window.requestAnimationFrame(loop); var dt = Math.min(2.5, (now - before) / 16.67 || 1); before = now; if (document.hidden) return; for (var i = 0; i < minis.length; i++) if (minis[i].seen) minis[i].draw(now, dt); })(before);
  }

  // ================================================================ the window, drawn
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  // One pass, so a word inside what was already coloured is not coloured again.
  var TOKEN = /(#.*$|--.*$)|(f?"[^"]*")|\b(def|class|if|not|in|raise|return|self|from|import|assert|with|local|function|end)\b|\b(\d+)\b/g;
  function paint(line) { return esc(line).replace(TOKEN, function (all, comment, string, keyword) { return '<span class="' + (comment ? 'c' : string ? 's' : keyword ? 'k' : 'n') + '">' + all + '</span>'; }); }
  function Win(el) {
    this.log = el.querySelector('.w-log'); this.code = el.querySelector('.w-code'); this.tree = el.querySelector('.w-tree');
    this.path = el.querySelector('.path'); this.proj = el.querySelector('.proj');
  }
  Win.prototype.show = function (file, lines, fresh) {
    var html = '<div class="w-tabs"><span>' + esc(file) + '</span></div><div class="w-lines">';
    for (var i = 0; i < lines.length; i++) html += '<div' + (fresh && fresh.indexOf(i) >= 0 ? ' class="new"' : '') + '><i>' + (i + 1) + '</i><span>' + paint(lines[i]) + '</span></div>';
    this.code.innerHTML = html + '</div>'; this.path.textContent = file;
  };
  Win.prototype.summary = function (html) { this.code.innerHTML = '<div class="w-tabs"><span>what changed</span></div><div class="w-sum">' + html + '</div>'; };
  Win.prototype.files = function (list, touched) {
    var html = '';
    for (var i = 0; i < list.length; i++) { var f = list[i], dir = f.charAt(f.length - 1) === '/', deep = f.charAt(0) === ' '; html += '<div class="' + (dir ? 'dir' : '') + (deep ? ' in' : '') + (touched && touched.indexOf(f.trim()) >= 0 ? ' touched' : '') + '">' + esc(f.trim()) + '</div>'; }
    this.tree.innerHTML = html;
  };
  Win.prototype.say = function (kind, html) { var p = document.createElement('p'); p.className = kind; p.innerHTML = html; this.log.appendChild(p); while (this.log.children.length > 12) this.log.removeChild(this.log.firstChild); };
  Win.prototype.clear = function () { this.log.innerHTML = ''; };

  var BEFORE = ['from shop.pricing import discount, line_total, with_tax', '', '', 'class Cart:', '    def __init__(self):', '        self.lines = {}', '        self.coupon_percent = 0'];
  var CART = ['from shop.pricing import discount, line_total, with_tax', '', 'CODES = {"SAVE10": 10}', '', '', 'class Cart:', '    def apply_code(self, code: str):', '        if code not in CODES:', '            raise ValueError(f"unknown discount code: {code!r}")', '        self.apply_coupon(CODES[code])'];
  var TEST = ['def test_save10_takes_ten_percent_off():', '    cart = Cart()', '    cart.add("mug", 1000, 1)', '    cart.apply_code("SAVE10")', '    assert cart.subtotal() == 900', '', 'def test_an_unknown_code_is_refused():', '    cart = Cart()', '    with pytest.raises(ValueError):', '        cart.apply_code("SAVE99")'];
  var ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  var SHOP = ['shop/', ' cart.py', ' pricing.py', 'tests/', ' test_cart.py'];
  var GAME = ['src/', ' Client/Grass.luau', ' Client/WorldClient.luau', ' Shared/Config.luau', 'README.md'];
  var ASK = 'Add a discount code SAVE10 that takes 10% off the cart total, with a test for it.';
  var COMPLAINT = 'creating new systems is not making the existing systems less trivial the grass animations and everything else is at this moment utterly terrible';

  // ---- three sessions, in time; they begin when the window is reached, and go round
  var heroEl = document.getElementById('hero-window');
  if (heroEl) {
    var hw = new Win(heroEl);
    var REELS = {
      feature: { proj: 'shop', steps: [
        [0, function () { hw.files(SHOP); hw.show('shop/cart.py', BEFORE); }],
        [600, function () { hw.say('ask', ASK); }],
        [900, function () { hw.say('tool', '→ <b>project_map</b>'); }],
        [450, function () { hw.say('tool', '→ <b>read_file</b> shop/cart.py'); }],
        [300, function () { hw.say('tool', '→ <b>read_file</b> shop/pricing.py'); }],
        [300, function () { hw.say('tool', '→ <b>read_file</b> tests/test_cart.py'); }],
        [1100, function () { hw.say('tool', '→ <b>edit_file</b> shop/cart.py'); hw.files(SHOP, ['cart.py']); hw.show('shop/cart.py', CART, [2, 3, 6, 7, 8, 9]); }],
        [1500, function () { hw.say('tool', '→ <b>edit_file</b> tests/test_cart.py'); hw.files(SHOP, ['cart.py', 'test_cart.py']); hw.show('tests/test_cart.py', TEST, ALL); }],
        [1200, function () { hw.say('tool', '→ <b>run_tests</b>'); }],
        [1200, function () { hw.say('ok', '← run_tests ok: 5 passed'); }],
        [800, function () { hw.say('tool', 'changed: shop/cart.py <b>+7</b>, tests/test_cart.py <b>+16</b>'); }]
      ] },
      rework: { proj: 'game', steps: [
        [0, function () { hw.files(GAME); hw.summary('nothing changed yet'); hw.path.textContent = 'src/Client/Grass.luau'; }],
        [600, function () { hw.say('ask', COMPLAINT); }],
        [1000, function () { hw.say('tool', '→ <b>project_map</b>'); }],
        [500, function () { hw.say('tool', '→ <b>read_file</b> Grass.luau, Config.luau, WorldClient.luau'); }],
        [1300, function () { hw.say('tool', '→ <b>plan</b> rewrite Grass.luau: noise-driven wind field + spring response instead of stacked sines'); }],
        [1300, function () { hw.say('tool', '→ <b>write_file</b> src/Client/Grass.luau'); hw.files(GAME, ['Client/Grass.luau']); hw.summary('src/Client/Grass.luau   <b>+45</b> <u>-25</u>'); }],
        [1000, function () { hw.say('tool', '→ <b>edit_file</b> src/Shared/Config.luau'); hw.files(GAME, ['Client/Grass.luau', 'Shared/Config.luau']); hw.summary('src/Client/Grass.luau   <b>+45</b> <u>-25</u>\nsrc/Shared/Config.luau  <b>+12</b> <u>-8</u>'); }],
        [1200, function () { hw.say('say', 'The grass is rewritten at the core rather than layered again. Every layer was still a pure function of time, so it kept reading as mechanical. Now the wind is a noise field and each blade chases it with a spring.'); }],
        [1500, function () { hw.say('say', 'Nothing was run: no build or Roblox instance here, so the tuning is unchecked.'); }]
      ] },
      refused: { proj: 'game', steps: [
        [0, function () { hw.files(GAME); hw.summary('nothing changed'); hw.path.textContent = 'src/Client/Grass.luau'; }],
        [600, function () { hw.say('ask', COMPLAINT); }],
        [900, function () { hw.say('tool', '→ <b>read_file</b> src/Client/Grass.luau'); }],
        [1100, function () { hw.say('tool', '→ <b>use_tool</b> roblox-studio__list_roblox_studios'); }],
        [1000, function () { hw.say('no', '`roblox-studio__list_roblox_studios` was not run: this session is set to read and change files, but not run commands.'); }],
        [1500, function () { hw.say('no', 'Do the work with the tools that are allowed, or ask the person to raise what this session may do: the control beside the message box in the agent panel.'); }],
        [1600, function () { hw.say('say', 'The tool isn’t available in this session (read and write files only), so I can’t inspect the place. The per-blade fix is correct either way.'); }]
      ] }
    };
    var ORDER = ['feature', 'rework', 'refused'], timer = null, picked = false;
    var play = function (name) {
      window.clearTimeout(timer);
      var reel = REELS[name], i = 0;
      hw.clear(); hw.proj.textContent = reel.proj;
      var picks = document.querySelectorAll('[data-reel]');
      for (var k = 0; k < picks.length; k++) picks[k].setAttribute('aria-pressed', String(picks[k].getAttribute('data-reel') === name));
      (function next() {
        if (i >= reel.steps.length) {
          // Left alone, the next session follows; once somebody has chosen, theirs stays.
          if (!picked) timer = window.setTimeout(function () { play(ORDER[(ORDER.indexOf(name) + 1) % ORDER.length]); }, 4200);
          return;
        }
        var step = reel.steps[i++]; timer = window.setTimeout(function () { step[1](); next(); }, step[0]);
      })();
    };
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-reel]'); if (b) { picked = true; play(b.getAttribute('data-reel')); } });
    hw.files(SHOP); hw.show('shop/cart.py', BEFORE);
    if ('IntersectionObserver' in window) { var once = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { once.disconnect(); play('feature'); } }, { threshold: 0.3 }); once.observe(heroEl); } else play('feature');
  }

  // ---- one session, by scroll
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
      else if (n === 3) { tw.files(SHOP, ['cart.py', 'test_cart.py']); tw.show('tests/test_cart.py', TEST, ALL); }
      else { tw.files(SHOP, ['cart.py', 'test_cart.py']); tw.summary('shop/cart.py          <b>+7</b>\ntests/test_cart.py    <b>+16</b>\n\n<b>5 passed</b>, run on this machine'); }
      if (stepOf) stepOf.textContent = 'step ' + (n + 1) + ' of 5';
      var items = document.querySelectorAll('[data-chapter]');
      for (var i = 0; i < items.length; i++) items[i].classList.toggle('on', i === n);
    };
    chapter(0);
    if ('IntersectionObserver' in window) {
      var mid = new IntersectionObserver(function (entries) { for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) chapter(Number(entries[i].target.getAttribute('data-chapter'))); }, { rootMargin: '-42% 0px -42% 0px' });
      var chapters = document.querySelectorAll('[data-chapter]');
      for (var ci = 0; ci < chapters.length; ci++) mid.observe(chapters[ci]);
    }
  }

  // ================================================================ arriving, counting
  var FROM = { '95': 9344, '215': 6851, '829': 1723 };
  function count(el) {
    var to = Number(el.getAttribute('data-count')), from = FROM[String(to)] || 0, began = performance.now(), took = 1700;
    (function step(now) { var t = Math.min(1, (now - began) / took), eased = 1 - Math.pow(1 - t, 4); el.textContent = Math.round(from + (to - from) * eased).toLocaleString('en-US'); if (t < 1) window.requestAnimationFrame(step); })(began);
  }
  var arriving = document.querySelectorAll('.show h2, .show .soft, .show .reels, .show .stage, .strip, .turn-text h2, .turn-text .soft, .measured h2, .measured .soft, .figures article, .scenes h2, .scenes .soft, .scene-cards figure, .editor h2, .grid, .control > div, .get > *');
  if ('IntersectionObserver' in window) {
    var seenAll = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) { var el = entries[i].target; el.classList.add('seen'); seenAll.unobserve(el); var n = el.querySelector && el.querySelector('[data-count]'); if (n) count(n); }
    }, { threshold: 0.12 });
    for (var ai = 0; ai < arriving.length; ai++) { arriving[ai].classList.add('arrive'); arriving[ai].style.transitionDelay = (ai % 3) * 90 + 'ms'; seenAll.observe(arriving[ai]); }
  }

  // ================================================================ how far it may reach
  var SAYS = ['Read, search and answer. Nothing in the project changes.', 'Edit, move and delete inside the project. Every change shows in a diff. This is where Spire starts.', 'Build, test and run. Commands can do anything, so this one is yours to switch on.'];
  function reach(n) {
    var tools = document.querySelectorAll('#reach-tools li'), dial = document.querySelectorAll('[data-reach]'), says = document.getElementById('reach-says'), i;
    for (i = 0; i < tools.length; i++) tools[i].classList.toggle('may', Number(tools[i].getAttribute('data-needs')) <= n);
    for (i = 0; i < dial.length; i++) dial[i].setAttribute('aria-pressed', String(Number(dial[i].getAttribute('data-reach')) === n));
    if (says) says.textContent = SAYS[n];
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-reach]'); if (b) reach(Number(b.getAttribute('data-reach'))); });
  reach(1);
})();
