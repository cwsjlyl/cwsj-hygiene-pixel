// ============================================================================
// v9 RPG Creatures, Minigame Items, World Extras & Street Interactive Tiles
// All rendered natively at 128×128 per frame using pixelCore.mjs
// ============================================================================
import { Pix, ramp, hexRgb } from './pixelCore.mjs';
import { renderCharacterSheet } from './characters.mjs';

const OUT = '#1a142d';

// ---------------------------------------------------------------------------
// 1. Creatures & Emotes (for sprites-npcs-pests.png: 512×1024, 4×8 @ 128×128)
// ---------------------------------------------------------------------------
function drawCompanionFrame(f) {
  const c = new Pix(128, 128);
  const bob = [0, -6, -3, -8][f % 4];
  const rWater = ramp('#38bdf8', { contrast: 0.9 });
  const rLeaf = ramp('#4ade80');
  c.groundShadow(64, 114, 22 - Math.abs(bob) * 0.5, 5, 80);

  // Teardrop mascot body
  const body = c.ellipse(64, 72 + bob, 26, 25);
  body.union(c.poly([[42, 62 + bob], [64, 24 + bob], [86, 62 + bob]]));
  body.union(c.circle(64, 30 + bob, 5));
  c.shade(body, rWater, { bevel: 16 });

  // Glossy specular highlight
  c.fill(c.ellipse(52, 56 + bob, 6, 9), '#e0f2fe');
  c.fill(c.circle(49, 49 + bob, 3), '#ffffff');

  // Little sprout leaf on top
  const leaf = c.ellipse(73, 25 + bob, 9, 4.5);
  c.shade(leaf, rLeaf, { bevel: 3 });

  // Cute RPG eyes & smile
  const blink = f === 2;
  if (blink) {
    c.line(49, 72 + bob, 56, 72 + bob, '#1e1b4b', 2.5);
    c.line(72, 72 + bob, 79, 72 + bob, '#1e1b4b', 2.5);
  } else {
    c.fill(c.ellipse(53, 71 + bob, 4, 5.5), '#1e1b4b');
    c.fill(c.ellipse(75, 71 + bob, 4, 5.5), '#1e1b4b');
    c.fill(c.circle(51.5, 68.5 + bob, 2), '#ffffff');
    c.fill(c.circle(73.5, 68.5 + bob, 2), '#ffffff');
  }
  c.fill(c.ellipse(45, 78 + bob, 4, 2.2), '#fda4af');
  c.fill(c.ellipse(83, 78 + bob, 4, 2.2), '#fda4af');
  c.line(60, 79 + bob, 68, 79 + bob, '#0c4a6e', 2);

  // Floating sparkle droplets
  const spY = (f % 2) * 4;
  c.fill(c.circle(30, 52 + bob + spY, 3), '#bae6fd');
  c.fill(c.circle(98, 46 + bob - spY, 2.5), '#e0f2fe');
  c.silhouette(OUT);
  return c;
}

function drawMosquitoFrame(f) {
  const c = new Pix(128, 128);
  const bob = (f % 2 === 0 ? 0 : -7);
  const wingUp = f % 2 === 0;
  const rDark = ramp('#27272a');
  const rWing = ramp('#dbeafe', { contrast: 0.6 });
  c.groundShadow(64, 114, 18, 4, 65);

  // Back wing
  const bw = wingUp
    ? c.ellipse(72, 36 + bob, 22, 10)
    : c.ellipse(74, 54 + bob, 20, 9);
  c.shade(bw, rWing, { bevel: 4, bias: 0.1 });

  // Striped legs (Aedes albopictus)
  for (const [lx, ly, mx, my, ex, ey] of [
    [54, 68, 40, 82, 32, 98],
    [66, 72, 64, 88, 58, 102],
    [78, 72, 92, 84, 100, 98]
  ]) {
    c.line(lx, ly + bob, mx, my + bob, '#18181b', 3);
    c.line(mx, my + bob, ex, ey + bob, '#18181b', 2.5);
    c.fill(c.circle(mx, my + bob, 2.2), '#ffffff');
  }

  // Abdomen with white stripes (Aedes iconic pattern)
  const abd = c.capsule(66, 66 + bob, 94, 84 + bob, 11, 6);
  c.shade(abd, rDark, { bevel: 6 });
  for (const [sx, sy] of [[74, 71], [82, 76], [89, 81]]) {
    c.line(sx - 3, sy - 5 + bob, sx + 3, sy + 5 + bob, '#f8fafc', 2.5);
  }

  // Thorax & head
  c.shade(c.ellipse(58, 59 + bob, 13, 11), rDark, { bevel: 6 });
  c.line(54, 52 + bob, 64, 56 + bob, '#ffffff', 2);
  c.shade(c.circle(42, 56 + bob, 9), rDark, { bevel: 5 });
  // Red eyes & proboscis
  c.fill(c.circle(39, 55 + bob, 3.8), '#ef4444');
  c.fill(c.circle(38, 53.5 + bob, 1.4), '#fecaca');
  c.line(34, 60 + bob, 16, 74 + bob, '#18181b', 2.8);

  // Front wing
  const fw = wingUp
    ? c.ellipse(52, 34 + bob, 22, 10)
    : c.ellipse(50, 52 + bob, 20, 9);
  c.shade(fw, rWing, { bevel: 4, bias: 0.2 });

  c.silhouette(OUT);
  return c;
}

