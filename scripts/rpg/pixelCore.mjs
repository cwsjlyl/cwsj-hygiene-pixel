// ============================================================================
// v9 RPG Pixel Core — native 128×128 hand-tuned pixel-art renderer (zero deps)
// ----------------------------------------------------------------------------
// * Shapes (ellipse / rounded-rect / capsule / polygon) are rasterised into
//   masks, then shaded with a directional light using a distance-field bevel
//   and quantised into a hue-shifted 5-tone ramp (RPG / JRPG style).
// * Every part gets its own dark selective outline so overlapping parts stay
//   readable, and the final sprite receives a silhouette outline.
// * No anti-aliasing: every pixel is an exact palette colour.
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// ---------------------------------------------------------------------------
// Colour helpers
// ---------------------------------------------------------------------------
export function hexRgb(hex) {
  const s = hex.replace('#', '');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h * 360, s, l];
}

function hslToRgb([h, s, l]) {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Shift a hue towards a target hue by `amt` degrees (shortest direction). */
function hueToward(h, target, amt) {
  let d = ((target - h + 540) % 360) - 180;
  const step = Math.sign(d) * Math.min(Math.abs(d), amt);
  return h + step;
}

/**
 * Builds a hue-shifted RPG ramp from a base colour.
 * Shadows drift towards violet-blue, highlights towards warm yellow.
 * Returns { o: outline, d: deep, s: shade, b: base, l: light, h: highlight }.
 */
export function ramp(baseHex, opts = {}) {
  const [h, s, l] = rgbToHsl(hexRgb(baseHex));
  const sat = (v) => clamp01(v);
  const grey = s < 0.08;
  const shTarget = opts.warmShadow ? 10 : 250;
  const dpTarget = opts.warmShadow ? 355 : 255;
  const shadowHue = grey ? h : hueToward(h, shTarget, opts.warmShadow ? 14 : 22);
  const deepHue = grey ? h : hueToward(h, dpTarget, opts.warmShadow ? 22 : 34);
  const lightHue = grey ? h : hueToward(h, 55, 12);
  const hiHue = grey ? h : hueToward(h, 55, 20);
  const k = opts.contrast ?? 1;
  return {
    o: hslToRgb([deepHue, sat(s * 0.75 + (grey ? 0 : 0.1)), clamp01(Math.min(l * 0.32, 0.16) * (opts.outlineMul ?? 1))]),
    d: hslToRgb([deepHue, sat(s + (grey ? 0 : (opts.warmShadow ? 0.04 : 0.08))), clamp01(l - 0.27 * k)]),
    s: hslToRgb([shadowHue, sat(s + (grey ? 0 : (opts.warmShadow ? 0.03 : 0.05))), clamp01(l - 0.14 * k)]),
    b: hexRgb(baseHex),
    l: hslToRgb([lightHue, sat(s - 0.02), clamp01(l + 0.1 * k)]),
    h: hslToRgb([hiHue, sat(s - 0.12), clamp01(l + 0.2 * k + 0.04)])
  };
}

/** Flat single colour pseudo-ramp. */
export function flat(hex) {
  const c = hexRgb(hex);
  return { o: c, d: c, s: c, b: c, l: c, h: c };
}

// ---------------------------------------------------------------------------
// Masks
// ---------------------------------------------------------------------------
export class Mask {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.m = new Uint8Array(w * h);
  }
  has(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.m[y * this.w + x] === 1;
  }
  setPx(x, y) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.m[y * this.w + x] = 1;
  }
  clearPx(x, y) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.m[y * this.w + x] = 0;
  }
  union(o) { for (let i = 0; i < this.m.length; i++) if (o.m[i]) this.m[i] = 1; return this; }
  subtract(o) { for (let i = 0; i < this.m.length; i++) if (o.m[i]) this.m[i] = 0; return this; }
  intersect(o) { for (let i = 0; i < this.m.length; i++) if (!o.m[i]) this.m[i] = 0; return this; }
  clone() { const c = new Mask(this.w, this.h); c.m.set(this.m); return c; }
  count() { let n = 0; for (const v of this.m) n += v; return n; }
}

