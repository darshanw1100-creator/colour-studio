// Colour science, hair direction, highlight placement and rendering. No DOM except canvas pixels.
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const LIN = new Float32Array(256).map((_, i) => { i /= 255; return i <= .04045 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4; });
const gam = x => x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055;
const GAM = new Uint8ClampedArray(4097).map((_, i) => gam(i / 4096) * 255 + .5);
const enc = x => x <= 0 ? 0 : x >= 1 ? 255 : GAM[(x * 4096) | 0];

function rgbToOk(r, g, b) { // linear rgb in
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b),
    m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b),
    s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function okToRgb(L, a, b) { // linear rgb out
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}
function okHex([L, a, b]) {
  let c; for (let k = 1; k > 0; k -= .05) { c = okToRgb(L, a * k, b * k); if (Math.min(...c) > -.002 && Math.max(...c) < 1.002) break; }
  return '#' + c.map(x => enc(x).toString(16).padStart(2, '0')).join('');
}
function hexOk(h) { const n = parseInt(h.slice(1), 16); return rgbToOk(LIN[n >> 16], LIN[n >> 8 & 255], LIN[n & 255]); }
// Pigments absorb light, so a mix is a weighted geometric mean of reflectance, not an average of screen colours.
function mixHex(parts) {
  const t = parts.reduce((s, p) => s + p.parts, 0) || 1, o = [0, 0, 0];
  for (const p of parts) { const n = parseInt(p.hex.slice(1), 16); [n >> 16, n >> 8 & 255, n & 255].forEach((v, i) => o[i] += Math.log(Math.max(LIN[v], .0015)) * p.parts / t); }
  return '#' + o.map(x => enc(Math.exp(x)).toString(16).padStart(2, '0')).join('');
}