function drawRatFrame(f) {
  const c = new Pix(128, 128);
  const step = f % 2 === 0 ? 0 : -4;
  const rFur = ramp('#64748b');
  const rPink = ramp('#f472b6', { warmShadow: true });
  c.groundShadow(62, 108, 34, 7, 92);

  // Curly pink tail
  const tail = c.capsule(86, 86 + step, 108, 78 + step, 4.5, 2.8);
  tail.union(c.capsule(108, 78 + step, 118, 88 + step, 2.8, 2));
  c.shade(tail, rPink, { bevel: 3 });

  // Feet
  const fOff = f % 2 === 0 ? 4 : -4;
  c.shade(c.ellipse(44 + fOff, 101, 8, 4.5), rPink, { bevel: 2 });
  c.shade(c.ellipse(76 - fOff, 101, 9, 4.5), rPink, { bevel: 2 });

  // Plump body
  const body = c.ellipse(66, 84 + step, 26, 17);
  c.shade(body, rFur, { bevel: 10 });
  c.fill(c.ellipse(64, 92 + step, 14, 6), '#cbd5e1'); // belly

  // Head & snout
  const head = c.ellipse(38, 81 + step, 16, 12);
  head.union(c.poly([[16, 84 + step], [34, 72 + step], [34, 92 + step]]));
  c.shade(head, rFur, { bevel: 8 });

  // Big round ears
  c.shade(c.circle(47, 66 + step, 9.5), rFur, { bevel: 5 });
  c.shade(c.circle(47, 67 + step, 5.5), rPink, { bevel: 3 });

  // Eye, nose, teeth, whiskers
  c.fill(c.circle(32, 79 + step, 3.5), '#18181b');
  c.fill(c.circle(31, 77.5 + step, 1.3), '#ffffff');
  c.shade(c.circle(17, 84 + step, 3.8), rPink, { bevel: 2 });
  c.fill(c.rrect(24, 88 + step, 29, 93 + step, 1), '#ffffff');
  c.line(21, 88 + step, 10, 84 + step, '#334155', 1.5);
  c.line(21, 90 + step, 10, 92 + step, '#334155', 1.5);

  c.silhouette(OUT);
  return f >= 2 ? c.flipH() : c;
}

function drawEmoteFrame(idx) {
  const c = new Pix(128, 128);
  const palettes = [
    { bg: '#ffffff', rim: '#ef4444', fg: '#ef4444' }, // 0: ! quest alert
    { bg: '#fef08a', rim: '#ca8a04', fg: '#1d4ed8' }, // 1: ? interact / portal
    { bg: '#10b981', rim: '#047857', fg: '#ffffff' }, // 2: check done
    { bg: '#a855f7', rim: '#6b21a8', fg: '#fde047' }  // 3: star bonus
  ];
  const p = palettes[idx];
  const rBg = ramp(p.bg, { contrast: 0.7 });

  // Speech bubble body + pointer tail
  const bubble = c.ellipse(64, 58, 42, 38);
  bubble.union(c.poly([[52, 90], [64, 114], [76, 90]]));
  c.shade(bubble, rBg, { bevel: 10 });
  c.stroke(bubble, p.rim);

  if (idx === 0) {
    c.shade(c.rrect(58, 30, 70, 64, 5), ramp('#ef4444'), { bevel: 4 });
    c.shade(c.circle(64, 78, 6.5), ramp('#ef4444'), { bevel: 4 });
  } else if (idx === 1) {
    const q = c.circle(64, 46, 15);
    q.subtract(c.circle(64, 46, 7));
    q.subtract(c.rrect(46, 46, 64, 64, 0));
    q.union(c.rrect(59, 55, 69, 68, 3));
    c.shade(q, ramp('#2563eb'), { bevel: 3 });
    c.shade(c.circle(64, 79, 5.5), ramp('#2563eb'), { bevel: 3 });
  } else if (idx === 2) {
    c.line(42, 60, 58, 76, '#ffffff', 9);
    c.line(58, 76, 88, 42, '#ffffff', 9);
  } else {
    // 5-point golden star
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 25 : 11;
      pts.push([64 + Math.cos(a) * rad, 58 + Math.sin(a) * rad]);
    }
    c.shade(c.poly(pts), ramp('#fde047'), { bevel: 5 });
  }
  c.silhouette(OUT);
  return c;
}

export function renderNpcsPestsSheet() {
  const sheet = new Pix(512, 1024);
  const roles = ['fehd', 'mom', 'passerby', 'sister'];
  roles.forEach((role, ri) => {
    const full = renderCharacterSheet(role);
    // f0: down stand, f1: down stepL, f2: left stand, f3: right stand
    sheet.blit(full.crop(0, 0, 128, 128), 0, ri * 128);
    sheet.blit(full.crop(128, 0, 128, 128), 128, ri * 128);
    sheet.blit(full.crop(0, 128, 128, 128), 256, ri * 128);
    sheet.blit(full.crop(0, 256, 128, 128), 384, ri * 128);
  });
  for (let f = 0; f < 4; f++) {
    sheet.blit(drawCompanionFrame(f), f * 128, 4 * 128);
    sheet.blit(drawMosquitoFrame(f), f * 128, 5 * 128);
    sheet.blit(drawRatFrame(f), f * 128, 6 * 128);
    sheet.blit(drawEmoteFrame(f), f * 128, 7 * 128);
  }
  return sheet;
}