/** Shape factories — all produce a Mask of the given canvas size. */
export const shapes = {
  ellipse(w, h, cx, cy, rx, ry) {
    const mk = new Mask(w, h);
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
        if (u * u + v * v <= 1) mk.setPx(x, y);
      }
    }
    return mk;
  },
  rrect(w, h, x1, y1, x2, y2, r = 0) {
    const mk = new Mask(w, h);
    const rr = Math.max(0, Math.min(r, (x2 - x1) / 2, (y2 - y1) / 2));
    for (let y = Math.floor(y1); y < Math.ceil(y2); y++) {
      for (let x = Math.floor(x1); x < Math.ceil(x2); x++) {
        const px = x + 0.5, py = y + 0.5;
        const qx = Math.max(x1 + rr - px, 0, px - (x2 - rr));
        const qy = Math.max(y1 + rr - py, 0, py - (y2 - rr));
        if (qx * qx + qy * qy <= rr * rr + 0.01) mk.setPx(x, y);
      }
    }
    return mk;
  },
  capsule(w, h, x1, y1, x2, y2, r1, r2 = r1) {
    const mk = new Mask(w, h);
    const minX = Math.floor(Math.min(x1 - r1, x2 - r2) - 1), maxX = Math.ceil(Math.max(x1 + r1, x2 + r2) + 1);
    const minY = Math.floor(Math.min(y1 - r1, y2 - r2) - 1), maxY = Math.ceil(Math.max(y1 + r1, y2 + r2) + 1);
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        const cx = x1 + dx * t, cy = y1 + dy * t;
        const r = r1 + (r2 - r1) * t;
        if ((px - cx) ** 2 + (py - cy) ** 2 <= r * r) mk.setPx(x, y);
      }
    }
    return mk;
  },
  poly(w, h, pts) {
    const mk = new Mask(w, h);
    const ys = pts.map((p) => p[1]);
    const minY = Math.floor(Math.min(...ys)), maxY = Math.ceil(Math.max(...ys));
    for (let y = minY; y <= maxY; y++) {
      const py = y + 0.5;
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= py && by > py) || (by <= py && ay > py)) {
          xs.push(ax + ((py - ay) / (by - ay)) * (bx - ax));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) mk.setPx(x, y);
      }
    }
    return mk;
  },
  line(w, h, x1, y1, x2, y2, thick = 1) {
    if (thick <= 1) {
      const mk = new Mask(w, h);
      let x = Math.round(x1), y = Math.round(y1);
      const ex = Math.round(x2), ey = Math.round(y2);
      const dx = Math.abs(ex - x), dy = -Math.abs(ey - y);
      const sx = x < ex ? 1 : -1, sy = y < ey ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        mk.setPx(x, y);
        if (x === ex && y === ey) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x += sx; }
        if (e2 <= dx) { err += dx; y += sy; }
      }
      return mk;
    }
    return shapes.capsule(w, h, x1, y1, x2, y2, thick / 2);
  }
};

// ---------------------------------------------------------------------------
// Shading
// ---------------------------------------------------------------------------
const LIGHT = (() => {
  const v = [-0.5, -0.62, 0.6];
  const n = Math.hypot(...v);
  return v.map((c) => c / n);
})();

/** 1D squared-distance transform (Felzenszwalb & Huttenlocher). */
function edt1d(f, n) {
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  let k = 0;
  v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s;
    for (;;) {
      const p = v[k];
      s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p);
      if (s <= z[k] && k > 0) { k--; continue; }
      break;
    }
    k++;
    v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const p = v[k];
    d[q] = (q - p) * (q - p) + f[p];
  }
  return d;
}

