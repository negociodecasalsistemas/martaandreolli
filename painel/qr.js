/* Gerador de QR Code próprio (sem biblioteca externa, sem internet).
   Correção de erro nível M, modo byte (UTF-8), versões 1 a 10 (até 213 caracteres).
   QR.matrix(texto)          -> matriz [linha][coluna] de true/false (true = módulo escuro)
   QR.svg(texto, {dark})     -> string SVG com módulos quadrados de pontas retas (sem margem; ponha a margem na página)
   Usado pela comanda impressa e pela página de verificação. */
(function (root) {
  var ECC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  var NUM_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];

  function utf8(str) {
    var s = unescape(encodeURIComponent(String(str))), out = [];
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }
  function rawModules(ver) {
    var r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) { var n = Math.floor(ver / 7) + 2; r -= (25 * n - 10) * n - 55; if (ver >= 7) r -= 36; }
    return r;
  }
  function dataCodewords(ver) {
    return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];
  }

  /* Reed-Solomon em GF(256), polinômio 0x11D */
  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z;
  }
  function rsDivisor(deg) {
    var r = [], i, j;
    for (i = 0; i < deg - 1; i++) r.push(0);
    r.push(1);
    var root = 1;
    for (i = 0; i < deg; i++) {
      for (j = 0; j < r.length; j++) { r[j] = gfMul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      root = gfMul(root, 0x02);
    }
    return r;
  }
  function rsRemainder(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) {
      var f = b ^ r.shift(); r.push(0);
      div.forEach(function (c, i) { r[i] ^= gfMul(c, f); });
    });
    return r;
  }

  function encode(text) {
    var bytes = utf8(text), ver = 0, v;
    for (v = 1; v <= 10; v++) {
      var cc = v < 10 ? 8 : 16;
      if (4 + cc + bytes.length * 8 <= dataCodewords(v) * 8) { ver = v; break; }
    }
    if (!ver) throw new Error('Texto longo demais para o QR Code');
    var bits = [];
    var put = function (val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    var cap = dataCodewords(ver) * 8;
    put(0, Math.min(4, cap - bits.length));
    while (bits.length % 8) bits.push(0);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var data = [];
    for (var i = 0; i < bits.length; i += 8) {
      var x = 0; for (var k = 0; k < 8; k++) x = (x << 1) | bits[i + k];
      data.push(x);
    }
    return { ver: ver, words: interleave(data, ver) };
  }

  function interleave(data, ver) {
    var nb = NUM_BLOCKS[ver], eccLen = ECC_PER_BLOCK[ver], raw = Math.floor(rawModules(ver) / 8);
    var shortCount = nb - raw % nb, shortLen = Math.floor(raw / nb), blocks = [], div = rsDivisor(eccLen), k = 0;
    for (var i = 0; i < nb; i++) {
      var dat = data.slice(k, k + shortLen - eccLen + (i < shortCount ? 0 : 1)); k += dat.length;
      var ecc = rsRemainder(dat, div);
      if (i < shortCount) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var out = [];
    for (var c = 0; c < blocks[0].length; c++) {
      for (var j = 0; j < nb; j++) if (c !== shortLen - eccLen || j >= shortCount) out.push(blocks[j][c]);
    }
    return out;
  }

  function build(text) {
    var enc = encode(text), ver = enc.ver, size = ver * 4 + 17, i, j;
    var M = [], F = [];
    for (i = 0; i < size; i++) { M.push([]); F.push([]); for (j = 0; j < size; j++) { M[i].push(false); F[i].push(false); } }
    var setF = function (x, y, d) { M[y][x] = d; F[y][x] = true; };
    var bit = function (n, i) { return ((n >>> i) & 1) !== 0; };

    function formatBits(mask) {
      var d = mask, rem = d; /* nível M = 00 */
      for (var n = 0; n < 10; n++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var b = ((d << 10) | rem) ^ 0x5412, n2;
      for (n2 = 0; n2 <= 5; n2++) setF(8, n2, bit(b, n2));
      setF(8, 7, bit(b, 6)); setF(8, 8, bit(b, 7)); setF(7, 8, bit(b, 8));
      for (n2 = 9; n2 < 15; n2++) setF(14 - n2, 8, bit(b, n2));
      for (n2 = 0; n2 < 8; n2++) setF(size - 1 - n2, 8, bit(b, n2));
      for (n2 = 8; n2 < 15; n2++) setF(8, size - 15 + n2, bit(b, n2));
      setF(8, size - 8, true);
    }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) setF(x, y, dist !== 2 && dist !== 4);
      }
    }
    function align(cx, cy) {
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) setF(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    /* padrões fixos */
    for (i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    if (ver > 1) {
      var n = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2, pos = [6];
      for (var p = size - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
        align(pos[i], pos[j]);
      }
    }
    formatBits(0);
    if (ver >= 7) {
      var rem = ver;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      var vb = (ver << 12) | rem;
      for (i = 0; i < 18; i++) {
        var a = size - 11 + i % 3, b2 = Math.floor(i / 3);
        setF(a, b2, bit(vb, i)); setF(b2, a, bit(vb, i));
      }
    }
    /* dados em zigue-zague */
    var w = enc.words, idx = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) {
        var x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!F[y][x] && idx < w.length * 8) { M[y][x] = bit(w[idx >>> 3], 7 - (idx & 7)); idx++; }
      }
    }
    function mask(m) {
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        var inv;
        switch (m) {
          case 0: inv = (x + y) % 2 === 0; break;
          case 1: inv = y % 2 === 0; break;
          case 2: inv = x % 3 === 0; break;
          case 3: inv = (x + y) % 3 === 0; break;
          case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: inv = x * y % 2 + x * y % 3 === 0; break;
          case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break;
          default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0;
        }
        if (inv && !F[y][x]) M[y][x] = !M[y][x];
      }
    }
    function penalty() {
      var s = 0, y, x, run, k;
      var line = function (get) {
        var l = [], t;
        for (t = 0; t < size; t++) l.push(get(t) ? 1 : 0);
        var r = 1, sc = 0;
        for (t = 1; t <= size; t++) {
          if (t < size && l[t] === l[t - 1]) r++; else { if (r >= 5) sc += 3 + (r - 5); r = 1; }
        }
        var str = l.join('');
        var re = /(?=(10111010000|00001011101))/g, mm;
        while ((mm = re.exec(str))) { sc += 40; re.lastIndex = mm.index + 1; }
        return sc;
      };
      for (y = 0; y < size; y++) s += line(function (t) { return M[y][t]; });
      for (x = 0; x < size; x++) s += line(function (t) { return M[t][x]; });
      for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) if (M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) s += 3;
      var dark = 0; for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (M[y][x]) dark++;
      s += (Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1) * 10;
      return s;
    }
    var best = 0, bestP = Infinity;
    for (var m = 0; m < 8; m++) {
      mask(m); formatBits(m);
      var pen = penalty(); if (pen < bestP) { bestP = pen; best = m; }
      mask(m);
    }
    mask(best); formatBits(best);
    return M;
  }

  function svg(text, o) {
    o = o || {};
    var M = build(text), n = M.length, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (M[y][x]) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="QR Code"'
      + (o.attrs ? ' ' + o.attrs : '') + '><path fill="' + (o.dark || '#16120f') + '" d="' + d + '"/></svg>';
  }

  var api = { matrix: build, svg: svg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.QR = api;
})(this);