// ---------------------------------------------------------------------------
// 2. RPG World Extras (rpg-world-extras.png: 512×512, 4×4 @ 128×128)
// ---------------------------------------------------------------------------
function drawCatFrame(f) {
  const c = new Pix(128, 128);
  const rCat = ramp('#f59e0b', { warmShadow: true });
  const rCream = ramp('#fef3c7', { contrast: 0.6 });
  c.groundShadow(64, 112, 30, 7, 90);
  const tailSwing = f % 2 === 0 ? 0 : 8;
  // Tail
  const tail = c.capsule(86, 96, 108, 74 - tailSwing, 6, 5);
  c.shade(tail, rCat, { bevel: 4 });
  // Sitting body
  c.shade(c.ellipse(66, 88, 24, 22), rCat, { bevel: 10 });
  c.shade(c.ellipse(62, 94, 13, 13), rCream, { bevel: 6, outline: false });
  // Paws
  c.shade(c.ellipse(52, 108, 8, 5), rCream, { bevel: 3 });
  c.shade(c.ellipse(72, 108, 8, 5), rCream, { bevel: 3 });
  // Head + ears
  const bob = f === 2 ? -2 : 0;
  c.shade(c.poly([[40, 44 + bob], [48, 22 + bob], [58, 40 + bob]]), rCat, { bevel: 4 });
  c.shade(c.poly([[88, 44 + bob], [80, 22 + bob], [70, 40 + bob]]), rCat, { bevel: 4 });
  c.fill(c.poly([[44, 42 + bob], [48, 29 + bob], [54, 40 + bob]]), '#fda4af');
  c.fill(c.poly([[84, 42 + bob], [80, 29 + bob], [74, 40 + bob]]), '#fda4af');
  c.shade(c.ellipse(64, 54 + bob, 23, 19), rCat, { bevel: 10 });
  // Tabby forehead stripes
  c.line(64, 37 + bob, 64, 44 + bob, '#b45309', 2.5);
  c.line(56, 39 + bob, 58, 45 + bob, '#b45309', 2);
  c.line(72, 39 + bob, 70, 45 + bob, '#b45309', 2);
  // Eyes
  if (f === 1 || f === 3) {
    c.line(50, 54 + bob, 58, 54 + bob, '#1e1b4b', 2.5);
    c.line(70, 54 + bob, 78, 54 + bob, '#1e1b4b', 2.5);
  } else {
    c.fill(c.ellipse(54, 54 + bob, 4, 5), '#1e1b4b');
    c.fill(c.ellipse(74, 54 + bob, 4, 5), '#1e1b4b');
    c.fill(c.circle(52.5, 52 + bob, 1.8), '#ffffff');
    c.fill(c.circle(72.5, 52 + bob, 1.8), '#ffffff');
  }
  c.fill(c.poly([[61, 60 + bob], [67, 60 + bob], [64, 63 + bob]]), '#fb7185');
  c.line(36, 60 + bob, 47, 61 + bob, '#78350f', 1.5);
  c.line(81, 61 + bob, 92, 60 + bob, '#78350f', 1.5);
  // Red collar with gold bell
  c.fill(c.rrect(46, 70 + bob, 82, 76 + bob, 3), '#dc2626');
  c.shade(c.circle(64, 77 + bob, 4.5), ramp('#fde047'), { bevel: 2 });
  c.silhouette(OUT);
  return c;
}

function drawPigeonFrame(f) {
  const c = new Pix(128, 128);
  const rGrey = ramp('#cbd5e1', { contrast: 0.85 });
  const rNeck = ramp('#34d399', { contrast: 0.8 });
  const peck = f === 1;
  const flap = f === 3;
  c.groundShadow(64, 112, 22, 5, 85);
  // Feet
  c.line(56, 94, 54, 110, '#e11d48', 3);
  c.line(70, 94, 72, 110, '#e11d48', 3);
  // Tail
  c.shade(c.poly([[76, 84], [108, 76], [104, 92], [74, 94]]), ramp('#475569'), { bevel: 4 });
  // Body
  c.shade(c.ellipse(64, 82, 24, 16), rGrey, { bevel: 9 });
  // Wing
  const wing = flap ? c.ellipse(66, 54, 18, 12) : c.ellipse(68, 82, 16, 10);
  c.shade(wing, ramp('#94a3b8'), { bevel: 5 });
  // Head & iridescent neck
  const hx = peck ? 34 : 44, hy = peck ? 88 : 56;
  c.shade(c.capsule(50, 74, hx + 4, hy + 8, 9, 8), rNeck, { bevel: 4 });
  c.shade(c.circle(hx, hy, 12), rGrey, { bevel: 6 });
  c.fill(c.circle(hx - 4, hy - 2, 2.8), '#18181b');
  c.fill(c.circle(hx - 5, hy - 3, 1), '#ffffff');
  c.shade(c.poly([[hx - 10, hy - 1], [hx - 21, hy + 3], [hx - 10, hy + 5]]), ramp('#f59e0b'), { bevel: 2 });
  c.silhouette(OUT);
  return c;
}