/** Exact Euclidean distance from each inside pixel to the nearest outside pixel. */
function insideDistance(mask) {
  const { w, h } = mask;
  // pad by 1 so the canvas border counts as "outside"
  const W = w + 2, H = h + 2;
  const INF = 1e12;
  const g = new Float64Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const inside = x > 0 && y > 0 && x <= w && y <= h && mask.m[(y - 1) * w + (x - 1)];
    g[y * W + x] = inside ? INF : 0;
  }
  const col = new Float64Array(H);
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) col[y] = g[y * W + x];
    const r = edt1d(col, H);
    for (let y = 0; y < H; y++) g[y * W + x] = r[y];
  }
  const row = new Float64Array(W);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) row[x] = g[y * W + x];
    const r = edt1d(row, W);
    for (let x = 0; x < W; x++) g[y * W + x] = r[x];
  }
  const d = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (mask.m[y * w + x]) d[y * w + x] = Math.sqrt(g[(y + 1) * W + (x + 1)]) - 0.5;
  }
  return d;
}

/** In-place separable box blur (2 passes ≈ gaussian) of a float field. */
function smoothField(f, w, h, r) {
  if (r <= 0) return;
  const tmp = new Float32Array(f.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, n = 0;
      for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < w) { s += f[y * w + xx]; n++; } }
      tmp[y * w + x] = s / n;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, n = 0;
      for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < h) { s += tmp[yy * w + x]; n++; } }
      f[y * w + x] = s / n;
    }
  }
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