function boxBlur(src, w, h, r) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) { let s = 0, k = y * w; for (let i = -r; i <= r; i++) s += src[k + clamp(i, 0, w - 1)];
    for (let x = 0; x < w; x++) { t[k + x] = s / n; s += src[k + Math.min(w - 1, x + r + 1)] - src[k + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) s += t[clamp(i, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) { o[y * w + x] = s / n; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  return o;
}
// Guided filter: pulls the soft model mask onto real hair edges.
function refine(mask, L, w, h) {
  const r = Math.max(3, Math.round(w / 110)), e = .0012, N = w * h, mul = (a, b) => { const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = a[i] * b[i]; return o; };
  const mI = boxBlur(L, w, h, r), mP = boxBlur(mask, w, h, r), II = boxBlur(mul(L, L), w, h, r), IP = boxBlur(mul(L, mask), w, h, r), a = new Float32Array(N), b = new Float32Array(N);
  for (let i = 0; i < N; i++) { a[i] = (IP[i] - mI[i] * mP[i]) / (II[i] - mI[i] * mI[i] + e); b[i] = mP[i] - a[i] * mI[i]; }
  const A = boxBlur(a, w, h, r), B = boxBlur(b, w, h, r), o = new Float32Array(N);
  for (let i = 0; i < N; i++) o[i] = smooth(.25, .85, A[i] * L[i] + B[i]);
  return o;
}

class Photo {
  constructor(imageData) {
    const { width: w, height: h, data } = imageData, N = w * h;
    Object.assign(this, { w, h, N, src: data, L: new Float32Array(N), A: new Float32Array(N), B: new Float32Array(N), mask: new Float32Array(N) });
    for (let i = 0; i < N; i++) { const c = rgbToOk(LIN[data[i * 4]], LIN[data[i * 4 + 1]], LIN[data[i * 4 + 2]]); this.L[i] = c[0]; this.A[i] = c[1]; this.B[i] = c[2]; }
  }
  setMask(m, raw) { this.mask = raw ? refine(m, this.L, this.w, this.h) : m; this.analyse(); }

  analyse() {
    const { w, h, N, L, mask } = this; let n = 0, s = 0, s2 = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, sx = 0;
    const rows = new Float32Array(h), cols = new Float32Array(w);
    for (let i = 0; i < N; i++) if (mask[i] > .5) { n++; s += L[i]; s2 += L[i] * L[i]; rows[(i / w) | 0]++; cols[i % w]++; sx += i % w; }
    this.found = n / N; if (n < N * .004) { this.ready = false; return; }
    const cut = (a, t) => { let c = 0; for (let i = 0; i < a.length; i++) { c += a[i]; if (c >= t * n) return i; } return a.length - 1; };
    y0 = cut(rows, .004); y1 = cut(rows, .992); x0 = cut(cols, .004); x1 = cut(cols, .996);
    this.mean = s / n; this.sd = Math.sqrt(Math.max(1e-6, s2 / n - this.mean ** 2)); this.box = { x0, x1, y0, y1, cx: sx / n };
    this.lo = null; this.findSkin(); this.flow(); this.ready = true;
  }

  findSkin() { // largest skin-coloured patch framed by the hair
    const { w, h, src, mask, box } = this, q = Math.max(3, Math.round(w / 110)), W = Math.floor(w / q), H = Math.floor(h / q), g = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = x * q, Y = y * q, i = Y * w + X; if (X < box.x0 || X > box.x1 || Y < box.y0 || mask[i] > .15) continue;
      const r = src[i * 4], G = src[i * 4 + 1], b = src[i * 4 + 2], cb = 128 - .169 * r - .331 * G + .5 * b, cr = 128 + .5 * r - .419 * G - .081 * b;
      if (cb > 75 && cb < 130 && cr > 131 && cr < 180 && r > 45) g[y * W + x] = 1;
    }
    let best = []; for (let i = 0; i < g.length; i++) if (g[i] === 1) { const st = [i], c = []; g[i] = 2; while (st.length) { const k = st.pop(); c.push(k); const x = k % W; for (const j of [x && k - 1, x < W - 1 && k + 1, k - W, k + W]) if (g[j] === 1) { g[j] = 2; st.push(j); } } if (c.length > best.length) best = c; }
    this.face = null; if (best.length < 12) { this.skin = null; return; }
    // Trim to the face: from its top down about 1.3 face widths, so neck and shoulders do not count.
    const top = Math.min(...best.map(k => (k / W) | 0)), xs = best.filter(k => ((k / W) | 0) < top + H * .2).map(k => k % W).sort((a, b) => a - b), fw = Math.max(4, xs[Math.floor(xs.length * .97)] - xs[Math.floor(xs.length * .03)]);
    const f = best.filter(k => ((k / W) | 0) <= top + fw * 1.35), cx = f.reduce((s, k) => s + k % W, 0) / f.length, cy = top + fw * .7;
    this.face = { x: cx * q, y: cy * q, r: fw * q / 2, top: top * q };
    this.skinFrom(f.filter(k => Math.abs((k / W | 0) - cy) < fw * .45).map(k => ((k / W) | 0) * q * w + (k % W) * q));
  }
  skinFrom(ix) { if (!ix.length) return; const s = ix.slice().sort((a, b) => this.L[a] - this.L[b]).slice(Math.floor(ix.length * .35), Math.ceil(ix.length * .8)), o = [0, 0, 0]; for (const i of s) for (let c = 0; c < 3; c++) o[c] += LIN[this.src[i * 4 + c]] / s.length; this.skin = readSkin(o); }
  skinAt(X, Y) { const r = Math.round(this.w / 45), ix = []; for (let y = -r; y <= r; y += 2) for (let x = -r; x <= r; x += 2) { const a = X + x | 0, b = Y + y | 0; if (a >= 0 && b >= 0 && a < this.w && b < this.h) ix.push(b * this.w + a); } this.skinFrom(ix); }

  flow() { // follow the strands, so streaks and smoothing run the way the hair falls
    const { w, h, L, mask, box } = this, q = 2, W = this.fw = w >> 1, H = this.fh = h >> 1, N = W * H, l = new Float32Array(N), m = new Float32Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * q * w + x * q; l[y * W + x] = (L[i] + L[i + 1] + L[i + w] + L[i + w + 1]) / 4; m[y * W + x] = mask[i]; }
    let c = new Float32Array(N), s = new Float32Array(N); const e = new Float32Array(N);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (m[i] < .3) continue; const gx = l[i + 1] - l[i - 1], gy = l[i + W] - l[i - W]; c[i] = (gx * gx - gy * gy) * m[i]; s[i] = 2 * gx * gy * m[i]; e[i] = (gx * gx + gy * gy) * m[i]; }
    const r = Math.max(3, Math.round(W / 60)); c = boxBlur(boxBlur(c, W, H, r), W, H, r); s = boxBlur(boxBlur(s, W, H, r), W, H, r); const E = boxBlur(boxBlur(e, W, H, r), W, H, r);
    const vx = new Float32Array(N), vy = new Float32Array(N), cx = (this.face ? this.face.x : box.cx) / q, cy = box.y0 / q, bw = (box.x1 - box.x0) / q;
    for (let i = 0; i < N; i++) { if (m[i] < .05) continue; const x = i % W, y = (i / W) | 0; let px = (x - cx) * .9, py = Math.max(4, y - cy) + bw * .12; const pl = Math.hypot(px, py); px /= pl; py /= pl;
      const k = 1 / (E[i] + 1e-7), pw = .3, C = c[i] * k + pw * (py * py - px * px), S = s[i] * k - pw * 2 * px * py, t = .5 * Math.atan2(S, C) + Math.PI / 2; let a = Math.cos(t), b = Math.sin(t); if (b < 0) { a = -a; b = -b; } vx[i] = a; vy[i] = b; }
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, n1 = new Float32Array(N).map(rnd), n2 = boxBlur(new Float32Array(N).map(rnd), W, H, Math.max(1, Math.round(W / 220)));
    const run = Math.round(Math.max(W, H) / 5), fine = new Float32Array(N), wide = new Float32Array(N), sm = new Float32Array(N);
    for (let i = 0; i < N; i++) { if (m[i] < .05) continue; let a = 0, b = 0, d = 0, k = 0, kd = 0;
      for (const dir of [1, -1]) { let x = i % W + .5, y = ((i / W) | 0) + .5, ox = 0, oy = 0; for (let j = 0; j < run; j++) { const p = (y | 0) * W + (x | 0); if (x < 0 || y < 0 || x >= W || y >= H || m[p] < .05) break; a += n1[p]; b += n2[p]; k++; if (j < 14) { d += l[p]; kd++; } let ux = vx[p], uy = vy[p]; if (!j) { ux *= dir; uy *= dir; } else if (ux * ox + uy * oy < 0) { ux = -ux; uy = -uy; } x += ux; y += uy; ox = ux; oy = uy; } }
      fine[i] = a / k; wide[i] = b / k; sm[i] = d / kd; }
    const norm = f => { const v = []; for (let i = 0; i < N; i += 3) if (m[i] > .5) v.push(f[i]); v.sort((a, b) => a - b); const o = new Float32Array(N), n = v.length; for (let i = 0; i < N; i++) if (m[i] > .05) { let a = 0, b = n; while (a < b) { const c = a + b >> 1; v[c] < f[i] ? a = c + 1 : b = c; } o[i] = a / n; } return o; };
    this.fine = norm(fine); this.wide = norm(wide); this.sm = sm;
  }
  up(f, x, y) { const W = this.fw, H = this.fh, X = clamp(x / 2 - .25, 0, W - 1.01), Y = clamp(y / 2 - .25, 0, H - 1.01), a = X | 0, b = Y | 0, u = X - a, v = Y - b, i = b * W + a; return (f[i] * (1 - u) + f[i + 1] * u) * (1 - v) + (f[i + W] * (1 - u) + f[i + W + 1] * u) * v; }

  // Where the highlight goes, 0..1
  place(style, x, y, amt) {
    const { box, face } = this, v = clamp((y - box.y0) / (box.y1 - box.y0)), cut = 1 - amt, st = (f, k, soft) => { const c = 1 - (1 - cut) * k; return smooth(c - soft, c + soft, this.up(f, x, y)); };
    switch (style) {
      case 'highlights': return st(this.wide, .8, .34) * (.5 + .5 * st(this.fine, 1.3, .4)) * smooth(.01, .1, v);
      case 'babylights': return st(this.fine, .85, .32) * .85;
      case 'balayage': return Math.max(st(this.wide, 1.2 * smooth(.05, .8, v), .4) * (.55 + .45 * st(this.fine, 1.3, .4)), smooth(.6, 1, v) * .85) * smooth(.08, .5, v);
      case 'ombre': return smooth(.75 - amt * .5, 1.05 - amt * .4, v + (this.up(this.wide, x, y) - .5) * .14);
      case 'dip': return smooth(.95 - amt * .4, .99 - amt * .4, v + (this.up(this.fine, x, y) - .5) * .06);
      case 'face': { if (!face) return 0; const d = Math.hypot((x - face.x) / 1, (y - face.y) * .62) / face.r, side = smooth(.35, .7, Math.abs(x - face.x) / face.r); return (1 - smooth(1.15 + amt * .25, 1.35 + amt * .55, d)) * side * (.55 + .45 * st(this.wide, 1.4, .25)); }
      case 'chunky': return st(this.wide, .7, .03);
      default: return 0;
    }
  }

  prep() { // split the photo's light into broad shading and strand detail, so dark hair keeps depth when it goes lighter
    const { w, h, N, L, mask } = this, r = Math.max(4, Math.round(w / 40)), a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = L[i] * mask[i];
    const p = boxBlur(boxBlur(a, w, h, r), w, h, r), q = boxBlur(boxBlur(mask, w, h, r), w, h, r), lo = this.lo = new Float32Array(N), v = [];
    let d = 0, n = 0, e = 0; for (let i = 0; i < N; i++) { lo[i] = q[i] > .02 ? p[i] / q[i] : this.mean; if (mask[i] > .6) { const t = L[i] - lo[i]; d += t * t; e += (lo[i] - this.mean) ** 2; n++; if (i % 5 === 0) v.push(L[i]); } }
    v.sort((a, b) => a - b); this.hi = v[Math.floor(v.length * .96)] || 1; this.sdHi = Math.sqrt(d / n) + 1e-4; this.sdLo = Math.sqrt(e / n) + 1e-4;
  }

  render(out, o) { // o: base, high (oklab or null), style, amount, strength, shine, smoothness
    const { w, N, L, A, B, mask, src, mean, box } = this; out.set(src); if (!this.ready) return; if (!this.lo) this.prep();
    const str = o.strength, amt = clamp(o.amount * 1.15, 0, .97), H = box.y1 - box.y0;
    const tune = c => c && { c, gl: clamp((.055 + .095 * c[0]) / this.sdLo, .7, 1.9), gh: clamp((.03 + .05 * c[0]) / this.sdHi, .85, 3), st: .05 + .1 * c[0] };
    const base = tune(o.base), high = tune(o.high);
    for (let i = 0; i < N; i++) {
      const m = mask[i]; if (m < .01) continue; const x = i % w, y = (i / w) | 0; let l = L[i], a = A[i], b = B[i], hi = l - this.lo[i];
      const fi = this.up(this.fine, x, y) - .5, wi = this.up(this.wide, x, y) - .5, spec = smooth(this.hi, this.hi + .22, l), lo = clamp(this.lo[i] - mean, -.3, .22);
      if (o.smoothness || o.shine) { const s = this.up(this.sm, x, y); if (s > 0) { const d = (s - l) * o.smoothness * .8 * m; l += d; hi += d; if (o.shine) { const g = o.shine * m * (.5 * Math.max(0, s - mean) + .02); l += g; hi += g; } } }
      const paint = ({ c, gl, gh, st }, k, root) => {
        // Real strands vary in depth and tone: roots stay deeper, some strands take more colour than others.
        let nl = c[0] + lo * gl + clamp(hi, -.2, .25) * gh + (fi * .75 + wi * .5) * st - .015 - root * .14 * c[0] + spec * .07;
        nl = clamp(nl, .05, .95); const deep = clamp((c[0] - nl) / .2, -1, 1), q = clamp(1 + deep * .1 - spec * .15, .6, 1.1) * clamp(nl / (c[0] * .92), 0, 1), rot = deep * -.1 + wi * .09, ca = Math.cos(rot), sa = Math.sin(rot);
        l += (nl - l) * k; a += ((c[1] * ca - c[2] * sa) * q - a) * k; b += ((c[1] * sa + c[2] * ca) * q - b) * k; };
      const root = 1 - smooth(0, .16, (y - box.y0) / H);
      if (base) paint(base, m * str, root * .8);
      if (high) { const p = this.place(o.style, x, y, amt); if (p > .004) paint(high, m * str * p * (.72 + .28 * smooth(-.35, .1, fi)), 0); }
      const c = okToRgb(l, a, b); out[i * 4] = enc(c[0]); out[i * 4 + 1] = enc(c[1]); out[i * 4 + 2] = enc(c[2]);
    }
  }
}

function readSkin(lin) {
  const X = (.4124 * lin[0] + .3576 * lin[1] + .1805 * lin[2]) / .9505, Y = .2126 * lin[0] + .7152 * lin[1] + .0722 * lin[2], Z = (.0193 * lin[0] + .1192 * lin[1] + .9505 * lin[2]) / 1.089, f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const L = 116 * f(Y) - 16, a = 500 * (f(X) - f(Y)), b = 200 * (f(Y) - f(Z)), ita = Math.atan2(L - 50, b) * 180 / Math.PI, hue = Math.atan2(b, a) * 180 / Math.PI;
  return { hex: '#' + lin.map(x => enc(x).toString(16).padStart(2, '0')).join(''), depth: ita > 41 ? 'Light' : ita > 24 ? 'Medium' : ita > -5 ? 'Tan' : 'Deep', tone: hue > 63 ? 'Warm' : hue < 50 ? 'Cool' : 'Neutral' };
}