function drawCollectible(idx) {
  const c = new Pix(128, 128);
  c.groundShadow(64, 112, 24, 6, 80);
  if (idx === 0) {
    // Golden Hygiene Star Coin
    c.shade(c.circle(64, 60, 38), ramp('#f59e0b'), { bevel: 12 });
    c.shade(c.circle(64, 60, 29), ramp('#fde047'), { bevel: 8, outline: false });
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 22 : 10;
      pts.push([64 + Math.cos(a) * rad, 60 + Math.sin(a) * rad]);
    }
    c.shade(c.poly(pts), ramp('#fef9c3'), { bevel: 4 });
  } else if (idx === 1) {
    // Sparkling Hand Sanitizer Bottle
    c.shade(c.rrect(38, 44, 90, 104, 14), ramp('#38bdf8'), { bevel: 10 });
    c.shade(c.rrect(54, 28, 74, 44, 4), ramp('#e2e8f0'), { bevel: 4 });
    c.shade(c.rrect(50, 18, 86, 28, 5), ramp('#f8fafc'), { bevel: 3 });
    c.fill(c.rrect(46, 58, 82, 88, 6), '#ffffff');
    c.fill(c.rrect(60, 64, 68, 82, 1), '#10b981');
    c.fill(c.rrect(55, 69, 73, 77, 1), '#10b981');
  } else if (idx === 2) {
    // First-Aid Hygiene Kit
    c.shade(c.rrect(46, 24, 82, 42, 6), ramp('#dc2626'), { bevel: 4 });
    c.fill(c.rrect(54, 32, 74, 42, 2), [0, 0, 0, 0]);
    c.shade(c.rrect(22, 38, 106, 102, 12), ramp('#f8fafc'), { bevel: 10 });
    c.shade(c.rrect(56, 52, 72, 88, 2), ramp('#ef4444'), { bevel: 3 });
    c.shade(c.rrect(46, 62, 82, 78, 2), ramp('#ef4444'), { bevel: 3 });
  } else {
    // RPG Supply Treasure Chest
    c.shade(c.rrect(22, 42, 106, 102, 10), ramp('#b45309'), { bevel: 10 });
    c.shade(c.rrect(22, 36, 106, 64, 10), ramp('#d97706'), { bevel: 8 });
    c.fill(c.rrect(22, 62, 106, 68, 0), '#f59e0b');
    c.fill(c.rrect(36, 38, 44, 100, 0), '#f59e0b');
    c.fill(c.rrect(84, 38, 92, 100, 0), '#f59e0b');
    c.shade(c.rrect(56, 56, 72, 76, 4), ramp('#fde047'), { bevel: 4 });
    c.fill(c.circle(64, 66, 3), '#78350f');
  }
  c.silhouette(OUT);
  return c;
}

function drawWorldProp(idx) {
  const c = new Pix(128, 128);
  if (idx === 0) {
    // HK Street Lamp
    c.groundShadow(64, 118, 18, 5, 85);
    c.shade(c.rrect(56, 32, 72, 116, 4), ramp('#334155'), { bevel: 5 });
    c.shade(c.rrect(48, 102, 80, 118, 5), ramp('#475569'), { bevel: 5 });
    c.shade(c.rrect(38, 18, 90, 32, 8), ramp('#1e293b'), { bevel: 4 });
    c.shade(c.ellipse(64, 34, 20, 10), ramp('#fef08a'), { bevel: 5 });
  } else if (idx === 1) {
    // HK Red Fire Hydrant
    c.groundShadow(64, 116, 22, 6, 90);
    c.shade(c.rrect(44, 42, 84, 112, 8), ramp('#dc2626'), { bevel: 9 });
    c.shade(c.ellipse(64, 42, 22, 14), ramp('#ef4444'), { bevel: 8 });
    c.shade(c.rrect(32, 58, 96, 74, 5), ramp('#b91c1c'), { bevel: 4 });
    c.shade(c.rrect(38, 104, 90, 116, 4), ramp('#991b1b'), { bevel: 4 });
    c.shade(c.circle(64, 24, 6), ramp('#f8fafc'), { bevel: 3 });
  } else if (idx === 2) {
    // Blooming Flower Bush
    c.groundShadow(64, 112, 36, 8, 85);
    const bush = c.circle(44, 82, 24).union(c.circle(84, 82, 24)).union(c.circle(64, 66, 28));
    c.shade(bush, ramp('#22c55e'), { bevel: 12 });
    for (const [fx, fy, col] of [[46, 68, '#f472b6'], [76, 62, '#fde047'], [62, 84, '#fb7185'], [84, 84, '#f472b6']]) {
      c.shade(c.circle(fx, fy, 7), ramp(col), { bevel: 3 });
      c.fill(c.circle(fx, fy, 2.5), '#fef9c3');
    }
  } else {
    // Green Park Bench
    c.groundShadow(64, 112, 46, 8, 85);
    c.shade(c.rrect(24, 78, 34, 112, 3), ramp('#334155'), { bevel: 3 });
    c.shade(c.rrect(94, 78, 104, 112, 3), ramp('#334155'), { bevel: 3 });
    c.shade(c.rrect(16, 42, 112, 56, 5), ramp('#16a34a'), { bevel: 5 });
    c.shade(c.rrect(16, 60, 112, 74, 5), ramp('#15803d'), { bevel: 5 });
    c.shade(c.rrect(14, 76, 114, 92, 5), ramp('#22c55e'), { bevel: 6 });
  }
  c.silhouette(OUT);
  return c;
}

export function renderWorldExtrasSheet() {
  const sheet = new Pix(512, 512);
  for (let f = 0; f < 4; f++) {
    sheet.blit(drawCatFrame(f), f * 128, 0);
    sheet.blit(drawPigeonFrame(f), f * 128, 128);
    sheet.blit(drawCollectible(f), f * 128, 256);
    sheet.blit(drawWorldProp(f), f * 128, 384);
  }
  return sheet;
}

