// The leftover view: a page picture of the marked drawings with every counted symbol faded and its circle and number
// taken off, so a device the count missed stands out. The takeoff PC sends where each mark is (its centre, in page
// points) but not the size of its circle or where its number went, so both are found on the picture: the circle by
// its colour (or, for a black or grey code, as a dark circle) around the centre, and the number by its letter shapes
// at the spots the marking tool tries round the circle.
(function () {
  'use strict';
  const FADE = 0.12;      // the share of a counted symbol's ink left showing
  const MIN_R = 1.5;      // points: the smallest and largest circle looked for
  const MAX_R = 40;
  const SIZES = [2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10.5, 12, 14, 16, 18, 20];   // label sizes tried, in points

  function rgbOf(hex) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ''));
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [201, 47, 38];
  }
  function hsv(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h / 6, mx ? d / mx : 0, mx / 255];
  }
  const hueGap = (a, b) => { const x = Math.abs(a - b); return Math.min(x, 1 - x); };

  // The ink of one code: its colour, or for a black or grey code dark ink without much colour. hit is strict, for
  // finding; edge is loose, to take off the pale edge of a line too.
  function inkTest(hex) {
    const [h, s, v] = hsv(...rgbOf(hex));
    if (s < 0.25) {
      const top = Math.max(150, v * 255 + 60);
      return { dark: true, hit: (r, g, b) => (r + g + b) / 3 < top && hsv(r, g, b)[1] < 0.4, edge: (r, g, b) => (r + g + b) / 3 < top + 40 && hsv(r, g, b)[1] < 0.4 };
    }
    const tol = v < 0.6 ? 0.09 : 0.07;
    return {
      dark: false,
      hit: (r, g, b) => { const q = hsv(r, g, b); return q[1] >= 0.3 && q[2] >= 0.18 && hueGap(q[0], h) <= tol; },
      edge: (r, g, b) => { const q = hsv(r, g, b); return q[1] >= 0.1 && hueGap(q[0], h) <= tol * 1.6; }
    };
  }

  // A label drawn as the marking tool draws it (a bold face), size in pixels: its width, and the pixels it covers
  // (ink) and leaves clear (bg), from the top left of a box whose baseline is at base.
  let pen = null;
  const glyphs = new Map();
  function glyph(label, px) {
    const key = label + '|' + px.toFixed(2);
    if (glyphs.has(key)) return glyphs.get(key);
    if (!pen) pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const font = 'bold ' + px.toFixed(2) + 'px Helvetica, Arial, sans-serif';
    pen.font = font;
    const tw = pen.measureText(label).width;
    const W = Math.ceil(tw) + 4, base = Math.ceil(px) + 2, H = base + Math.ceil(px * 0.3) + 2;
    pen.canvas.width = W;
    pen.canvas.height = H;
    pen.font = font;
    pen.fillStyle = '#000';
    pen.textBaseline = 'alphabetic';
    pen.fillText(label, 2, base);
    const a = pen.getImageData(0, 0, W, H).data;
    const ink = [], near = [], bg = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const v = a[(y * W + x) * 4 + 3];
        if (v > 120) ink.push(x, y);
        if (v > 8) near.push(x, y);
        else bg.push(x, y);
      }
    }
    const out = { tw, W, H, base, ink, near, bg };
    glyphs.set(key, out);
    return out;
  }

  // px: the picture's pixels (RGBA), w and h its size in pixels; page: { w, h, marks: [{ label, code, x, y }] } in
  // points; codes: { code: { colour } }. Changes px in place and returns how many circles and numbers it found and
  // the marks it could not find.
  function hide(px, w, h, page, codes, debug) {
    const s = w / page.w;
    const at = (x, y) => ((Math.round(y) * w + Math.round(x)) << 2);
    const inside = (x, y) => x >= 0 && y >= 0 && x < w - 0.5 && y < h - 0.5;
    const hitAt = (test, x, y) => { if (!inside(x, y)) return false; const i = at(x, y); return test.hit(px[i], px[i + 1], px[i + 2]); };
    // The share of the points of a circle of radius r (pixels) around (cx, cy) that carry the code's ink, with slack
    // pixels either side, as the line is thin and the centre is rounded.
    function onCircle(test, cx, cy, r, slack) {
      const n = Math.max(32, Math.ceil(2 * Math.PI * r / 1.5));
      let hit = 0, seen = 0;
      for (let k = 0; k < n; k++) {
        const a = 2 * Math.PI * k / n, c = Math.cos(a), d = Math.sin(a);
        if (!inside(cx + r * c, cy + r * d)) continue;
        seen++;
        if (hitAt(test, cx + r * c, cy + r * d) || (slack && (hitAt(test, cx + (r - 1) * c, cy + (r - 1) * d) || hitAt(test, cx + (r + 1) * c, cy + (r + 1) * d)))) hit++;
      }
      return seen > n / 2 ? hit / seen : 0;
    }
    const marks = page.marks || [];
    const found = marks.map((m) => {
      const test = inkTest((codes[m.code] || {}).colour);
      const cx = m.x * s, cy = m.y * s;
      const scores = [];
      for (let r = Math.max(2, Math.floor(MIN_R * s)); r <= Math.ceil(MAX_R * s); r++) scores.push([r, onCircle(test, cx, cy, r, true)]);
      return { m, test, cx, cy, scores };
    });
    // A coloured circle is the radius with the most of its colour. A dark one is the largest radius with nearly as much
    // dark ink as the best, as the symbol inside may be dark too. Circles are first taken where they are plain, which
    // gives the size the marking tool used on the page; then the rest are looked for near that size, with less of the
    // line showing, as crowded pages draw circles over each other.
    function pick(f, lo, hi, need) {
      const list = f.scores.filter(([r]) => r >= lo && r <= hi);
      if (!list.length) return null;
      const best = Math.max(...list.map(([, v]) => v));
      if (best < need) return null;
      const r = f.test.dark ? Math.max(...list.filter(([, v]) => v >= best * 0.92).map(([r2]) => r2)) : list.find(([, v]) => v === best)[0];
      // The line's two edges: the radii in and out that still carry a fair share of it, read without slack.
      const exact = onCircle(f.test, f.cx, f.cy, r, false) || best;
      let lo2 = r, hi2 = r;
      for (let r2 = r - 1; r2 >= Math.max(1, r - 2 * s - 1); r2--) { if (onCircle(f.test, f.cx, f.cy, r2, false) >= exact * 0.3) lo2 = r2; else break; }
      for (let r2 = r + 1; r2 <= r + 2 * s + 1; r2++) { if (onCircle(f.test, f.cx, f.cy, r2, false) >= exact * 0.3) hi2 = r2; else break; }
      return { r, lo: lo2, hi: hi2 };
    }
    found.forEach((f) => { if (!f.test.dark) f.ring = pick(f, 0, Infinity, 0.5); });
    const plain = found.filter((f) => f.ring).map((f) => f.ring.r).sort((a, b) => a - b);
    const usual = plain.length ? plain[plain.length >> 1] : 0;
    found.forEach((f) => {
      // A circle far from that size is most likely the symbol inside, drawn in a near colour: the circle is looked for
      // near the size, and the first find kept only when nothing is there.
      if (f.ring && usual && f.ring.r >= usual * 0.6 && f.ring.r <= usual * 1.6) return;
      const near = usual ? pick(f, usual * 0.6, usual * 1.6, f.test.dark ? 0.5 : 0.3) : null;
      f.ring = near || f.ring || (usual ? null : pick(f, 0, Infinity, f.test.dark ? 0.72 : 0.42));
    });

    // The number: the spots the marking tool tries round the circle (left end of the baseline, in points), and how well
    // the label's letters lie on the ink there: the share of its letter pixels with the code's ink at or next to them,
    // less the share of the clear pixels around them that carry it.
    function spots(f, r, size, g) {
      const x = f.m.x, y = f.m.y, tw = g.tw / s, hh = size * 0.82;
      const c = [[x + r + 1.5, y + hh / 2], [x + r * 0.7 + 1.5, y - r * 0.7 - 1], [x + r * 0.7 + 1.5, y + r * 0.7 + hh],
        [x - tw / 2, y - r - 2], [x - tw / 2, y + r + hh + 1], [x - r - 1.5 - tw, y + hh / 2],
        [x - r * 0.7 - 1.5 - tw, y - r * 0.7 - 1], [x - r * 0.7 - 1.5 - tw, y + r * 0.7 + hh]];
      return c.filter(([x0, bl]) => x0 >= 3 && x0 + tw <= page.w - 3 && bl - hh >= 3 && bl + 1 <= page.h - 3);
    }
    const looseAt = (test, x, y) => { if (!inside(x, y)) return false; const i = at(x, y); return test.edge(px[i], px[i + 1], px[i + 2]); };
    function fit(test, g, ox, oy) {
      let inkHit = 0, bgHit = 0;
      for (let k = 0; k < g.ink.length; k += 2) {
        const x = ox + g.ink[k], y = oy + g.ink[k + 1];
        if (looseAt(test, x, y)) inkHit++;
        else if (looseAt(test, x + 1, y) || looseAt(test, x - 1, y) || looseAt(test, x, y + 1) || looseAt(test, x, y - 1)) inkHit += 0.5;
      }
      for (let k = 0; k < g.bg.length; k += 2) if (hitAt(test, ox + g.bg[k], oy + g.bg[k + 1])) bgHit++;
      const a = g.ink.length ? inkHit / (g.ink.length / 2) : 0;
      const b = g.bg.length ? bgHit / (g.bg.length / 2) : 0;
      return { a, v: a - b };
    }
    function placements(f, sizes) {
      const r = (f.ring ? f.ring.r : usual) / s;
      const out = [];
      for (const size of sizes) {
        const g = glyph(f.m.label, size * s);
        for (const [x0, bl] of spots(f, r, size, g)) {
          const ox = Math.round(x0 * s) - 2, oy = Math.round(bl * s) - g.base;
          const q = fit(f.test, g, ox, oy);
          out.push({ v: q.v, a: q.a, g, ox, oy, size });
        }
      }
      return out;
    }
    const good = (b) => b && b.a >= 0.6 && b.v >= 0.35;
    const best = (list) => list.reduce((m, b) => (!m || b.v > m.v ? b : m), null);
    // The marking tool uses one label size on a page: it is read from the first plain circles, then used for all.
    const votes = new Map();
    found.filter((f) => f.ring && !f.test.dark).slice(0, 24).forEach((f) => {
      const b = best(placements(f, SIZES));
      if (good(b)) votes.set(b.size, (votes.get(b.size) || 0) + 1);
    });
    const size = [...votes.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k)[0];
    const sizes = size ? SIZES.filter((z) => z >= size * 0.85 && z <= size * 1.18) : SIZES;
    // Two labels never share a place: next to each other, one label's letters can pass for another's (DR-71 for DR-72),
    // so the places are given out best fit first, and a label whose best place is taken gets its next best.
    const all = [];
    found.forEach((f, k) => { if (f.ring || usual) placements(f, sizes).forEach((b) => { if (good(b)) all.push(Object.assign(b, { k })); }); });
    all.sort((a, b) => b.v - a.v);
    const labels = found.map(() => null);
    const taken = [];
    const overlap = (a, b) => {
      const x = Math.min(a.ox + a.g.W, b.ox + b.g.W) - Math.max(a.ox, b.ox), y = Math.min(a.oy + a.g.H, b.oy + b.g.H) - Math.max(a.oy, b.oy);
      return x > 0 && y > 0 ? (x * y) / Math.min(a.g.W * a.g.H, b.g.W * b.g.H) : 0;
    };
    for (const b of all) {
      if (labels[b.k] || taken.some((t) => overlap(t, b) > 0.3)) continue;
      labels[b.k] = b;
      taken.push(b);
    }

    // Taking off: the circle's own line and the number's letters go white, and so does the pale edge JPEG leaves round
    // them; drawing lines that cross them stay. What lies inside the circle, the counted symbol, is faded. A dark code's
    // line and letters share the drawing's ink, so all of it there is faded instead.
    const fade = (i) => { for (let c = 0; c < 3; c++) px[i + c] = 255 - (255 - px[i + c]) * FADE; };
    function off(f, i) {
      if (f.test.dark) { fade(i); return; }
      if (f.test.edge(px[i], px[i + 1], px[i + 2])) px[i] = px[i + 1] = px[i + 2] = 255;
      else if (px[i] + px[i + 1] + px[i + 2] > 450) fade(i);
    }
    // Where a coloured circle or number crossed a wall or a line, the line goes on through: a pixel taken off looks
    // across, down and along both diagonals for the nearest pixels either side that are not the mark's colour (as read
    // before any change); where both are dark, it takes their mean.
    const orig = px.slice();
    const reach = Math.ceil(2.5 * s) + 3;
    const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
    function under(f, x, y) {
      let best = null;
      for (const [dx, dy] of DIRS) {
        const ends = [];
        for (const sg of [1, -1]) {
          for (let k = 1; k <= reach; k++) {
            const xx = x + sg * dx * k, yy = y + sg * dy * k;
            if (!inside(xx, yy)) break;
            const i = at(xx, yy);
            if (f.test.edge(orig[i], orig[i + 1], orig[i + 2])) continue;
            ends.push([i, k]);
            break;
          }
        }
        if (ends.length < 2) continue;
        const [[i, k1], [j, k2]] = ends;
        const dark = (q) => orig[q] + orig[q + 1] + orig[q + 2] < 420;
        if (!dark(i) || !dark(j)) continue;
        if (!best || k1 + k2 < best.k) best = { k: k1 + k2, c: [(orig[i] + orig[j]) >> 1, (orig[i + 1] + orig[j + 1]) >> 1, (orig[i + 2] + orig[j + 2]) >> 1] };
      }
      return best && best.c;
    }
    function take(f, i, x, y) {
      const was = !f.test.dark && f.test.edge(px[i], px[i + 1], px[i + 2]) && under(f, x, y);
      if (was) { px[i] = was[0]; px[i + 1] = was[1]; px[i + 2] = was[2]; } else off(f, i);
    }
    function clearRing(f, ring) {
      const R = ring.hi + 1, inner = Math.max(0, ring.lo - 1);
      for (let y = Math.max(0, Math.floor(f.cy - R)); y <= Math.min(h - 1, Math.ceil(f.cy + R)); y++) {
        for (let x = Math.max(0, Math.floor(f.cx - R)); x <= Math.min(w - 1, Math.ceil(f.cx + R)); x++) {
          const d = Math.hypot(x - f.cx, y - f.cy);
          if (d > R) continue;
          const i = (y * w + x) << 2;
          if (d < inner) fade(i); else take(f, i, x, y);
        }
      }
    }
    function clearLabel(f, b) {
      const done = new Set();
      for (let k = 0; k < b.g.near.length; k += 2) {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const x = b.ox + b.g.near[k] + dx, y = b.oy + b.g.near[k + 1] + dy;
          if (!inside(x, y)) continue;
          const i = at(x, y);
          if (done.has(i)) continue;
          done.add(i);
          take(f, i, Math.round(x), Math.round(y));
        }
      }
    }
    let rings = 0, guessed = 0, numbers = 0;
    const missed = [];
    found.forEach((f, k) => {
      if (f.ring) { rings++; clearRing(f, f.ring); }
      else if (usual) {
        // Not seen, perhaps under a note or another mark: the symbol at its place is faded all the same.
        guessed++;
        clearRing(Object.assign({}, f, { test: { dark: true } }), { r: usual, lo: usual + 2, hi: usual + 1 });
      }
      if (!f.ring) missed.push({ label: f.m.label, code: f.m.code, best: Math.round(100 * Math.max(0, ...f.scores.map(([, v]) => v))) });
      if (labels[k]) { numbers++; clearLabel(f, labels[k]); }
    });
    const out = { marks: marks.length, rings, guessed, labels: numbers, size: size || null, missed };
    if (debug) out.detail = found.map((f, k) => ({ label: f.m.label, r: f.ring && f.ring.r, lo: f.ring && f.ring.lo, hi: f.ring && f.ring.hi,
      at: labels[k] && [labels[k].ox, labels[k].oy, labels[k].size, +labels[k].a.toFixed(2), +labels[k].v.toFixed(2)] }));
    return out;
  }

  window.TakeoffLeftover = { hide };
})();
