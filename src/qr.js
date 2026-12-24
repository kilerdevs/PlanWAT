/* A small QR encoder for text the browser itself puts together (the link that moves settings to another device).
   The group's own code is drawn by the build (buildcore/qr.py); this one never leaves the browser, so nothing private
   is sent anywhere to be drawn. Byte mode, error correction L, versions 1-25: past that a phone camera struggles with
   a code on a screen. Checked module by module against python-qrcode (tests/qr.test.js). No DOM access. */
(function (/** @type {any} */ root) {
  'use strict';

  /* per version, from ISO/IEC 18004: error correction bytes per block, and the number of blocks, at level L */
  var ECC = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26];
  var BLOCKS = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12];
  var MAX_VERSION = ECC.length;

  /* the modules left for data once the fixed patterns are drawn, in bits */
  function rawBits(v) {
    var n = (16 * v + 128) * v + 64;
    if (v >= 2) {
      var a = Math.floor(v / 7) + 2;
      n -= (25 * a - 10) * a - 55;
      if (v >= 7) n -= 36;
    }
    return n;
  }
  function dataBytes(v) { return Math.floor(rawBits(v) / 8) - ECC[v - 1] * BLOCKS[v - 1]; }

  /* ---------- Reed-Solomon over GF(256) ---------- */
  function mul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) z = (z << 1) ^ ((z >>> 7) * 0x11d) ^ (((y >>> i) & 1) * x);
    return z;
  }
  function generator(degree) {
    var out = [], root = 1;
    for (var i = 0; i < degree; i++) out.push(i === degree - 1 ? 1 : 0);
    for (i = 0; i < degree; i++) {
      for (var j = 0; j < degree; j++) out[j] = mul(out[j], root) ^ (j + 1 < degree ? out[j + 1] : 0);
      root = mul(root, 2);
    }
    return out;
  }
  function remainder(data, gen) {
    var out = gen.map(function () { return 0; });
    data.forEach(function (b) {
      var f = b ^ out.shift();
      out.push(0);
      gen.forEach(function (g, i) { out[i] ^= mul(g, f); });
    });
    return out;
  }

  /* the text as data bytes: mode, length, bytes, terminator, padding */
  function dataOf(bytes, v) {
    var bits = [], room = dataBytes(v);
    var put = function (value, len) { for (var i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
    put(4, 4);
    put(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, room * 8 - bits.length));
    put(0, (8 - bits.length % 8) % 8);
    var out = [];
    for (var i = 0; i < bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (var pad = 0xec; out.length < room; pad ^= 0xec ^ 0x11) out.push(pad);
    return out;
  }
  /* split into blocks, add each block's correction bytes, interleave */
  function codewords(data, v) {
    var blocks = BLOCKS[v - 1], ecc = ECC[v - 1], raw = Math.floor(rawBits(v) / 8);
    var short = blocks - raw % blocks, len = Math.floor(raw / blocks) - ecc, gen = generator(ecc);
    var parts = [], at = 0, out = [], i;
    for (i = 0; i < blocks; i++) {
      var d = data.slice(at, at += len + (i < short ? 0 : 1));
      parts.push({ data: d, ecc: remainder(d, gen) });
    }
    for (i = 0; i <= len; i++) parts.forEach(function (p) { if (i < p.data.length) out.push(p.data[i]); });
    for (i = 0; i < ecc; i++) parts.forEach(function (p) { out.push(p.ecc[i]); });
    return out;
  }

  var MASKS = [
    function (x, y) { return (x + y) % 2; },
    function (x, y) { return y % 2; },
    function (x) { return x % 3; },
    function (x, y) { return (x + y) % 3; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2; },
    function (x, y) { return x * y % 2 + x * y % 3; },
    function (x, y) { return (x * y % 2 + x * y % 3) % 2; },
    function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; }
  ];

  function draw(words, v, mask) {
    var size = v * 4 + 17, grid = [], fixed = [], x, y, i;
    for (y = 0; y < size; y++) { grid.push(new Array(size).fill(false)); fixed.push(new Array(size).fill(false)); }
    var set = function (cx, cy, dark) { grid[cy][cx] = !!dark; fixed[cy][cx] = true; };
    for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), px = c[0] + dx, py = c[1] + dy;
        if (px >= 0 && px < size && py >= 0 && py < size) set(px, py, d !== 2 && d !== 4);
      }
    });
    if (v >= 2) {
      var n = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, pos = [6];
      for (i = n - 2; i >= 0; i--) pos.push(size - 7 - i * step);
      pos.forEach(function (ax, a) {
        pos.forEach(function (ay, b) {
          if ((a === 0 && b === 0) || (a === 0 && b === n - 1) || (a === n - 1 && b === 0)) return;
          for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        });
      });
    }
    /* format: level L (01) and the mask; version, from 7 up */
    var rem = 8 | mask;
    for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var format = ((8 | mask) << 10 | rem) ^ 0x5412;
    var bit = function (value, k) { return (value >>> k) & 1; };
    for (i = 0; i < 15; i++) {
      var a = i < 6 ? i : i < 8 ? i + 1 : size - 15 + i;       /* down column 8 */
      var b = i < 8 ? size - 1 - i : i === 8 ? 7 : 14 - i;     /* along row 8 */
      set(8, a, bit(format, i));
      set(b, 8, bit(format, i));
    }
    set(8, size - 8, true);
    if (v >= 7) {
      rem = v;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      var version = v << 12 | rem;
      for (i = 0; i < 18; i++) {
        var p = size - 11 + i % 3, q = Math.floor(i / 3);
        set(p, q, bit(version, i));
        set(q, p, bit(version, i));
      }
    }
    /* the data, two columns at a time from the right, up and down in turn */
    i = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var k = 0; k < size; k++) for (var j = 0; j < 2; j++) {
        x = right - j;
        y = ((right + 1) & 2) === 0 ? size - 1 - k : k;
        if (fixed[y][x]) continue;
        var on = i < words.length * 8 && bit(words[i >>> 3], 7 - (i & 7));
        i++;
        grid[y][x] = !!on !== (MASKS[mask](x, y) === 0);
      }
    }
    return grid;
  }

  /* how hard a masked code is to read: runs, 2x2 blocks, finder look-alikes, dark and light out of balance */
  function penalty(grid) {
    var size = grid.length, score = 0, dark = 0, x, y;
    var line = function (get) {
      var run = 0, last = null, text = '';
      for (var i = 0; i < size; i++) {
        var c = get(i);
        text += c ? 1 : 0;
        run = c === last ? run + 1 : 1;
        last = c;
        if (run === 5) score += 3; else if (run > 5) score++;
      }
      for (i = 0; i + 11 <= size; i++) {
        var part = text.substr(i, 11);
        if (part === '10111010000' || part === '00001011101') score += 40;
      }
    };
    var row = function (r) { return function (i) { return grid[r][i]; }; };
    var col = function (c) { return function (i) { return grid[i][c]; }; };
    for (y = 0; y < size; y++) { line(row(y)); line(col(y)); }
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) {
      if (grid[y][x]) dark++;
      if (x + 1 < size && y + 1 < size && grid[y][x] === grid[y][x + 1] && grid[y][x] === grid[y + 1][x] && grid[y][x] === grid[y + 1][x + 1]) score += 3;
    }
    return score + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
  }

  /* the code for `text` as rows of booleans (true is dark), or null when it is too long; `mask` is for the tests */
  function matrix(text, mask) {
    var bytes = Array.from(new TextEncoder().encode(text)), v = 1;
    while (v <= MAX_VERSION && bytes.length > dataBytes(v) - (v < 10 ? 2 : 3)) v++;
    if (v > MAX_VERSION) return null;
    var words = codewords(dataOf(bytes, v), v);
    if (mask !== undefined) return draw(words, v, mask);
    var best = null, low = Infinity;
    MASKS.forEach(function (_, m) {
      var grid = draw(words, v, m), score = penalty(grid);
      if (score < low) { low = score; best = grid; }
    });
    return best;
  }
  /* the dark modules as one SVG path, a rectangle per horizontal run; `quiet` is the empty margin in modules */
  function path(grid, quiet) {
    var out = '';
    grid.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        if (!row[x]) continue;
        var from = x;
        while (x + 1 < row.length && row[x + 1]) x++;
        out += 'M' + (from + quiet) + ' ' + (y + quiet) + 'h' + (x - from + 1) + 'v1h-' + (x - from + 1) + 'z';
      }
    });
    return out;
  }

  var PlanQR = { matrix: matrix, path: path };
  if (typeof module === 'object' && module.exports) module.exports = PlanQR;
  else root.PlanQR = PlanQR;
})(this);