// ---------------------------------------------------------------------------
// 3. Minigame Spritesheet (minigame-sprites.png: 1024×512, 8×4 @ 128×128)
// ---------------------------------------------------------------------------
const MG_DRAWERS = [
  // 0: Open Hand
  (c) => {
    const r = ramp('#ffd4b8', { contrast: 0.65, warmShadow: true });
    const m = c.ellipse(64, 82, 28, 26);
    for (const [fx, fy, fh] of [[40, 28, 40], [52, 18, 48], [66, 16, 50], [80, 24, 44]]) {
      m.union(c.capsule(fx, fy, fx, fy + fh, 6.5));
    }
    m.union(c.capsule(26, 64, 42, 84, 7));
    c.shade(m, r, { bevel: 10 });
  },
  // 1: Pink Soap Bottle
  (c) => {
    c.shade(c.rrect(56, 22, 72, 44, 4), ramp('#e2e8f0'), { bevel: 4 });
    c.shade(c.rrect(52, 14, 92, 26, 5), ramp('#f8fafc'), { bevel: 4 });
    c.shade(c.rrect(34, 42, 94, 112, 14), ramp('#ec4899'), { bevel: 12 });
    c.shade(c.rrect(44, 62, 84, 94, 8), ramp('#fce7f3', { contrast: 0.5 }), { bevel: 4 });
    c.fill(c.circle(64, 78, 10), '#38bdf8');
    c.fill(c.circle(61, 75, 3.5), '#ffffff');
  },
  // 2: Iridescent Soap Bubble
  (c) => {
    c.shade(c.circle(64, 64, 44), ramp('#38bdf8', { contrast: 0.7 }), { bevel: 24 });
    c.fill(c.ellipse(46, 44, 12, 8), '#ffffff');
    c.fill(c.circle(38, 56, 4.5), '#e0f2fe');
    c.fill(c.ellipse(82, 82, 10, 6), '#f9a8d4');
  },
  // 3: Purple Spiky Virus
  (c) => {
    const r = ramp('#9333ea');
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const sx = 64 + Math.cos(a) * 44, sy = 64 + Math.sin(a) * 44;
      c.shade(c.capsule(64, 64, sx, sy, 5, 4), r, { bevel: 3 });
      c.shade(c.circle(sx, sy, 9), ramp('#c084fc'), { bevel: 4 });
    }
    c.shade(c.circle(64, 64, 32), r, { bevel: 14 });
    c.fill(c.ellipse(52, 58, 6, 7), '#fde047');
    c.fill(c.ellipse(76, 58, 6, 7), '#fde047');
    c.fill(c.circle(53, 59, 3), '#1e1b4b');
    c.fill(c.circle(75, 59, 3), '#1e1b4b');
    c.fill(c.rrect(48, 74, 80, 82, 3), '#ffffff');
    c.line(56, 74, 56, 82, '#1e1b4b', 2);
    c.line(64, 74, 64, 82, '#1e1b4b', 2);
    c.line(72, 74, 72, 82, '#1e1b4b', 2);
  },
  // 4: Green Bacteria Slime
  (c) => {
    const m = c.ellipse(64, 68, 40, 30).union(c.circle(40, 56, 16)).union(c.circle(88, 56, 16));
    c.shade(m, ramp('#22c55e'), { bevel: 14 });
    c.fill(c.ellipse(50, 60, 6, 7), '#ef4444');
    c.fill(c.ellipse(78, 60, 6, 7), '#ef4444');
    c.fill(c.circle(50, 60, 2.5), '#fde047');
    c.fill(c.circle(78, 60, 2.5), '#fde047');
    c.fill(c.rrect(50, 76, 78, 83, 3), '#052e16');
  },
  // 5: Sparkling Clean Tooth
  (c) => {
    const m = c.rrect(28, 22, 100, 78, 18)
      .union(c.capsule(44, 68, 40, 106, 12, 8))
      .union(c.capsule(84, 68, 88, 106, 12, 8));
    c.shade(m, ramp('#f8fafc', { contrast: 0.55 }), { bevel: 14 });
    c.fill(c.ellipse(46, 40, 8, 12), '#ffffff');
    // Sparkle star
    c.fill(c.rrect(86, 20, 90, 44, 1), '#38bdf8');
    c.fill(c.rrect(76, 30, 100, 34, 1), '#38bdf8');
  },
  // 6: Yellow Plaque Tooth
  (c) => {
    const m = c.rrect(28, 22, 100, 78, 18)
      .union(c.capsule(44, 68, 40, 106, 12, 8))
      .union(c.capsule(84, 68, 88, 106, 12, 8));
    c.shade(m, ramp('#facc15', { contrast: 0.85 }), { bevel: 14 });
    c.shade(c.circle(50, 48, 12), ramp('#a16207'), { bevel: 5, outline: false });
    c.shade(c.circle(78, 60, 10), ramp('#854d0e'), { bevel: 4, outline: false });
    c.fill(c.circle(62, 34, 6), '#ca8a04');
  },
  // 7: Toothbrush with Mint Toothpaste
  (c) => {
    c.shade(c.capsule(22, 104, 92, 34, 9, 8), ramp('#2563eb'), { bevel: 6 });
    c.shade(c.rrect(76, 16, 110, 42, 6), ramp('#f8fafc', { contrast: 0.5 }), { bevel: 5 });
    c.shade(c.ellipse(93, 18, 15, 8), ramp('#34d399'), { bevel: 5 });
    c.fill(c.ellipse(88, 15, 6, 3), '#a7f3d0');
  },
  // 8: Red Cavity Imp
  (c) => {
    const r = ramp('#e11d48');
    c.shade(c.poly([[34, 46], [28, 18], [52, 36]]), ramp('#fda4af'), { bevel: 4 });
    c.shade(c.poly([[94, 46], [100, 18], [76, 36]]), ramp('#fda4af'), { bevel: 4 });
    c.shade(c.circle(64, 68, 34), r, { bevel: 14 });
    c.fill(c.poly([[44, 58], [58, 64], [46, 68]]), '#fde047');
    c.fill(c.poly([[84, 58], [70, 64], [82, 68]]), '#fde047');
    c.fill(c.rrect(50, 78, 78, 86, 3), '#1e1b4b');
    c.fill(c.poly([[54, 78], [60, 78], [57, 85]]), '#ffffff');
    c.fill(c.poly([[68, 78], [74, 78], [71, 85]]), '#ffffff');
  },
  // 9: Finger with Long Dirty Nail
  (c) => {
    const rSkin = ramp('#ffd4b8', { contrast: 0.65, warmShadow: true });
    c.shade(c.rrect(38, 44, 90, 118, 18), rSkin, { bevel: 12 });
    c.shade(c.rrect(44, 16, 84, 66, 14), ramp('#fde68a'), { bevel: 8 });
    // Grime band at tip
    c.shade(c.rrect(44, 16, 84, 34, 10), ramp('#57534e'), { bevel: 4 });
    c.fill(c.circle(56, 25, 5), '#a855f7');
    c.fill(c.circle(72, 26, 4.5), '#22c55e');
  },
  // 10: Clean Trimmed Finger
  (c) => {
    const rSkin = ramp('#ffd4b8', { contrast: 0.65, warmShadow: true });
    c.shade(c.rrect(38, 40, 90, 118, 22), rSkin, { bevel: 12 });
    c.shade(c.rrect(44, 42, 84, 72, 12), ramp('#ffe4e6', { contrast: 0.5 }), { bevel: 6 });
    c.fill(c.rrect(48, 42, 80, 48, 4), '#ffffff');
    c.fill(c.rrect(94, 24, 98, 44, 1), '#fde047');
    c.fill(c.rrect(86, 32, 106, 36, 1), '#fde047');
  },
  // 11: Silver Nail Clipper
  (c) => {
    c.shade(c.rrect(24, 52, 106, 82, 8), ramp('#94a3b8'), { bevel: 7 });
    c.shade(c.rrect(36, 30, 102, 50, 6), ramp('#e2e8f0', { contrast: 0.65 }), { bevel: 6 });
    c.shade(c.rrect(16, 44, 32, 84, 5), ramp('#cbd5e1'), { bevel: 4 });
    c.fill(c.circle(38, 66, 5), '#475569');
  },
  // 12: Dish of Roast Chicken
  (c) => {
    c.shade(c.ellipse(64, 86, 48, 22), ramp('#f8fafc', { contrast: 0.5 }), { bevel: 8 });
    c.shade(c.ellipse(64, 84, 36, 14), ramp('#e2e8f0', { contrast: 0.5 }), { bevel: 4, outline: false });
    c.shade(c.ellipse(58, 68, 28, 18), ramp('#ea580c'), { bevel: 10 });
    c.shade(c.capsule(80, 62, 102, 54, 5), ramp('#fef3c7', { contrast: 0.5 }), { bevel: 3 });
    c.fill(c.circle(104, 51, 5), '#fef3c7');
    c.fill(c.circle(104, 58, 5), '#fef3c7');
  },
  // 13: Food Cover Dome
  (c) => {
    const dome = c.circle(64, 86, 44);
    dome.intersect(c.rrect(0, 0, 128, 86, 0));
    c.shade(dome, ramp('#38bdf8', { contrast: 0.75 }), { bevel: 16 });
    c.shade(c.rrect(16, 82, 112, 94, 5), ramp('#0284c7'), { bevel: 4 });
    c.shade(c.circle(64, 38, 9), ramp('#0284c7'), { bevel: 4 });
    c.fill(c.ellipse(46, 62, 8, 12), '#e0f2fe');
  },
  // 14: Covered Trash Bin
  (c) => {
    c.shade(c.rrect(32, 40, 96, 114, 8), ramp('#64748b'), { bevel: 10 });
    for (const x of [48, 64, 80]) c.line(x, 52, x, 104, '#475569', 3);
    c.shade(c.rrect(24, 28, 104, 44, 6), ramp('#334155'), { bevel: 5 });
    c.shade(c.rrect(50, 16, 78, 30, 5), ramp('#1e293b'), { bevel: 3 });
  },
  // 15: Buzzing Housefly
  (c) => {
    c.shade(c.ellipse(42, 48, 22, 12), ramp('#bae6fd', { contrast: 0.5 }), { bevel: 5 });
    c.shade(c.ellipse(86, 48, 22, 12), ramp('#bae6fd', { contrast: 0.5 }), { bevel: 5 });
    c.shade(c.ellipse(64, 72, 20, 22), ramp('#1e293b'), { bevel: 10 });
    c.fill(c.circle(55, 62, 6), '#ef4444');
    c.fill(c.circle(73, 62, 6), '#ef4444');
    c.fill(c.circle(53, 60, 2), '#fecaca');
    c.fill(c.circle(71, 60, 2), '#fecaca');
  },
  // 16: Wet Plant Saucer
  (c) => {
    c.shade(c.ellipse(64, 78, 48, 24), ramp('#c2410c'), { bevel: 10 });
    c.shade(c.ellipse(64, 74, 38, 17), ramp('#0ea5e9'), { bevel: 8 });
    c.fill(c.ellipse(52, 70, 14, 5), '#bae6fd');
  },
  // 17: Mosquito Larva
  (c) => {
    const r = ramp('#64748b');
    for (const [x, y, rad] of [[42, 42, 13], [52, 58, 10], [62, 72, 9], [72, 86, 8], [84, 96, 6.5]]) {
      c.shade(c.circle(x, y, rad), r, { bevel: 5 });
    }
    c.fill(c.circle(38, 39, 3.5), '#fde047');
    c.line(88, 98, 104, 108, '#334155', 3);
  },
  // 18: Dry Plant Saucer
  (c) => {
    c.shade(c.ellipse(64, 78, 48, 24), ramp('#c2410c'), { bevel: 10 });
    c.shade(c.ellipse(64, 74, 38, 17), ramp('#fdba74', { contrast: 0.7 }), { bevel: 8 });
  },
  // 19: Food Waste / Banana Peel (FIXED index for MinigameScene!)
  (c) => {
    const r = ramp('#facc15', { warmShadow: true });
    c.shade(c.capsule(64, 32, 64, 74, 10, 14), r, { bevel: 6 });
    c.shade(c.capsule(64, 68, 26, 94, 11, 7), r, { bevel: 6 });
    c.shade(c.capsule(64, 68, 102, 94, 11, 7), r, { bevel: 6 });
    c.shade(c.capsule(64, 72, 54, 104, 10, 7), r, { bevel: 5 });
    c.shade(c.rrect(58, 22, 70, 34, 3), ramp('#78350f'), { bevel: 3 });
  },
  // 20: Folded Newspaper
  (c) => {
    c.shade(c.rrect(22, 32, 106, 100, 6), ramp('#e2e8f0', { contrast: 0.6 }), { bevel: 7 });
    c.fill(c.rrect(32, 42, 96, 56, 2), '#475569');
    c.fill(c.rrect(32, 64, 60, 70, 1), '#94a3b8');
    c.fill(c.rrect(32, 76, 60, 82, 1), '#94a3b8');
    c.fill(c.rrect(32, 88, 52, 94, 1), '#94a3b8');
    c.fill(c.rrect(68, 64, 96, 92, 2), '#64748b');
  },
  // 21: Red Soda Can
  (c) => {
    c.shade(c.rrect(38, 28, 90, 106, 10), ramp('#ef4444'), { bevel: 12 });
    c.shade(c.rrect(38, 20, 90, 32, 5), ramp('#cbd5e1'), { bevel: 4 });
    c.shade(c.rrect(38, 100, 90, 110, 5), ramp('#94a3b8'), { bevel: 4 });
    c.fill(c.rrect(44, 54, 84, 72, 2), '#ffffff');
    c.fill(c.rrect(48, 59, 80, 67, 2), '#dc2626');
  },
  // 22: Plastic Water Bottle (FIXED index for MinigameScene!)
  (c) => {
    c.shade(c.rrect(42, 38, 86, 110, 14), ramp('#38bdf8', { contrast: 0.7 }), { bevel: 12 });
    c.shade(c.rrect(52, 16, 76, 34, 4), ramp('#1d4ed8'), { bevel: 4 });
    c.shade(c.rrect(42, 64, 86, 82, 0), ramp('#0284c7'), { bevel: 4 });
    c.fill(c.ellipse(52, 52, 4, 10), '#e0f2fe');
  },
  // 23: Blue Paper Recycle Bin
  (c) => drawRecycleBin(c, '#2563eb', '#1d4ed8'),
  // 24: Yellow Can Recycle Bin
  (c) => drawRecycleBin(c, '#eab308', '#ca8a04'),
  // 25: Brown Plastic Recycle Bin
  (c) => drawRecycleBin(c, '#a16207', '#78350f'),
  // 26: Green DEET Spray Can
  (c) => {
    c.shade(c.rrect(40, 40, 88, 112, 12), ramp('#16a34a'), { bevel: 12 });
    c.shade(c.rrect(50, 18, 78, 42, 6), ramp('#fde047'), { bevel: 5 });
    c.fill(c.rrect(46, 62, 82, 88, 4), '#ffffff');
    c.fill(c.rrect(52, 70, 76, 80, 2), '#ef4444');
  },
  // 27: Spray Mist Cloud
  (c) => {
    const m = c.circle(44, 66, 22).union(c.circle(68, 52, 24)).union(c.circle(86, 72, 20)).union(c.circle(60, 78, 20));
    c.shade(m, ramp('#bae6fd', { contrast: 0.5 }), { bevel: 12 });
  },
  // 28: Colorful Butterfly
  (c) => {
    c.shade(c.ellipse(38, 48, 24, 18), ramp('#f472b6'), { bevel: 8 });
    c.shade(c.ellipse(90, 48, 24, 18), ramp('#f472b6'), { bevel: 8 });
    c.shade(c.ellipse(44, 78, 18, 14), ramp('#fde047'), { bevel: 6 });
    c.shade(c.ellipse(84, 78, 18, 14), ramp('#fde047'), { bevel: 6 });
    c.fill(c.circle(36, 46, 6), '#fef08a');
    c.fill(c.circle(92, 46, 6), '#fef08a');
    c.shade(c.capsule(64, 34, 64, 92, 6, 4), ramp('#1e293b'), { bevel: 3 });
  },
  // 29: Brick Wall Rat Hole
  (c) => {
    c.shade(c.rrect(16, 20, 112, 110, 6), ramp('#b45309'), { bevel: 8 });
    for (const y of [44, 68, 92]) c.line(18, y, 110, y, '#78350f', 2);
    c.shade(c.circle(64, 78, 30), ramp('#0f172a'), { bevel: 8 });
    c.fill(c.circle(54, 76, 4.5), '#ef4444');
    c.fill(c.circle(74, 76, 4.5), '#ef4444');
  },
  // 30: Cement Trowel
  (c) => {
    c.shade(c.capsule(76, 44, 106, 24, 7), ramp('#b45309'), { bevel: 4 });
    c.shade(c.poly([[20, 82], [66, 46], [86, 66], [42, 104]]), ramp('#cbd5e1'), { bevel: 6 });
    c.shade(c.ellipse(54, 74, 24, 14), ramp('#94a3b8'), { bevel: 6 });
  },
  // 31: Steel Anti-Rat Wire Mesh
  (c) => {
    c.shade(c.rrect(18, 18, 110, 110, 8), ramp('#475569'), { bevel: 6 });
    c.fill(c.rrect(26, 26, 102, 102, 4), '#1e293b');
    for (let i = 34; i <= 94; i += 15) {
      c.shade(c.rrect(i, 24, i + 6, 104, 1), ramp('#cbd5e1', { contrast: 0.6 }), { bevel: 2, outline: false });
      c.shade(c.rrect(24, i, 104, i + 6, 1), ramp('#e2e8f0', { contrast: 0.6 }), { bevel: 2, outline: false });
    }
  }
];

