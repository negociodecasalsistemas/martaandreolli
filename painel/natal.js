/* Tema de Natal do site. Só aparece quando o feriado "Natal" está ligado no painel
   (o index.html coloca a classe "hol-natal" no <html>). Tudo é desenhado por código:
   guirlandas realistas (canvas), luzes piscando, neve e cores natalinas.
   Todos os elementos criados têm data-noedit, então não interferem no editor do painel. */
(function () {
  var root = document.documentElement, made = [], on = false, snowRaf = 0, rzT = 0, lastW = 0;

  var CSS = [
    'html.hol-natal body{--purple:#9e1b28;--purple-deep:#0f2f22;--ink:#14241c;--muted:#5f6a61;--line:#eadfcd;--lilac:#f4ead9;--lilac-2:#e3cf9f;--mist:#fbf6ec;--grad:linear-gradient(135deg,#c8323c 0%,#9e1b28 55%,#6d0f1a 100%);--grad-soft:linear-gradient(160deg,#fbf1e4 0%,#fffdf8 60%);background:#fffdf8}',
    'html.hol-natal .head{background:rgba(255,251,243,.94);border-bottom:2px solid #c9a24a}',
    'html.hol-natal .btn.solid{box-shadow:0 10px 30px -10px rgba(125,18,30,.65),inset 0 0 0 1px rgba(255,219,140,.55)}',
    'html.hol-natal .btn.solid::before{background:linear-gradient(135deg,#145236,#0b2f20)}',
    'html.hol-natal.fx h1 em,html.hol-natal.fx .sec-head h2 em,html.hol-natal.fx .bk-h em{background-image:linear-gradient(100deg,#6d0f1a 0%,#c8323c 25%,#e9bd5a 38%,#9e1b28 55%,#6d0f1a 100%)}',
    'html.hol-natal .hero{padding-top:196px;background:radial-gradient(700px 420px at 8% 20%,rgba(20,82,54,.10),transparent 70%),radial-gradient(700px 480px at 92% 70%,rgba(158,27,40,.09),transparent 70%)}',
    'html.hol-natal .bk{padding-top:130px}',
    'html.hol-natal #servicos{position:relative}',
    'html.hol-natal.lite #servicos{padding-top:230px}',
    '#servicos>.nt-tag{display:none;top:170px}html.lite #servicos>.nt-tag{display:block}',
    'html.hol-natal .arch{box-shadow:0 0 0 4px #fffdf8,0 0 0 7px #c9a24a,0 40px 80px -40px rgba(15,47,34,.55)}',
    'html.hol-natal .sec-head h2::before{content:"\\2744";display:block;font-size:1.5rem;color:#c9a24a;line-height:1.4}',
    'html.hol-natal .band .box{background:radial-gradient(circle at 50% 0%,#8d1824,#4d0a12 75%);box-shadow:inset 0 0 0 2px rgba(233,189,90,.55)}',
    'html.hol-natal .band .btn.solid{background:linear-gradient(135deg,#f3d48a,#c9962f);color:#3b1a06}',
    'html.hol-natal footer{position:relative;margin:70px calc(-1*max(16px,env(safe-area-inset-right,0px))) 0 calc(-1*max(16px,env(safe-area-inset-left,0px)));padding:110px max(16px,env(safe-area-inset-right,0px)) 40px max(16px,env(safe-area-inset-left,0px));background:linear-gradient(180deg,#0f3626,#071a12);border-top:3px solid #c9a24a}',
    'html.hol-natal footer .logo,html.hol-natal footer .foot a,html.hol-natal footer .foot p,html.hol-natal footer .foot li,html.hol-natal footer .copy,html.hol-natal footer .copy a{color:#e9f0e8}',
    'html.hol-natal footer .foot h4{color:#e9bd5a}',
    'html.hol-natal footer .logo i.lg{background:#fffdf8;border-radius:12px;padding:4px}',
    'html.hol-natal footer .copy{border-color:rgba(233,189,90,.3)}',
    'html.hol-natal footer .foot .soc a{background:#fffdf8;color:#0f2f22;border-color:#c9a24a}',
    'html.hol-natal footer .foot .soc a:hover{color:#fff}',
    '.nt-g{position:absolute;left:0;width:100%;pointer-events:none;overflow:hidden}',
    '.nt-g canvas{display:block;width:100%;height:100%;filter:drop-shadow(0 7px 6px rgba(10,30,20,.28))}',
    '.nt-head{top:100%;margin-top:-14px;transition:transform .45s ease,clip-path .45s ease;clip-path:inset(0 0 0 0)}',
    '.head.scrolled .nt-head{transform:translateY(-50%);clip-path:inset(50% 0 0 0)}',
    '.nt-foot{top:-30px}',
    '.nt-l{position:absolute;width:5px;height:8px;margin:-4px 0 0 -2.5px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;background:#fffbe8;box-shadow:0 0 4px 2px #ffe9a3,0 0 12px 5px rgba(255,190,70,.75),0 0 24px 10px rgba(255,170,40,.28);animation:ntTw 2.4s ease-in-out infinite}',
    '@keyframes ntTw{0%,100%{opacity:1}45%{opacity:1}60%{opacity:.18}78%{opacity:.85}}',
    '.nt-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:45}',
    '.nt-tag{position:absolute;left:50%;top:146px;transform:translateX(-50%);white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis;padding:7px 18px;border-radius:999px;background:linear-gradient(135deg,#145236,#0b2f20);color:#fbe7b2;border:1px solid #c9a24a;font-size:.8rem;font-weight:600;letter-spacing:.04em;box-shadow:0 12px 24px -14px rgba(11,47,32,.9);z-index:2}',
    '@media (max-width:620px){html.hol-natal.lite #servicos{padding-top:175px}#servicos>.nt-tag{top:128px}html.hol-natal .hero{padding-top:148px}html.hol-natal .bk{padding-top:90px}.nt-tag{top:108px;font-size:.72rem;padding:6px 13px}.nt-head{margin-top:-9px}.nt-l{width:4px;height:6px;margin:-3px 0 0 -2px;box-shadow:0 0 3px 1px #ffe9a3,0 0 9px 4px rgba(255,190,70,.7)}}'
  ].join('\n');

  /* sorteio com semente: a guirlanda sai sempre igual */
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---- peças da guirlanda ---- */
  function line(c, x1, y1, x2, y2, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  /* galho de pinheiro: haste com agulhas finas dos dois lados */
  function sprig(c, R, x, y, ang, len, nl, pal, w) {
    var bend = (R() - .5) * .5, steps = Math.max(6, len / 2.1 | 0), px = x, py = y, a = ang;
    for (var i = 0; i < steps; i++) {
      a += bend / steps;
      var nx = px + Math.cos(a) * len / steps, ny = py + Math.sin(a) * len / steps, k = 1 - i / steps * .45;
      for (var s = -1; s <= 1; s += 2) {
        var na = a + s * (.55 + R() * .5), l = nl * k * (.7 + R() * .55);
        line(c, px, py, px + Math.cos(na) * l, py + Math.sin(na) * l, pal[R() * pal.length | 0], w);
      }
      line(c, px, py, nx, ny, '#2b2415', w * 1.1);
      px = nx; py = ny;
    }
    for (var j = -2; j <= 2; j++) line(c, px, py, px + Math.cos(a + j * .22) * nl * .6, py + Math.sin(a + j * .22) * nl * .6, pal[pal.length - 1], w);
  }
  /* tufo de agulhas longas */
  function tuft(c, R, x, y, ang, len) {
    var pal = ['#1f4a31', '#2c5f3c', '#3d7048', '#183a28'];
    for (var i = 0; i < 46; i++) {
      var a = ang + (R() - .5) * 2.2, l = len * (.55 + R() * .55);
      c.strokeStyle = pal[R() * 4 | 0]; c.lineWidth = .85;
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(x + Math.cos(a) * l * .55, y + Math.sin(a) * l * .55, x + Math.cos(a) * l, y + Math.sin(a) * l + l * .12); c.stroke();
    }
  }
  /* ramo de cipreste (verde mais claro e rendado) */
  function cedar(c, R, x, y, ang, len) {
    var px = x, py = y, n = 9;
    for (var i = 0; i < n; i++) {
      var nx = px + Math.cos(ang) * len / n, ny = py + Math.sin(ang) * len / n;
      line(c, px, py, nx, ny, '#4d6b2c', 1.4);
      var l = len * .34 * (1 - i / n * .75), s = i % 2 ? 1 : -1, a = ang + s * .75;
      sprig(c, R, px, py, a, l, 3.4, ['#4f7f35', '#6a9a43', '#83ad52', '#5d8c3c'], 1.2);
      px = nx; py = ny;
    }
  }
  /* pinha: escamas sobrepostas, com ponta clara */
  function cone(c, R, x, y, r, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
    c.fillStyle = '#2a160b'; c.beginPath(); c.ellipse(0, 0, r * .8, r * 1.08, 0, 0, 7); c.fill();
    c.shadowColor = 'transparent';
    var rows = 7;
    for (var i = 0; i < rows; i++) {
      var t = i / (rows - 1), yy = -r * .9 + t * r * 1.75, hw = r * .86 * Math.sin(Math.PI * (.16 + t * .7)), n = Math.max(2, Math.round(hw / (r * .2)));
      for (var j = 0; j <= n; j++) {
        var xx = -hw + j / n * hw * 2 + (i % 2 ? r * .08 : -r * .08), s = r * (.24 + R() * .06);
        var g = c.createLinearGradient(xx, yy - s, xx, yy + s);
        g.addColorStop(0, '#341c0d'); g.addColorStop(.65, '#80491f'); g.addColorStop(1, '#c4905a');
        c.fillStyle = g; c.beginPath();
        c.moveTo(xx - s, yy - s * .45); c.quadraticCurveTo(xx - s * .8, yy + s * .7, xx, yy + s); c.quadraticCurveTo(xx + s * .8, yy + s * .7, xx + s, yy - s * .45);
        c.quadraticCurveTo(xx, yy - s * .1, xx - s, yy - s * .45); c.fill();
        c.strokeStyle = 'rgba(255,225,185,.35)'; c.lineWidth = .7; c.stroke();
      }
    }
    c.restore();
  }
  function ball(c, x, y, r, hi, mid, dk) {
    var g = c.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r);
    g.addColorStop(0, hi); g.addColorStop(.35, mid); g.addColorStop(1, dk);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  function berries(c, R, x, y, r) {
    var p = [[0, 0], [1.6, -.3], [-1.5, .1], [.7, 1.4], [-.7, 1.5], [.6, -1.5], [-.9, -1.3]];
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 5; c.shadowOffsetY = 2;
    p.forEach(function (q) {
      var bx = x + q[0] * r + (R() - .5) * 2, by = y + q[1] * r + (R() - .5) * 2;
      ball(c, bx, by, r, '#ff9c8e', '#d3131c', '#5a0309');
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(bx - r * .35, by - r * .4, r * .16, 0, 7); c.fill();
    });
    c.restore();
  }
  /* bola de vidro pendurada por um fio dourado */
  function bauble(c, x, y, drop, r, gold) {
    line(c, x, y, x, y + drop, '#b8923c', 1);
    var cy = y + drop + r + 3;
    c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
    if (gold) ball(c, x, cy, r, '#fff6cf', '#dbab3b', '#7a5410'); else ball(c, x, cy, r, '#ff9a9a', '#b7101f', '#4c0309');
    c.restore();
    c.fillStyle = '#c9a24a'; c.fillRect(x - r * .28, cy - r - 3, r * .56, 4.5);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(x - r * .38, cy - r * .35, r * .14, r * .3, .6, 0, 7); c.fill();
  }
  /* laço de veludo vermelho com borda dourada */
  function bow(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
    function shape(pts, a, b) {
      var g = c.createLinearGradient(-30, -20, 30, 40); g.addColorStop(0, a); g.addColorStop(1, b);
      c.fillStyle = g; c.beginPath(); c.moveTo(pts[0], pts[1]);
      for (var i = 2; i < pts.length; i += 6) c.bezierCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5]);
      c.fill(); c.strokeStyle = '#d9b15a'; c.lineWidth = 1.2; c.stroke();
    }
    [-1, 1].forEach(function (d) {
      shape([0, 2, d * 6, 14, d * 14, 28, d * 20, 46, d * 15, 42, d * 11, 41, d * 8, 48, d * 6, 30, d * 1, 14, 0, 2], '#b8121f', '#6d0710');
      shape([0, 0, d * 10, -18, d * 32, -24, d * 34, -7, d * 36, 9, d * 14, 10, 0, 0], '#e0303b', '#7d0a14');
    });
    shape([-7, -6, -2, -9, 2, -9, 7, -6, 9, -1, 9, 3, 6, 7, 2, 9, -2, 9, -6, 7, -9, 3, -9, -1, -7, -6], '#e63a44', '#8a0c16');
    c.restore();
  }

  /* monta uma guirlanda em arcos pendurados e devolve o elemento pronto */
  function garland(cls, W, small, seed, deco) {
    var R = rng(seed), T = small ? .62 : 1, sag = small ? 24 : 44, y0 = 30 * T + 4;
    var n = Math.max(small ? 2 : 3, Math.round(W / (small ? 210 : 420))), seg = W / n;
    var H = Math.ceil(y0 + sag + (deco ? 96 : 62) * T);
    var box = document.createElement('div'); box.className = 'nt-g ' + cls; box.setAttribute('data-noedit', ''); box.setAttribute('aria-hidden', 'true'); box.style.height = H + 'px';
    var cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; box.appendChild(cv);
    var c = cv.getContext('2d'); c.scale(dpr, dpr); c.lineCap = 'round';
    function at(x) { var t = (x % seg) / seg; return y0 + sag * 4 * t * (1 - t); }
    function slope(x) { return Math.atan((at(x + 3) - at(x - 3)) / 6) || 0; }
    var x, i;
    /* bolas penduradas (ficam atrás dos galhos) */
    if (deco) for (i = 0; i < n; i++) {
      x = seg * (i + .5); bauble(c, x, at(x), 34 * T, 14 * T, true);
      if (!small) { bauble(c, x - seg * .2, at(x - seg * .2), 28, 10, false); bauble(c, x + seg * .2, at(x + seg * .2), 28, 10, false); }
    }
    function layer(step, fn) { for (var p = -10; p < W + 10; p += step * T) { var q = Math.max(0, Math.min(W - .1, p + R() * step * T)); fn(q, at(q) + (R() - .5) * 12 * T, slope(q)); } }
    function side() { return R() < .5 ? 0 : Math.PI; }
    var dark = ['#0a2317', '#103021', '#14392a', '#0d2a24'], mid = ['#174a2c', '#1f5a33', '#28683a', '#1b5140'], lit = ['#2f7040', '#418a4c', '#5c9f5d', '#7fb08a'];
    layer(5, function (q, y, a) { sprig(c, R, q, y, a + side() + (R() - .5) * 2.4, (30 + R() * 22) * T, 11 * T, dark, 1.7 * T); });
    layer(6, function (q, y, a) { sprig(c, R, q, y, a + side() + (R() - .5) * 2, (26 + R() * 22) * T, 10 * T, mid, 1.35 * T); });
    layer(34, function (q, y, a) { tuft(c, R, q, y, a + side() + (R() - .5) * 2, 44 * T); });
    layer(46, function (q, y, a) { cedar(c, R, q, y, a + side() + (R() - .5) * 1.6, (34 + R() * 20) * T); });
    layer(13, function (q, y, a) { sprig(c, R, q, y, a + side() + (R() - .5) * 2.2, (18 + R() * 18) * T, 7 * T, lit, 1 * T); });
    /* fio das luzes */
    c.strokeStyle = '#0b1a10'; c.lineWidth = 1.3; c.beginPath();
    for (x = 0; x <= W; x += 3) { var wy = at(Math.min(x, W - .1)) + Math.sin(x / (19 * T)) * 13 * T; if (x) c.lineTo(x, wy); else c.moveTo(x, wy); }
    c.stroke();
    /* pinhas e frutinhas */
    for (i = 0, x = seg * .17; x < W; x += (small ? 70 : 105), i++) {
      var yy = at(x) + (i % 3 - 1) * 5 * T;
      if (i % 2) berries(c, R, x, yy + 3, 5.4 * T); else cone(c, R, x, yy + 5, 17 * T, (R() - .5) * .9);
    }
    /* laços nos pontos onde a guirlanda é pendurada */
    for (i = 0; i <= n; i++) { x = Math.max(24 * T, Math.min(W - 24 * T, seg * i)); bow(c, x, y0 + 2, .82 * T); }
    /* luzes (elementos separados, para piscar sem redesenhar a guirlanda) */
    var frag = document.createDocumentFragment(), k = 0;
    for (x = 12; x < W - 8; x += (small ? 21 : 30), k++) {
      var l = document.createElement('i'); l.className = 'nt-l';
      l.style.left = (x + (R() - .5) * 9) + 'px';
      l.style.top = (at(x) + Math.sin(x / (19 * T)) * 13 * T + (R() - .5) * 6) + 'px';
      l.style.transform = 'rotate(' + ((R() - .5) * 70 | 0) + 'deg)';
      l.style.animationDelay = (-(k % 3) * .8 - R() * .25) + 's';
      frag.appendChild(l);
    }
    box.appendChild(frag);
    return box;
  }

  function add(parent, el) { if (!parent) return; parent.appendChild(el); made.push(el); }
  function garlands() {
    made.filter(function (e) { return e.classList.contains('nt-g'); }).forEach(function (e) { e.remove(); });
    made = made.filter(function (e) { return e.isConnected; });
    var head = document.getElementById('head'), W = (head && head.offsetWidth) || root.clientWidth, small = W < 700;
    lastW = W;
    add(head, garland('nt-head', W, small, 2025, true));
    add(document.querySelector('footer'), garland('nt-foot', W, small, 77, false));
  }

  function snow() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cv = document.createElement('canvas'); cv.className = 'nt-snow'; cv.setAttribute('data-noedit', ''); cv.setAttribute('aria-hidden', 'true');
    add(document.body, cv);
    var c = cv.getContext('2d'), W = 0, H = 0, F = [], last = 0;
    function flake(top) { return { x: Math.random() * W, y: top ? -8 : Math.random() * H, r: 1 + Math.random() * 2.6, v: 16 + Math.random() * 30, p: Math.random() * 7 }; }
    function tick(t) {
      var dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (cv.width !== cv.clientWidth || cv.height !== cv.clientHeight) {
        W = cv.width = cv.clientWidth; H = cv.height = cv.clientHeight; F = [];
        for (var i = Math.min(80, W / 16 | 0); i > 0; i--) F.push(flake(false));
      }
      c.clearRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.95)'; c.strokeStyle = 'rgba(125,160,195,.55)'; c.lineWidth = .8;
      F.forEach(function (f, i) {
        f.y += f.v * dt; f.p += dt; f.x += Math.sin(f.p) * 12 * dt;
        if (f.y > H + 8) F[i] = flake(true);
        c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); c.stroke();
      });
      snowRaf = requestAnimationFrame(tick);
    }
    snowRaf = requestAnimationFrame(tick);
  }

  function enable() {
    var st = document.createElement('style'); st.textContent = CSS; add(document.head, st);
    ['hero', 'servicos'].forEach(function (id) {
      var tag = document.createElement('div'); tag.className = 'nt-tag'; tag.setAttribute('data-noedit', '');
      tag.textContent = '🎄 Boas festas! Garanta seu horário de fim de ano';
      add(document.getElementById(id), tag);
    });
    garlands(); snow();
  }
  function disable() { cancelAnimationFrame(snowRaf); made.forEach(function (e) { e.remove(); }); made = []; }
  function sync() {
    var want = root.classList.contains('hol-natal');
    if (want === on) return;
    on = want; if (on) enable(); else disable();
  }
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', function () {
    clearTimeout(rzT);
    rzT = setTimeout(function () { var h = document.getElementById('head'); if (on && h && h.offsetWidth && h.offsetWidth !== lastW) garlands(); }, 220);
  });
  sync();
})();
