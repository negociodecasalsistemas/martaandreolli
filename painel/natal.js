/* Tema de Natal do site. Só aparece quando o feriado "Natal" está ligado no painel
   (o index.html coloca a classe "hol-natal" no <html>). Tudo é desenhado por código:
   guirlandas realistas (canvas), laços de cetim, bolas de vidro, pinhas, azevinho,
   bico-de-papagaio, luzes piscando, neve e cores natalinas.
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
    /* guirlanda: fica ATRÁS dos botões do cabeçalho (z-index:-1), então nunca corta a base deles */
    '.nt-g{position:absolute;left:0;width:100%;pointer-events:none;overflow:hidden}',
    '.nt-g canvas{display:block;width:100%;height:100%;filter:drop-shadow(0 6px 5px rgba(10,30,20,.30))}',
    '.nt-head{top:100%;z-index:-1;transition:clip-path .45s ease;clip-path:inset(0 0 0 0)}',
    '.head.scrolled .nt-head{clip-path:inset(var(--nt-e,20px) 0 0 0)}',
    '.nt-foot{}',
    /* luz: lâmpada de vidro com brilho quente */
    '.nt-l{position:absolute;width:6px;height:10px;margin:-5px 0 0 -3px;border-radius:50% 50% 50% 50%/62% 62% 38% 38%;background:radial-gradient(circle at 40% 30%,#fff 0,#fff7d6 30%,#ffd983 64%,#e9a030 100%);box-shadow:0 0 3px 1px rgba(255,238,175,.95),0 0 11px 4px rgba(255,192,72,.6),0 0 24px 10px rgba(255,160,40,.24);animation:ntTw 2.4s ease-in-out infinite}',
    '@keyframes ntTw{0%,100%{opacity:1}45%{opacity:1}60%{opacity:.2}78%{opacity:.85}}',
    '.nt-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:45}',
    '.nt-tag{position:absolute;left:50%;top:146px;transform:translateX(-50%);white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis;padding:7px 18px;border-radius:999px;background:linear-gradient(135deg,#145236,#0b2f20);color:#fbe7b2;border:1px solid #c9a24a;font-size:.8rem;font-weight:600;letter-spacing:.04em;box-shadow:0 12px 24px -14px rgba(11,47,32,.9);z-index:2}',
    '@media (max-width:620px){html.hol-natal.lite #servicos{padding-top:175px}#servicos>.nt-tag{top:128px}html.hol-natal .hero{padding-top:148px}html.hol-natal .bk{padding-top:90px}.nt-tag{top:108px;font-size:.72rem;padding:6px 13px}.nt-l{width:5px;height:8px;margin:-4px 0 0 -2.5px;box-shadow:0 0 3px 1px rgba(255,238,175,.95),0 0 9px 4px rgba(255,192,72,.6)}}'
  ].join('\n');

  /* sorteio com semente: o desenho sai sempre igual */
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(R, a) { return a[R() * a.length | 0]; }
  function line(c, x1, y1, x2, y2, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function lg(c, x1, y1, x2, y2, stops) { var g = c.createLinearGradient(x1, y1, x2, y2); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rg(c, x1, y1, r1, x2, y2, r2, stops) { var g = c.createRadialGradient(x1, y1, r1, x2, y2, r2); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }

  /* ================= FOLHAGEM ================= */
  /* agulha de pinheiro: levemente curva, afina na ponta */
  function needle(c, x, y, a, l, col, w) {
    var ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l + l * .12;
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * l * .55, y + Math.sin(a) * l * .55 + l * .04, ex, ey); c.stroke();
  }
  /* galho: haste fina com agulhas dos dois lados, mais curtas na ponta */
  function twig(c, R, x, y, ang, len, nl, pal, w) {
    var bend = (R() - .5) * .8, steps = Math.max(5, len / 1.6 | 0), px = x, py = y, a = ang, i, s, j;
    for (i = 0; i < steps; i++) {
      a += bend / steps;
      var d = len / steps, nx = px + Math.cos(a) * d, ny = py + Math.sin(a) * d, k = 1 - i / steps * .55;
      for (s = -1; s <= 1; s += 2) needle(c, px, py, a + s * (.42 + R() * .5), nl * k * (.72 + R() * .55), pal[R() * pal.length | 0], w);
      line(c, px, py, nx, ny, '#3a2a1a', w * 1.15);
      px = nx; py = ny;
    }
    for (j = -2; j <= 2; j++) needle(c, px, py, a + j * .2, nl * .62, pal[R() * pal.length | 0], w);
  }
  /* tufo de agulhas longas */
  function tuft(c, R, x, y, ang, len) {
    var pal = ['#1f4a31', '#2c5f3c', '#3d7048', '#183a28', '#56865a'];
    for (var i = 0; i < 40; i++) needle(c, x, y, ang + (R() - .5) * 2.1, len * (.55 + R() * .55), pal[R() * pal.length | 0], .8);
  }
  /* ramo de cipreste, verde mais claro e rendado */
  function cedar(c, R, x, y, ang, len) {
    var px = x, py = y, n = 8, i;
    for (i = 0; i < n; i++) {
      var nx = px + Math.cos(ang) * len / n, ny = py + Math.sin(ang) * len / n;
      line(c, px, py, nx, ny, '#4d6b2c', 1.3);
      twig(c, R, px, py, ang + (i % 2 ? .8 : -.8), len * .3 * (1 - i / n * .7), 3.2, ['#4f7f35', '#6a9a43', '#83ad52', '#5d8c3c'], 1);
      px = nx; py = ny;
    }
  }
  /* percorre o caminho espalhando galhos */
  function walk(path, R, T, step, jit, fn) {
    for (var u = 0; u < path.len; u += step * T) {
      var q = Math.max(0, Math.min(path.len - .01, u + R() * step * T)), p = path.at(q), j = (R() - .5) * jit * T;
      fn(p[0] + Math.cos(p[2] + 1.5708) * j, p[1] + Math.sin(p[2] + 1.5708) * j, p[2], q);
    }
  }
  /* direção do galho: a maior parte acompanha o cabo, o resto abre para os lados */
  function dir(R, a, down) {
    if (R() < .55) return a + (R() < .5 ? 0 : Math.PI) + (R() - .5) * 1.2;
    return a + (R() < down ? 1 : -1) * 1.5708 + (R() - .5) * 1.2;
  }
  function foliage(c, R, path, T, down, front) {
    var dark = ['#06160e', '#0a2016', '#0d281b', '#0b2420'],
      deep = ['#0f3322', '#124028', '#16492c', '#0f3a2c'],
      mid = ['#1a5a33', '#216b3a', '#1d5f3e', '#26743f', '#2a7a47'],
      lit = ['#3f8a4a', '#4f9a54', '#5fa860', '#74b56d', '#8cc47f'];
    if (!front) {
      walk(path, R, T, 4, 10, function (x, y, a) { twig(c, R, x, y, dir(R, a, down), (34 + R() * 22) * T, 12 * T, dark, 1.7 * T); });
      walk(path, R, T, 5, 12, function (x, y, a) { twig(c, R, x, y, dir(R, a, down), (30 + R() * 22) * T, 11 * T, deep, 1.45 * T); });
      walk(path, R, T, 6, 12, function (x, y, a) { twig(c, R, x, y, dir(R, a, down), (26 + R() * 20) * T, 10 * T, mid, 1.25 * T); });
      walk(path, R, T, 30, 8, function (x, y, a) { tuft(c, R, x, y, dir(R, a, down), 42 * T); });
      walk(path, R, T, 44, 8, function (x, y, a) { cedar(c, R, x, y, dir(R, a, down), (32 + R() * 18) * T); });
      walk(path, R, T, 10, 10, function (x, y, a) { twig(c, R, x, y, dir(R, a, down), (22 + R() * 16) * T, 8.5 * T, lit, 1.05 * T); });
    } else {
      walk(path, R, T, 16, 9, function (x, y, a) { twig(c, R, x, y, dir(R, a, down), (16 + R() * 14) * T, 7.5 * T, lit, 1 * T); });
      walk(path, R, T, 26, 9, function (x, y, a) { twig(c, R, x, y, dir(R, a, down), (14 + R() * 12) * T, 7 * T, mid, 1.1 * T); });
    }
  }

  /* ================= ENFEITES ================= */
  /* pinha: escamas sobrepostas, ponta clara */
  function cone(c, R, x, y, r, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
    c.fillStyle = '#2a160b'; c.beginPath(); c.ellipse(0, 0, r * .8, r * 1.1, 0, 0, 7); c.fill();
    c.shadowColor = 'transparent';
    var rows = 8, i, j;
    for (i = 0; i < rows; i++) {
      var t = i / (rows - 1), yy = -r * .95 + t * r * 1.85, hw = r * .86 * Math.sin(Math.PI * (.14 + t * .72)), n = Math.max(2, Math.round(hw / (r * .2)));
      for (j = 0; j <= n; j++) {
        var xx = -hw + j / n * hw * 2 + (i % 2 ? r * .08 : -r * .08), s = r * (.25 + R() * .06);
        c.fillStyle = lg(c, xx, yy - s, xx, yy + s, [[0, '#2f190c'], [.6, '#7c4620'], [1, '#c99860']]);
        c.beginPath();
        c.moveTo(xx - s, yy - s * .45); c.quadraticCurveTo(xx - s * .8, yy + s * .7, xx, yy + s); c.quadraticCurveTo(xx + s * .8, yy + s * .7, xx + s, yy - s * .45);
        c.quadraticCurveTo(xx, yy - s * .1, xx - s, yy - s * .45); c.fill();
        c.strokeStyle = 'rgba(20,8,2,.55)'; c.lineWidth = .7; c.stroke();
        c.strokeStyle = 'rgba(255,230,190,.28)'; c.lineWidth = .6; c.beginPath(); c.moveTo(xx - s * .7, yy + s * .55); c.quadraticCurveTo(xx, yy + s * .95, xx + s * .7, yy + s * .55); c.stroke();
      }
    }
    c.restore();
  }
  function ball(c, x, y, r, hi, mid, dk) {
    c.fillStyle = rg(c, x - r * .35, y - r * .4, r * .08, x, y, r, [[0, hi], [.35, mid], [1, dk]]);
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  function berries(c, R, x, y, r) {
    var p = [[0, 0], [1.7, -.3], [-1.6, .1], [.8, 1.5], [-.8, 1.6], [.7, -1.6], [-1, -1.4]];
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 5; c.shadowOffsetY = 2;
    p.forEach(function (q) {
      var bx = x + q[0] * r + (R() - .5) * 2, by = y + q[1] * r + (R() - .5) * 2;
      ball(c, bx, by, r, '#ff9c8e', '#d3131c', '#4d0208');
      c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.arc(bx - r * .35, by - r * .4, r * .17, 0, 7); c.fill();
      c.fillStyle = 'rgba(40,10,5,.7)'; c.beginPath(); c.arc(bx + r * .1, by + r * .15, r * .13, 0, 7); c.fill();
    });
    c.restore();
  }
  /* folha de azevinho: bordas com espinhos, nervura e brilho */
  function hollyLeaf(c, x, y, rot, L) {
    c.save(); c.translate(x, y); c.rotate(rot);
    var w = L * .36, n = 6, top = [], bot = [], i;
    for (i = 1; i <= n; i++) {
      var t = i / n, px = L * t, ww = w * Math.sin(Math.PI * Math.pow(t, .78));
      top.push([px - L / (n * 2.1), -ww * .52], [px, -ww]); bot.push([px - L / (n * 2.1), ww * .52], [px, ww]);
    }
    c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 5; c.shadowOffsetY = 3;
    c.fillStyle = lg(c, 0, -w, 0, w, [[0, '#2f8a4a'], [.5, '#17612f'], [1, '#0a3a1b']]);
    c.beginPath(); c.moveTo(0, 0);
    top.forEach(function (p) { c.lineTo(p[0], p[1]); });
    c.lineTo(L * 1.06, 0);
    for (i = bot.length - 1; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]);
    c.closePath(); c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(4,28,12,.7)'; c.lineWidth = .8; c.stroke();
    c.strokeStyle = 'rgba(190,235,170,.7)'; c.lineWidth = .9; c.beginPath(); c.moveTo(0, 0); c.lineTo(L * .98, 0); c.stroke();
    c.strokeStyle = 'rgba(190,240,190,.22)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(L * .12, -w * .45); c.quadraticCurveTo(L * .5, -w * .85, L * .9, -w * .12); c.stroke();
    c.restore();
  }
  function holly(c, R, x, y, rot, s) {
    [-.9, 0, .9].forEach(function (d, i) { hollyLeaf(c, x, y, rot + d + (R() - .5) * .25, (26 + (i === 1 ? 6 : 0)) * s); });
    berries(c, R, x + Math.cos(rot) * 3 * s, y + Math.sin(rot) * 3 * s, 4.2 * s);
  }
  /* bico-de-papagaio (poinsétia) */
  function poinsettia(c, R, x, y, r, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 7; c.shadowOffsetY = 3;
    function ring(n, len, wid, c0, c1, off, rib) {
      for (var i = 0; i < n; i++) {
        c.save(); c.rotate(off + i / n * 6.2832 + (R() - .5) * .18);
        c.fillStyle = lg(c, 0, 0, 0, -len, [[0, c0], [1, c1]]);
        c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(wid * .8, -len * .2, wid * 1.05, -len * .7, 0, -len); c.bezierCurveTo(-wid * 1.05, -len * .7, -wid * .8, -len * .2, 0, 0); c.fill();
        c.shadowColor = 'transparent';
        c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = .6; c.stroke();
        c.strokeStyle = rib; c.lineWidth = .7; c.beginPath(); c.moveTo(0, -len * .1); c.lineTo(0, -len * .85); c.stroke();
        c.beginPath(); c.moveTo(0, -len * .4); c.lineTo(wid * .45, -len * .62); c.moveTo(0, -len * .4); c.lineTo(-wid * .45, -len * .62); c.stroke();
        c.restore();
      }
    }
    ring(6, r * 1.1, r * .3, '#0d3a1e', '#2f7d44', .3, 'rgba(180,230,170,.35)');
    ring(7, r, r * .32, '#5c050c', '#b8101f', 0, 'rgba(255,150,150,.35)');
    ring(7, r * .72, r * .27, '#7d0913', '#e5283a', .45, 'rgba(255,170,170,.4)');
    c.shadowColor = 'transparent';
    for (var i = 0; i < 7; i++) { var a = i / 7 * 6.2832, q = i ? r * .1 : 0; ball(c, Math.cos(a) * q, Math.sin(a) * q, r * .06, '#fff3a0', '#e2b516', '#7a5a00'); }
    c.restore();
  }
  var KINDS = {
    red: ['#ffb0a6', '#cf1222', '#3f0208'], gold: ['#fffbe0', '#dcae3e', '#684808'], green: ['#a8e2b8', '#1d7d48', '#04281a'],
    burg: ['#ffa3b8', '#8f0c32', '#2c0210'], champ: ['#ffffff', '#e3cf9f', '#7e6732'], silver: ['#ffffff', '#c4ccd0', '#5b676d']
  };
  /* bola de vidro: brilho, reflexo da janela, calota metálica e argola
     hang = pendurada por fio dourado; senão fica apoiada (usa rot para apontar a calota) */
  function bauble(c, R, x, y, r, kind, hang, rot) {
    var K = KINDS[kind], cy = y;
    c.save();
    if (hang) { cy = y + hang + r; line(c, x, y, x, cy - r - 2, '#c9a24a', 1); c.translate(x, cy); } else { c.translate(x, y); c.rotate(rot || 0); cy = 0; }
    var bx = hang ? 0 : 0, by = 0;
    c.shadowColor = 'rgba(0,0,0,.38)'; c.shadowBlur = 9; c.shadowOffsetY = 4;
    ball(c, 0, 0, r, K[0], K[1], K[2]); c.shadowColor = 'transparent';
    /* luz rebatida embaixo */
    c.fillStyle = rg(c, r * .45, r * .65, 0, r * .45, r * .65, r * .8, [[0, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,0)']]);
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    /* borda escura */
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .8; c.beginPath(); c.arc(0, 0, r - .4, 0, 7); c.stroke();
    /* faixa decorativa dourada em algumas bolas */
    if (kind === 'red' || kind === 'green' || kind === 'burg') {
      c.save(); c.beginPath(); c.arc(0, 0, r - .5, 0, 7); c.clip();
      c.strokeStyle = 'rgba(240,205,110,.9)'; c.lineWidth = r * .09; c.beginPath(); c.ellipse(0, r * .12, r * 1.05, r * .34, 0, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(255,240,190,.5)'; c.lineWidth = r * .03; c.beginPath(); c.ellipse(0, r * .12 - r * .1, r * 1.0, r * .3, 0, 0, 7); c.stroke();
      c.restore();
    }
    /* reflexo da janela e brilhos */
    c.save(); c.beginPath(); c.arc(0, 0, r - .5, 0, 7); c.clip();
    c.fillStyle = 'rgba(255,255,255,.34)'; var wx = -r * .55, wy = -r * .58, ww = r * .46, wh = r * .38;
    c.beginPath(); c.roundRect ? c.roundRect(wx, wy, ww, wh, r * .06) : c.rect(wx, wy, ww, wh); c.fill();
    c.fillStyle = K[1]; c.globalAlpha = .55; c.fillRect(wx + ww / 2 - r * .025, wy, r * .05, wh); c.fillRect(wx, wy + wh / 2 - r * .025, ww, r * .05); c.globalAlpha = 1;
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.ellipse(-r * .38, -r * .45, r * .13, r * .2, .7, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(r * .38, r * .5, r * .06, 0, 7); c.fill();
    /* calota */
    var cw = r * .52, ch = r * .34;
    c.fillStyle = lg(c, -cw / 2, 0, cw / 2, 0, [[0, '#7a5a16'], [.35, '#f6dd8c'], [.6, '#c9a24a'], [1, '#6b4c10']]);
    c.fillRect(-cw / 2, -r - ch * .55, cw, ch);
    c.strokeStyle = 'rgba(60,40,5,.6)'; c.lineWidth = .6; c.strokeRect(-cw / 2, -r - ch * .55, cw, ch);
    c.strokeStyle = '#d9b45a'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, -r - ch * .55 - r * .1, r * .13, 0, 7); c.stroke();
    c.restore();
  }
  /* laço de cetim: duas voltas, duas pontas com corte em V, nó, dobras e brilho */
  function bow(c, x, y, s, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
    var SAT = [[0, '#6e0812'], [.3, '#b5121f'], [.5, '#f0404c'], [.62, '#c4182a'], [1, '#62060f']],
      INN = [[0, '#3f0309'], [.5, '#7d0a15'], [1, '#4a040b']], GOLD = 'rgba(236,200,110,.85)';
    function shp(p, g, edge) {
      c.fillStyle = g; c.beginPath(); c.moveTo(p[0], p[1]);
      for (var i = 2; i < p.length; i += 6) c.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
      c.closePath(); c.fill();
      if (edge) { c.strokeStyle = GOLD; c.lineWidth = 1; c.stroke(); }
    }
    [-1, 1].forEach(function (d, k) {
      c.save(); c.scale(d, 1);
      c.shadowColor = 'rgba(0,0,0,.42)'; c.shadowBlur = 8; c.shadowOffsetY = 5;
      /* ponta */
      shp([0, 4, 4, 28, 10, 52, 21, 78, 33, 64, 46, 72, 40, 46, 26, 24, 12, 6, 0, 4], lg(c, 0, 6, 40, 70, [[0, '#8e0f1b'], [.5, '#c4182a'], [1, '#5a050d']]), true);
      c.shadowColor = 'transparent';
      c.strokeStyle = 'rgba(40,0,4,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(6, 12); c.quadraticCurveTo(16, 40, 27, 68); c.stroke();
      c.strokeStyle = 'rgba(255,120,125,.35)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(14, 16); c.quadraticCurveTo(26, 40, 36, 62); c.stroke();
      /* volta de baixo */
      c.shadowColor = 'rgba(0,0,0,.36)'; c.shadowBlur = 6; c.shadowOffsetY = 4;
      shp([5, 3, 26, 5, 56, 18, 63, 40, 54, 54, 36, 44, 24, 33, 13, 22, 7, 12, 5, 3], lg(c, 8, 4, 60, 48, SAT), true);
      c.shadowColor = 'transparent';
      shp([9, 5, 26, 8, 48, 20, 53, 38, 47, 42, 33, 36, 22, 27, 13, 17, 9, 5], lg(c, 10, 6, 52, 40, INN), false);
      /* volta de cima */
      c.shadowColor = 'rgba(0,0,0,.34)'; c.shadowBlur = 6; c.shadowOffsetY = 4;
      shp([6, -2, 10, -28, 40, -46, 62, -32, 76, -20, 64, 4, 36, 9, 24, 11, 12, 8, 6, -2], lg(c, 8, -40, 70, 8, SAT), true);
      c.shadowColor = 'transparent';
      shp([10, -3, 16, -22, 40, -35, 56, -27, 62, -18, 52, -3, 34, 3, 24, 6, 14, 4, 10, -3], lg(c, 12, -34, 58, 2, INN), false);
      c.strokeStyle = 'rgba(255,150,155,.55)'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(18, -26); c.bezierCurveTo(32, -42, 52, -40, 66, -26); c.stroke();
      c.strokeStyle = 'rgba(30,0,3,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(12, 3); c.bezierCurveTo(30, 0, 48, -8, 62, -20); c.stroke();
      c.restore();
    });
    /* nó central */
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 5; c.shadowOffsetY = 3;
    shp([-10, -9, -4, -14, 4, -14, 10, -9, 14, -3, 14, 4, 10, 10, 4, 14, -4, 14, -10, 10, -14, 4, -14, -3, -10, -9], lg(c, -14, -10, 14, 12, [[0, '#e0303c'], [.45, '#b5121f'], [1, '#690812']]), true);
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(50,0,5,.4)'; c.lineWidth = .9;
    [-5, 0, 5].forEach(function (q) { c.beginPath(); c.moveTo(q, -12); c.quadraticCurveTo(q * 1.4, 0, q, 12); c.stroke(); });
    c.strokeStyle = 'rgba(255,170,175,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-8, -9); c.quadraticCurveTo(-2, -12, 5, -10); c.stroke();
    c.restore();
  }

  /* ================= GUIRLANDA LONGA ================= */
  function garland(cls, W, small, seed, deco, isHead) {
    var R = rng(seed), T = small ? .62 : 1, sag = small ? 24 : 42, E = 20 * T, hang = E + 3 * T;
    var n = Math.max(small ? 2 : 3, Math.round(W / (small ? 210 : 420))), seg = W / n;
    var H = Math.ceil(hang + sag + (deco ? 104 : 70) * T);
    var box = document.createElement('div'); box.className = 'nt-g ' + cls; box.setAttribute('data-noedit', ''); box.setAttribute('aria-hidden', 'true');
    box.style.height = H + 'px'; box.style.setProperty('--nt-e', E + 'px');
    box.style.marginTop = isHead ? (2 - E) + 'px' : '';
    if (!isHead) box.style.top = -E + 'px';
    var cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; box.appendChild(cv);
    var c = cv.getContext('2d'); c.scale(dpr, dpr); c.lineCap = 'round'; c.lineJoin = 'round';
    function at(x) { var t = (x % seg) / seg; return hang + sag * 4 * t * (1 - t); }
    function sl(x) { return Math.atan((at(Math.min(W - .1, x + 3)) - at(Math.max(0, x - 3))) / 6) || 0; }
    var path = { len: W, at: function (u) { u = Math.min(W - .1, u); return [u, at(u), sl(u)]; } };
    var x, i;

    /* folhagem (só aparece abaixo da borda do cabeçalho) */
    c.save(); c.beginPath(); c.rect(0, E - 1, W, H); c.clip();
    foliage(c, R, path, T, .7, false);
    /* sombra embaixo, luz em cima */
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = lg(c, 0, hang - 12 * T, 0, hang + sag + 50 * T, [[0, 'rgba(0,8,4,0)'], [.55, 'rgba(0,8,4,.22)'], [1, 'rgba(0,8,4,.5)']]); c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';

    /* enfeites no meio da folhagem */
    var seq = ['bauble', 'cone', 'holly', 'bauble', 'berries', 'poin', 'bauble', 'cone'], si = 0, bk = ['red', 'gold', 'green', 'red', 'champ', 'burg', 'gold', 'red'];
    for (x = seg * .1; x < W - 14; x += (small ? 56 : 74) + R() * 10, si++) {
      var ty = seq[si % seq.length], yy = at(x), a = sl(x);
      if (!deco && ty === 'bauble') ty = 'cone';
      if (ty === 'bauble') { var big = si % 3 === 0; bauble(c, R, x, yy + 2 * T, (big ? 15 : 11) * T, bk[si % bk.length], (big ? 26 : 12) * T + R() * 10 * T); }
      else if (ty === 'cone') cone(c, R, x, yy + 6 * T, 15 * T, a + (R() - .5) * .9);
      else if (ty === 'holly') holly(c, R, x, yy + 2 * T, a + (si % 2 ? 0 : Math.PI) + .35, .95 * T);
      else if (ty === 'berries') berries(c, R, x, yy + 5 * T, 5 * T);
      else poinsettia(c, R, x, yy + 6 * T, 19 * T, R() * 6);
    }
    /* galhos da frente cobrem a base dos enfeites */
    foliage(c, R, path, T, .6, true);

    /* fio das luzes com soquetes */
    var wy = function (xx) { return at(Math.min(xx, W - .1)) + Math.sin(xx / (19 * T)) * 13 * T + 4 * T; };
    c.strokeStyle = '#0a1a10'; c.lineWidth = 1.2; c.beginPath();
    for (x = 0; x <= W; x += 3) { if (x) c.lineTo(x, wy(x)); else c.moveTo(x, wy(x)); } c.stroke();
    var lights = [], step = small ? 21 : 30, k = 0;
    for (x = 12; x < W - 8; x += step, k++) {
      var lx = x + (R() - .5) * 8, ly = wy(lx), la = (R() - .5) * 1.2;
      c.save(); c.translate(lx, ly); c.rotate(la); c.fillStyle = '#16301f'; c.fillRect(-2 * T, -2.5 * T, 4 * T, 4.5 * T); c.fillStyle = '#c9a24a'; c.fillRect(-2 * T, 1.2 * T, 4 * T, 1.2 * T); c.restore();
      lights.push([lx, ly - 4 * T, la, k]);
    }
    c.restore();

    /* laços nos pontos de pendurar (desenhados sem recorte, para saírem um pouco acima da borda) */
    for (i = 0; i <= n; i++) { x = Math.max(34 * T, Math.min(W - 34 * T, seg * i)); bow(c, x, hang + 9 * T, .66 * T, 0); }

    /* luzes (elementos separados, para piscar sem redesenhar a guirlanda) */
    var frag = document.createDocumentFragment();
    lights.forEach(function (L) {
      var l = document.createElement('i'); l.className = 'nt-l';
      l.style.left = L[0] + 'px'; l.style.top = L[1] + 'px';
      l.style.transform = 'rotate(' + (L[2] * 57.3 | 0) + 'deg)';
      l.style.animationDelay = (-(L[3] % 3) * .8 - R() * .25) + 's';
      frag.appendChild(l);
    });
    box.appendChild(frag);
    return box;
  }

  /* ================= GUIRLANDA REDONDA (logo da abertura) ================= */
  var wreathCache = '';
  function wreathHTML() {
    if (wreathCache) return wreathCache;
    var S = 400, C = 200, RR = 138, R = rng(2026), dpr = 2, T = 1;
    var cv = document.createElement('canvas'); cv.width = S * dpr; cv.height = S * dpr;
    var c = cv.getContext('2d'); c.scale(dpr, dpr); c.lineCap = 'round'; c.lineJoin = 'round';
    var circ = 2 * Math.PI * RR;
    var path = { len: circ, at: function (u) { var th = u / RR - 1.5708; return [C + Math.cos(th) * RR, C + Math.sin(th) * RR, th + 1.5708]; } };
    function P(th, rad) { return [C + Math.cos(th) * (rad == null ? RR : rad), C + Math.sin(th) * (rad == null ? RR : rad)]; }
    /* base escura */
    c.strokeStyle = '#04100a'; c.lineWidth = 34; c.beginPath(); c.arc(C, C, RR - 2, 0, 7); c.stroke();
    foliage(c, R, path, 1.05, .5, false);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = rg(c, C, C, 100, C, C, 172, [[0, 'rgba(0,8,4,.55)'], [.28, 'rgba(0,8,4,0)'], [.72, 'rgba(0,8,4,0)'], [1, 'rgba(0,8,4,.5)']]); c.fillRect(0, 0, S, S);
    c.fillStyle = lg(c, 0, 0, 0, S, [[0, 'rgba(255,255,210,.10)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,8,4,.32)']]); c.fillRect(0, 0, S, S);
    c.globalCompositeOperation = 'source-over';

    /* enfeites distribuídos ao redor (deixa o alto livre para o laço) */
    var items = [
      ['poin', .55], ['cone', .85], ['bauble', 1.1, 'red', 13], ['holly', 1.4], ['bauble', 1.7, 'gold', 11], ['berries', 1.95], ['cone', 2.2],
      ['bauble', 2.5, 'green', 12], ['poin', 2.82], ['holly', 3.15], ['bauble', 3.45, 'red', 14], ['cone', 3.75], ['berries', 4.0],
      ['bauble', 4.3, 'gold', 12], ['holly', 4.6], ['poin', 4.95], ['bauble', 5.25, 'burg', 11], ['cone', 5.5], ['bauble', 5.78, 'red', 12]
    ];
    items.forEach(function (it) {
      var th = it[1] - 1.5708 + (R() - .5) * .06, p = P(th, RR + (R() - .5) * 10), out = th;
      if (it[0] === 'bauble') bauble(c, R, p[0], p[1], it[3], it[2], 0, out + 1.5708);
      else if (it[0] === 'cone') cone(c, R, p[0], p[1], 15, th + 1.5708 + (R() - .5) * .6);
      else if (it[0] === 'holly') holly(c, R, p[0], p[1], th + (R() - .5) * 1.4, .95);
      else if (it[0] === 'berries') berries(c, R, p[0], p[1], 5);
      else poinsettia(c, R, p[0], p[1], 21, R() * 6);
    });
    foliage(c, R, path, 1.05, .5, true);

    /* fios de luzes enrolados */
    var strands = [{ ph: 0, a: 15 }, { ph: 2.4, a: 12 }], bulbs = [], cols = ['#ff3a2e', '#7dff4a', '#ffd34a', '#ff3a2e', '#7dff4a', '#5bc8ff'], idx = 0;
    strands.forEach(function (St, si) {
      var rad = function (th) { return RR + St.a * Math.sin(5 * th + St.ph) + 3 * Math.sin(11 * th + St.ph * 2); };
      c.strokeStyle = '#050a07'; c.lineWidth = 1.5; c.beginPath();
      for (var k = 0; k <= 360; k++) { var th = k / 360 * 6.2832, p = P(th, rad(th)); if (k) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke();
      for (var b = 0; b < 16; b++) {
        var th2 = (b + .5 + si * .5) / 16 * 6.2832, p2 = P(th2, rad(th2)), p3 = P(th2 + .02, rad(th2 + .02)), ang = Math.atan2(p3[1] - p2[1], p3[0] - p2[0]) + (R() < .5 ? 0 : Math.PI);
        if (Math.abs(((th2 + 1.5708) % 6.2832) - 3.1416) < 3.1416 - .5 || true) {
          c.save(); c.translate(p2[0], p2[1]); c.rotate(ang); c.fillStyle = '#16301f'; c.fillRect(-1, -2.6, 6, 5.2); c.fillStyle = '#c9a24a'; c.fillRect(-1, -2.8, 1.8, 5.6); c.restore();
          bulbs.push([p2[0] + Math.cos(ang) * 8, p2[1] + Math.sin(ang) * 8, ang, cols[(idx * 7 + si) % cols.length], idx % 2 ? 'b' : 'a']); idx++;
        }
      }
    });
    /* laço grande no alto */
    var bp = P(-1.5708, RR - 2);
    bow(c, bp[0], bp[1] + 6, 1.12, 0);

    var out = ['<style>.nw{position:relative;width:400px;height:400px}.nw>img{position:absolute;left:0;top:0;width:400px!important;height:400px!important;max-width:none!important;max-height:none!important;object-fit:fill!important;display:block;filter:drop-shadow(0 8px 10px rgba(0,0,0,.55))}',
      '.nw i{position:absolute;width:8px!important;height:12px!important;margin:-6px 0 0 -4px;border-radius:50% 50% 50% 50%/62% 62% 38% 38%;max-width:none!important;background:radial-gradient(circle at 40% 28%,#fff 0,var(--c) 45%,var(--c) 70%,#000 160%);box-shadow:0 0 4px 1px var(--c),0 0 14px 5px var(--c);animation:nwA 1.8s ease-in-out infinite}',
      '.nw i.b{animation-name:nwB}@keyframes nwA{0%,40%{opacity:1}56%,90%{opacity:.12}100%{opacity:1}}@keyframes nwB{0%,40%{opacity:.12}56%,90%{opacity:1}100%{opacity:.12}}</style>',
      '<div class="nw"><img alt="" src="' + cv.toDataURL('image/png') + '">'];
    bulbs.forEach(function (b) { out.push('<i class="' + b[4] + '" style="left:' + b[0].toFixed(1) + 'px;top:' + b[1].toFixed(1) + 'px;--c:' + b[3] + ';transform:rotate(' + (b[2] * 57.3 + 90 | 0) + 'deg)"></i>'); });
    out.push('</div>');
    return (wreathCache = out.join(''));
  }
  window.__wreathSVG = wreathHTML;

  function add(parent, el) { if (!parent) return; parent.appendChild(el); made.push(el); }
  function garlands() {
    made.filter(function (e) { return e.classList.contains('nt-g'); }).forEach(function (e) { e.remove(); });
    made = made.filter(function (e) { return e.isConnected; });
    var head = document.getElementById('head'), W = (head && head.offsetWidth) || root.clientWidth, small = W < 700;
    lastW = W;
    add(head, garland('nt-head', W, small, 2025, true, true));
    add(document.querySelector('footer'), garland('nt-foot', W, small, 77, false, false));
  }
  function mountWreath() {
    var lgo = document.querySelector('#fxIntro .fx-logo');
    if (!lgo || lgo.querySelector('.fx-wreath')) return;
    var el = document.createElement('div'); el.className = 'fx-wreath'; el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-noedit', '');
    el.innerHTML = wreathHTML(); lgo.insertBefore(el, lgo.firstChild); made.push(el);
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
    setTimeout(function () { if (on) mountWreath(); }, 0);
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