function drawRecycleBin(c, mainHex, lidHex) {
  c.shade(c.rrect(26, 36, 102, 112, 10), ramp(mainHex), { bevel: 10 });
  c.shade(c.rrect(22, 22, 106, 42, 8), ramp(lidHex), { bevel: 5 });
  c.fill(c.rrect(44, 28, 84, 36, 3), '#0f172a');
  // White recycle badge
  c.shade(c.rrect(44, 56, 84, 92, 6), ramp('#ffffff', { contrast: 0.4 }), { bevel: 3 });
  c.fill(c.poly([[64, 62], [76, 82], [52, 82]]), mainHex);
  c.fill(c.poly([[64, 69], [70, 79], [58, 79]]), '#ffffff');
}

export function renderMinigameSheet() {
  const sheet = new Pix(1024, 512);
  MG_DRAWERS.forEach((fn, idx) => {
    const c = new Pix(128, 128);
    fn(c);
    c.silhouette(OUT);
    sheet.blit(c, (idx % 8) * 128, Math.floor(idx / 8) * 128);
  });
  return sheet;
}

// ---------------------------------------------------------------------------
// 4. Street Interactive Tileset (tileset-hk-street.png: 1024×1024, 8×8 @ 128)
// ---------------------------------------------------------------------------
export function renderStreetTileset() {
  const sheet = new Pix(1024, 1024);
  const put = (col, row, fn) => {
    const c = new Pix(128, 128);
    fn(c);
    c.silhouette(OUT);
    sheet.blit(c, col * 128, row * 128);
  };

  // (1,1)=9 dripping AC, (2,1)=10 repaired AC
  [false, true].forEach((ok, i) => {
    put(1 + i, 1, (c) => {
      c.shade(c.rrect(14, 24, 114, 84, 8), ramp('#e2e8f0', { contrast: 0.6 }), { bevel: 8 });
      c.shade(c.circle(48, 54, 22), ramp('#334155'), { bevel: 6 });
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2 + 0.4;
        c.line(48, 54, 48 + Math.cos(ang) * 18, 54 + Math.sin(ang) * 18, '#94a3b8', 3);
      }
      for (let y = 38; y <= 68; y += 8) c.line(78, y, 104, y, '#64748b', 3);
      if (!ok) {
        c.shade(c.rrect(28, 82, 56, 92, 4), ramp('#38bdf8'), { bevel: 3 });
        c.shade(c.circle(42, 106, 8), ramp('#0ea5e9'), { bevel: 4 });
      } else {
        c.fill(c.circle(96, 34, 6), '#10b981');
        c.shade(c.rrect(94, 82, 106, 116, 4), ramp('#cbd5e1'), { bevel: 4 });
      }
    });
  });

  // (6,1)=14 broken rat hole, (7,1)=15 sealed rat hole
  put(6, 1, (c) => {
    c.shade(c.ellipse(64, 84, 42, 30), ramp('#78350f'), { bevel: 8 });
    c.shade(c.circle(64, 84, 28), ramp('#0f172a'), { bevel: 6 });
    c.fill(c.circle(54, 82, 4.5), '#ef4444');
    c.fill(c.circle(74, 82, 4.5), '#ef4444');
  });
  put(7, 1, (c) => {
    c.shade(c.rrect(22, 46, 106, 114, 8), ramp('#94a3b8'), { bevel: 6 });
    for (let x = 34; x <= 94; x += 14) c.line(x, 52, x, 108, '#1e293b', 4);
    for (let y = 58; y <= 104; y += 14) c.line(28, y, 100, y, '#1e293b', 4);
  });

  // (0,2)=16 dirty HK orange bin, (1,2)=17 clean HK orange bin
  [false, true].forEach((clean, i) => {
    put(i, 2, (c) => {
      c.shade(c.rrect(34, 26, 94, 114, 10), ramp('#f97316'), { bevel: 10 });
      c.fill(c.rrect(46, 40, 82, 60, 5), '#1e293b');
      if (!clean) {
        c.shade(c.circle(24, 106, 14), ramp('#dc2626'), { bevel: 5 });
        c.shade(c.rrect(88, 92, 114, 114, 5), ramp('#38bdf8'), { bevel: 5 });
      }
    });
  });

  // (3,2)=19 clean recycle pair, (4,2)=20 brown bin, (5,2)=21 scattered bottles, (6,2)=22 puddle
  put(3, 2, (c) => {
    c.shade(c.rrect(10, 34, 60, 112, 8), ramp('#2563eb'), { bevel: 8 });
    c.shade(c.rrect(68, 34, 118, 112, 8), ramp('#eab308'), { bevel: 8 });
  });
  put(4, 2, (c) => drawRecycleBin(c, '#a16207', '#78350f'));
  put(5, 2, (c) => {
    c.groundShadow(64, 106, 40, 10, 75);
    // Fallen bottle + upright bottle
    c.shade(c.rrect(18, 74, 74, 104, 10), ramp('#38bdf8'), { bevel: 8 });
    c.shade(c.rrect(10, 82, 22, 96, 3), ramp('#1d4ed8'), { bevel: 3 });
    c.shade(c.rrect(76, 44, 108, 108, 10), ramp('#0ea5e9'), { bevel: 8 });
    c.shade(c.rrect(84, 30, 100, 44, 4), ramp('#1d4ed8'), { bevel: 3 });
  });
  put(6, 2, (c) => {
    c.shade(c.ellipse(64, 84, 48, 24), ramp('#0ea5e9'), { bevel: 10 });
    c.fill(c.ellipse(54, 78, 22, 9), '#7dd3fc');
    c.fill(c.ellipse(46, 76, 10, 4), '#e0f2fe');
  });

  return sheet;
}