// ---------------------------------------------------------------------------
// Canvas
// ---------------------------------------------------------------------------
export class Pix {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4);
  }

  // ---- mask factories bound to this canvas size ----
  ellipse(cx, cy, rx, ry) { return shapes.ellipse(this.w, this.h, cx, cy, rx, ry); }
  circle(cx, cy, r) { return shapes.ellipse(this.w, this.h, cx, cy, r, r); }
  rrect(x1, y1, x2, y2, r = 0) { return shapes.rrect(this.w, this.h, x1, y1, x2, y2, r); }
  capsule(x1, y1, x2, y2, r1, r2) { return shapes.capsule(this.w, this.h, x1, y1, x2, y2, r1, r2); }
  poly(pts) { return shapes.poly(this.w, this.h, pts); }
  lineMask(x1, y1, x2, y2, t = 1) { return shapes.line(this.w, this.h, x1, y1, x2, y2, t); }
  emptyMask() { return new Mask(this.w, this.h); }

  // ---- pixel access ----
  px(x, y, c, a = 255) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2]; this.data[i + 3] = c.length > 3 ? c[3] : a;
  }
  alphaAt(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.data[(y * this.w + x) * 4 + 3];
  }
  get(x, y) {
    const i = (y * this.w + x) * 4;
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
  }

  /** Fill a mask with a flat colour (hex or rgb array). */
  fill(mask, color, alpha = 255) {
    const c = typeof color === 'string' ? hexRgb(color) : color;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (mask.m[y * this.w + x]) this.px(x, y, c, alpha);
    return this;
  }

  /**
   * Shaded part: directional light + bevel + quantised 5-tone ramp + self outline.
   * opts: bevel (px), outline (bool|'none'), dither (bool), bias (-1..1 brightness), clip (Mask),
   *       spec (bool, allow highlight tone), flatShade (bool: only base + edge shade)
   */
  shade(mask, rp, opts = {}) {
    const r = typeof rp === 'string' ? ramp(rp) : rp;
    let mk = mask;
    if (opts.clip) mk = mask.clone().intersect(opts.clip);
    const { w, h } = this;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        if (mk.m[rowOff + x]) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX) return this;
    const pad = 2;
    const bx0 = Math.max(0, minX - pad), by0 = Math.max(0, minY - pad);
    const bx1 = Math.min(w - 1, maxX + pad), by1 = Math.min(h - 1, maxY + pad);
    const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
    const sub = new Mask(bw, bh);
    for (let y = 0; y < bh; y++) {
      const srcRow = (by0 + y) * w + bx0;
      const dstRow = y * bw;
      for (let x = 0; x < bw; x++) sub.m[dstRow + x] = mk.m[srcRow + x];
    }
    const bevel = opts.bevel ?? 6;
    const dist = insideDistance(sub);
    const height = new Float32Array(bw * bh);
    for (let i = 0; i < dist.length; i++) {
      if (!dist[i]) continue;
      const t = Math.min(dist[i] / bevel, 1);
      height[i] = Math.sqrt(1 - (1 - t) * (1 - t)) * bevel;
    }
    smoothField(height, bw, bh, opts.smooth ?? 2);
    const H = (x, y) => (x < 0 || y < 0 || x >= bw || y >= bh ? 0 : height[y * bw + x]);
    const bias = opts.bias ?? 0;
    const allowSpec = opts.spec ?? true;
    const dither = opts.dither ?? false;
    const outline = opts.outline ?? true;
    const outlineCol = opts.outlineColor ? (typeof opts.outlineColor === 'string' ? hexRgb(opts.outlineColor) : opts.outlineColor) : r.o;
    for (let sy = 0; sy < bh; sy++) {
      const y = by0 + sy;
      for (let sx = 0; sx < bw; sx++) {
        if (!sub.m[sy * bw + sx]) continue;
        const x = bx0 + sx;
        const isEdge = !mk.has(x - 1, y) || !mk.has(x + 1, y) || !mk.has(x, y - 1) || !mk.has(x, y + 1);
        if (outline && isEdge) { this.px(x, y, outlineCol); continue; }
        const gx = (H(sx + 1, sy) - H(sx - 1, sy)) * 0.5;
        const gy = (H(sx, sy + 1) - H(sx, sy - 1)) * 0.5;
        let nx = -gx, ny = -gy, nz = 1;
        const nl = Math.hypot(nx, ny, nz);
        nx /= nl; ny /= nl; nz /= nl;
        let I = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2] + bias;
        if (dither) I += BAYER4[(y & 3) * 4 + (x & 3)] * 0.12;
        let c;
        if (opts.flatShade) c = I < 0.38 ? r.s : r.b;
        else if (I > 0.97 && allowSpec) c = r.h;
        else if (I > 0.8) c = r.l;
        else if (I > 0.46) c = r.b;
        else if (I > 0.12) c = r.s;
        else c = r.d;
        this.px(x, y, c);
      }
    }
    return this;
  }

  /** Draw only the 1px inner edge of a mask. */
  stroke(mask, color) {
    const c = typeof color === 'string' ? hexRgb(color) : color;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (!mask.has(x, y)) continue;
      if (!mask.has(x - 1, y) || !mask.has(x + 1, y) || !mask.has(x, y - 1) || !mask.has(x, y + 1)) this.px(x, y, c);
    }
    return this;
  }

  line(x1, y1, x2, y2, color, thick = 1) { return this.fill(this.lineMask(x1, y1, x2, y2, thick), color); }

  /** Soft-ish dithered ground shadow (drawn first, behind everything). */
  groundShadow(cx, cy, rx, ry, alpha = 96) {
    const mk = this.ellipse(cx, cy, rx, ry);
    const inner = this.ellipse(cx, cy, rx * 0.72, ry * 0.7);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (!mk.has(x, y) || this.alphaAt(x, y) > 0) continue;
      const a = inner.has(x, y) ? alpha : Math.round(alpha * 0.6);
      this.px(x, y, [18, 16, 38], a);
    }
    return this;
  }

  /** Outer silhouette outline around all opaque pixels (alpha > 200). */
  silhouette(color = '#17122a') {
    const c = hexRgb(color);
    const src = new Uint8Array(this.data);
    const solid = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[(y * this.w + x) * 4 + 3] > 200;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (src[(y * this.w + x) * 4 + 3] > 200) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) this.px(x, y, c);
    }
    return this;
  }

  flipH() {
    const o = new Pix(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const si = (y * this.w + x) * 4, di = (y * this.w + (this.w - 1 - x)) * 4;
      o.data[di] = this.data[si]; o.data[di + 1] = this.data[si + 1]; o.data[di + 2] = this.data[si + 2]; o.data[di + 3] = this.data[si + 3];
    }
    return o;
  }

  /** Alpha-over composite of another Pix at (dx, dy). */
  blit(src, dx = 0, dy = 0) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const si = (y * src.w + x) * 4;
      const a = src.data[si + 3];
      if (!a) continue;
      const tx = dx + x, ty = dy + y;
      if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
      const di = (ty * this.w + tx) * 4;
      if (a === 255 || this.data[di + 3] === 0) {
        this.data[di] = src.data[si]; this.data[di + 1] = src.data[si + 1]; this.data[di + 2] = src.data[si + 2]; this.data[di + 3] = a;
      } else {
        const fa = a / 255;
        this.data[di] = Math.round(src.data[si] * fa + this.data[di] * (1 - fa));
        this.data[di + 1] = Math.round(src.data[si + 1] * fa + this.data[di + 1] * (1 - fa));
        this.data[di + 2] = Math.round(src.data[si + 2] * fa + this.data[di + 2] * (1 - fa));
        this.data[di + 3] = Math.max(this.data[di + 3], a);
      }
    }
    return this;
  }

  /** Nearest-neighbour integer scale (for portraits / previews). */
  scaleInt(k) {
    const o = new Pix(this.w * k, this.h * k);
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
      const si = (((y / k) | 0) * this.w + ((x / k) | 0)) * 4, di = (y * o.w + x) * 4;
      o.data[di] = this.data[si]; o.data[di + 1] = this.data[si + 1]; o.data[di + 2] = this.data[si + 2]; o.data[di + 3] = this.data[si + 3];
    }
    return o;
  }

  crop(x, y, w, h) {
    const o = new Pix(w, h);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const sx = x + xx, sy = y + yy;
      if (sx < 0 || sy < 0 || sx >= this.w || sy >= this.h) continue;
      const si = (sy * this.w + sx) * 4, di = (yy * w + xx) * 4;
      o.data[di] = this.data[si]; o.data[di + 1] = this.data[si + 1]; o.data[di + 2] = this.data[si + 2]; o.data[di + 3] = this.data[si + 3];
    }
    return o;
  }

  /** Translate content by integer offset (used for walk bobbing). */
  shifted(dx, dy) {
    const o = new Pix(this.w, this.h);
    o.blit(this, dx, dy);
    return o;
  }

  toPNG() { return encodePNG(this.w, this.h, this.data); }

  save(fp) {
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, this.toPNG());
    return fp;
  }
}

// ---------------------------------------------------------------------------
// PNG encoder
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

export function encodePNG(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const stride = w * 4;
  const raw = Buffer.alloc(h * (stride + 1));
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

// ---------------------------------------------------------------------------
// Sheet / atlas helpers
// ---------------------------------------------------------------------------
export const CELL = 128;

/** Packs named 128×128 cells into a grid sheet + Phaser JSON-hash atlas. */
export function packAtlas(entries, cols, imageName) {
  const rows = Math.ceil(entries.length / cols);
  const sheet = new Pix(cols * CELL, rows * CELL);
  const frames = {};
  entries.forEach(([name, pix], i) => {
    const x = (i % cols) * CELL, y = Math.floor(i / cols) * CELL;
    sheet.blit(pix, x, y);
    frames[name] = {
      frame: { x, y, w: CELL, h: CELL },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: CELL, h: CELL },
      sourceSize: { w: CELL, h: CELL }
    };
  });
  const json = {
    frames,
    meta: { app: 'cwsj-rpg-pixel-core-v9', image: imageName, format: 'RGBA8888', size: { w: sheet.w, h: sheet.h }, scale: '1' }
  };
  return { sheet, json };
}
