// ============================================================================
// v9 RPG Characters — 128×128 per frame, 4 directions × 4 walk frames + 4 extras
// Sheet layout (512×640, frameWidth/Height = 128):
//   row 0: down  [stand, stepL, pass, stepR]
//   row 1: left  [stand, stepL, pass, stepR]
//   row 2: right [stand, stepL, pass, stepR]
//   row 3: up    [stand, stepL, pass, stepR]
//   row 4: extra [breathe, cheerA, cheerB, wave]   (all facing down)
// ============================================================================
import { Pix, ramp, hexRgb } from './pixelCore.mjs';

const OUTLINE = '#1c1530';
const EYE_DARK = '#251a3d';
const MOUTH = '#a8403f';
const BLUSH = '#f59aa5';

// ---------------------------------------------------------------------------
// Proportion presets
// ---------------------------------------------------------------------------
const BODY = {
  kid: {
    headCx: 64, headCy: 41, headRx: 26, headRy: 25,
    torsoTop: 63, torsoBot: 95, torsoHW: 17, shoulderY: 69,
    hipY: 92, footY: 120, legX: 8, legR: 5.5, armLen: 23, armR: 5, handR: 4.6,
    eyeDX: 10, eyeY: 44, eyeW: 6, eyeH: 9, sideHeadDX: -2
  },
  adult: {
    headCx: 64, headCy: 33, headRx: 21, headRy: 21,
    torsoTop: 53, torsoBot: 89, torsoHW: 17, shoulderY: 60,
    hipY: 85, footY: 121, legX: 7, legR: 5.6, armLen: 28, armR: 5, handR: 4.6,
    eyeDX: 8, eyeY: 35, eyeW: 4, eyeH: 7, sideHeadDX: -2
  }
};

// ---------------------------------------------------------------------------
// Character roster
// ---------------------------------------------------------------------------
export const CHARACTERS = {
  hero: {
    name: '陳小明', body: 'kid', skin: '#ffd9bf', hair: '#2a2433', hairStyle: 'spiky',
    top: { color: '#f8fafc', sleeve: 'short', collar: '#1d4ed8', badge: true },
    bottom: { type: 'shorts', color: '#2747a8' }, socks: '#ffffff', shoes: '#26222e', eyes: '#3b2a1e'
  },
  sister: {
    name: '妹妹', body: 'kid', skin: '#ffdcc4', hair: '#6b3a24', hairStyle: 'pigtails', ribbon: '#e11d48',
    top: { color: '#ffffff', sleeve: 'short' },
    dress: { color: '#f27ba6', type: 'pinafore', pocket: true },
    socks: '#ffffff', shoes: '#d0283f', eyes: '#5a2e1a', lashes: true
  },
  classmate: {
    name: '同學阿欣', body: 'kid', skin: '#fbd3b6', hair: '#1f1a2b', hairStyle: 'ponytail', ribbon: '#2563eb',
    top: { color: '#ffffff', sleeve: 'short', collar: '#ffffff' },
    dress: { color: '#7cb7ea', type: 'uniform', belt: '#1e3a8a' },
    socks: '#ffffff', shoes: '#26222e', eyes: '#2b1d16', lashes: true
  },
  mom: {
    name: '媽媽', body: 'adult', skin: '#ffd7ba', hair: '#6b3b25', hairStyle: 'bun',
    top: { color: '#f472b6', sleeve: 'short' }, apron: '#fff7ed',
    bottom: { type: 'longskirt', color: '#f6c560' }, socks: null, shoes: '#9f1239', eyes: '#4a2616', lashes: true
  },
  passerby: {
    name: '陳伯', body: 'adult', skin: '#f2c6a0', hair: '#9aa3b2', hairStyle: 'receding', glasses: true, belly: true,
    top: { color: '#5fb3e8', sleeve: 'short', collar: '#5fb3e8', pocket: true },
    bottom: { type: 'trousers', color: '#596273' }, socks: null, shoes: '#5b3a24', eyes: '#2b2118', mustache: true
  },
  fehd: {
    name: '食環署主任', body: 'adult', skin: '#f5caa8', hair: '#26222e', hairStyle: 'short', hat: 'officer',
    top: { color: '#e8eef5', sleeve: 'short', collar: '#e8eef5', epaulette: '#1e3a5f', idcard: true },
    bottom: { type: 'trousers', color: '#1e2f4f' }, socks: null, shoes: '#18151f', eyes: '#2b1d16', belt: '#2b2118'
  },
  cleaner: {
    name: '清潔姨姨', body: 'adult', skin: '#e9b98f', hair: '#2a2433', hairStyle: 'short', hat: 'brim',
    top: { color: '#3f7f5a', sleeve: 'long' }, vest: { color: '#f97316', stripe: '#fde047' },
    bottom: { type: 'trousers', color: '#2f4a3a' }, socks: null, shoes: '#2b2118', eyes: '#2b1d16', mask: '#cfe8f7'
  },
  nurse: {
    name: '護士姑娘', body: 'adult', skin: '#ffdcc4', hair: '#231d2e', hairStyle: 'bob', hat: 'nurse',
    top: { color: '#ffffff', sleeve: 'short', collar: '#ffffff' },
    dress: { color: '#f4f8fc', type: 'nurse', trim: '#7cc3f0' },
    socks: '#ffffff', shoes: '#e8eef5', eyes: '#2b1d16', lashes: true
  },
  grandma: {
    name: '婆婆', body: 'adult', skin: '#f0c7a6', hair: '#d6d9e0', hairStyle: 'bun', glasses: true, hunch: 3,
    top: { color: '#8b5cf6', sleeve: 'long', cardigan: '#fef3c7' },
    bottom: { type: 'trousers', color: '#3b3450' }, socks: null, shoes: '#2b2118', eyes: '#2b2118'
  }
};

// ---------------------------------------------------------------------------
// Pose helpers
// ---------------------------------------------------------------------------
/** Walk pose per frame: 0 stand, 1 step L, 2 pass, 3 step R */
function walkPose(frame) {
  switch (frame) {
    case 1: return { bob: 1, step: -1 };
    case 3: return { bob: 1, step: 1 };
    case 2: return { bob: -1, step: 0 };
    default: return { bob: 0, step: 0 };
  }
}

// ---------------------------------------------------------------------------
// Renderer
// ---------------------------------------------------------------------------
class CharPainter {
  constructor(spec) {
    this.S = spec;
    this.B = { ...BODY[spec.body] };
    if (spec.hunch) {
      this.B.headCy += spec.hunch;
      this.B.torsoTop += spec.hunch - 1;
      this.B.shoulderY += spec.hunch - 1;
    }
    this.R = {
      skin: ramp(spec.skin, { contrast: 0.62, warmShadow: true }),
      hair: ramp(spec.hair),
      top: ramp(spec.top.color),
      bottom: spec.bottom ? ramp(spec.bottom.color) : null,
      dress: spec.dress ? ramp(spec.dress.color) : null,
      shoes: ramp(spec.shoes),
      socks: spec.socks ? ramp(spec.socks) : null
    };
  }

  // -------------------------------------------------------------------- legs
  legsFront(c, dy, step, facing) {
    const { B, S, R } = this;
    const sideSign = [-1, 1];
    sideSign.forEach((sg) => {
      const lx = B.headCx + sg * B.legX;
      // the stepping leg is "forward" (lower on screen); the other lifts a little
      const fwd = (step === -1 && sg === -1) || (step === 1 && sg === 1);
      const back = step !== 0 && !fwd;
      const footY = B.footY + dy + (fwd ? 1 : back ? -3 : 0);
      const legTop = B.hipY + dy - 2;
      const ankleY = footY - 6;
      const legMaskTop = this.legColorMask(c, lx, legTop, ankleY);
      c.shade(legMaskTop.mask, legMaskTop.ramp, { bevel: 4, bias: back ? -0.12 : 0 });
      if (S.socks) {
        c.shade(c.rrect(lx - 5, ankleY - 5, lx + 5, ankleY + 2, 2), R.socks, { bevel: 3, bias: back ? -0.12 : 0 });
      }
      const shoe = c.ellipse(lx + (facing === 'up' ? 0 : 0), footY - 3, 6.6, 4.4);
      shoe.union(c.rrect(lx - 6, footY - 6, lx + 6, footY - 2, 2));
      c.shade(shoe, R.shoes, { bevel: 3, bias: back ? -0.15 : 0 });
    });
  }

  /** Which ramp colours the leg (skin for shorts/skirts, cloth for trousers). */
  legColorMask(c, lx, top, bottom) {
    const { B, S, R } = this;
    const mask = c.capsule(lx, top, lx, bottom, B.legR, B.legR - 0.6);
    if (S.bottom && S.bottom.type === 'trousers') return { mask, ramp: R.bottom };
    return { mask, ramp: R.skin };
  }

  legsSide(c, dy, step) {
    const { B, S, R } = this;
    // facing left: forward is -x
    const hipX = B.headCx + 1;
    const stride = step === 0 ? 0 : 9;
    const legs = step === 0
      ? [{ dx: 3, back: true }, { dx: -2, back: false }]
      : [{ dx: step === -1 ? stride : -stride, back: true }, { dx: step === -1 ? -stride : stride, back: false }];
    legs.forEach(({ dx, back }) => {
      const footX = hipX + dx;
      const footY = B.footY + dy;
      const ankleY = footY - 6;
      const top = B.hipY + dy - 2;
      const kneeX = hipX + dx * 0.5;
      const mask = c.capsule(hipX + (back ? 2 : -1), top, kneeX, (top + ankleY) / 2, B.legR);
      mask.union(c.capsule(kneeX, (top + ankleY) / 2, footX, ankleY, B.legR, B.legR - 0.6));
      const legRamp = S.bottom && S.bottom.type === 'trousers' ? R.bottom : R.skin;
      c.shade(mask, legRamp, { bevel: 4, bias: back ? -0.18 : 0 });
      if (S.socks) c.shade(c.rrect(footX - 5, ankleY - 4, footX + 5, ankleY + 2, 2), R.socks, { bevel: 3, bias: back ? -0.18 : 0 });
      const shoe = c.ellipse(footX - 3, footY - 3, 8, 4.2);
      shoe.union(c.rrect(footX - 6, footY - 7, footX + 5, footY - 2, 2));
      c.shade(shoe, R.shoes, { bevel: 3, bias: back ? -0.2 : 0 });
    });
  }

  // ----------------------------------------------------------------- bottoms
  bottoms(c, dy, facing) {
    const { B, S, R } = this;
    if (S.dress) return this.dressSkirt(c, dy, facing);
    if (!S.bottom) return;
    const side = facing === 'left';
    const hw = side ? 12 : B.torsoHW - 1;
    const cx = B.headCx + (side ? 1 : 0);
    const top = B.hipY + dy - 7;
    if (S.bottom.type === 'shorts') {
      const m = c.rrect(cx - hw - 1, top, cx + hw + 1, top + 14, 3);
      if (!side) m.union(c.rrect(cx - hw - 1, top + 6, cx - 1, top + 16, 2)).union(c.rrect(cx + 1, top + 6, cx + hw + 1, top + 16, 2));
      else m.union(c.rrect(cx - hw - 1, top + 6, cx + hw + 1, top + 16, 3));
      c.shade(m, R.bottom, { bevel: 4 });
      if (!side) c.line(cx, top + 8, cx, top + 15, R.bottom.d);
    } else if (S.bottom.type === 'trousers') {
      const m = c.rrect(cx - hw, top, cx + hw, top + 11, 3);
      c.shade(m, R.bottom, { bevel: 4 });
    } else if (S.bottom.type === 'skirt' || S.bottom.type === 'longskirt') {
      const len = S.bottom.type === 'longskirt' ? 26 : 16;
      const flare = side ? 4 : 6;
      const m = c.poly([[cx - hw, top], [cx + hw, top], [cx + hw + flare, top + len], [cx - hw - flare, top + len]]);
      c.shade(m, R.bottom, { bevel: 5 });
      // pleat lines
      for (let k = -1; k <= 1; k++) c.line(cx + k * 7, top + 5, cx + k * 9, top + len - 2, R.bottom.s);
    }
  }

  dressSkirt(c, dy, facing) {
    const { B, S, R } = this;
    const side = facing === 'left';
    const hw = side ? 13 : B.torsoHW;
    const cx = B.headCx + (side ? 1 : 0);
    const top = B.hipY + dy - 10;
    const len = S.body === 'adult' ? 22 : 15;
    const flare = side ? 5 : 8;
    const m = c.poly([[cx - hw, top], [cx + hw, top], [cx + hw + flare, top + len], [cx - hw - flare, top + len]]);
    m.union(c.ellipse(cx, top + len - 1, hw + flare, 3));
    c.shade(m, R.dress, { bevel: 5 });
    if (S.dress.type === 'uniform' || S.dress.type === 'pinafore') {
      for (let k = -2; k <= 2; k++) c.line(cx + k * 6, top + 4, cx + k * 8, top + len, R.dress.s);
    }
    if (S.dress.trim) c.line(cx - hw - flare + 2, top + len - 1, cx + hw + flare - 2, top + len - 1, hexRgb(S.dress.trim));
  }

  // ------------------------------------------------------------------- torso
  torso(c, dy, facing) {
    const { B, S, R } = this;
    const side = facing === 'left';
    const hw = side ? 12 : B.torsoHW;
    const cx = B.headCx + (side ? 1 : 0);
    const top = B.torsoTop + dy;
    const bot = B.torsoBot + dy;
    const bellyExtra = S.belly ? 3 : 0;
    let m = c.rrect(cx - hw, top, cx + hw, bot, side ? 7 : 9);
    if (S.belly) m.union(side ? c.ellipse(cx - 8, top + 24, 8, 10) : c.ellipse(cx, top + 22, hw + bellyExtra, 12));
    const bodyRamp = S.dress && S.dress.type !== 'pinafore' ? R.dress : R.top;
    c.shade(m, bodyRamp, { bevel: 7 });

    // pinafore: dress bib over tshirt
    if (S.dress && S.dress.type === 'pinafore' && facing !== 'up') {
      const bib = side ? c.rrect(cx - 9, top + 9, cx + 7, bot, 3) : c.rrect(cx - 11, top + 10, cx + 11, bot, 3);
      c.shade(bib, R.dress, { bevel: 4 });
      if (!side) {
        c.line(cx - 9, top + 1, cx - 9, top + 10, R.dress.s, 3);
        c.line(cx + 9, top + 1, cx + 9, top + 10, R.dress.s, 3);
        if (S.dress.pocket) c.shade(c.rrect(cx - 6, top + 18, cx + 6, top + 26, 2), ramp(S.dress.color), { bevel: 2, bias: 0.2 });
        c.fill(c.circle(cx - 9, top + 11, 1.6), '#fde047');
        c.fill(c.circle(cx + 9, top + 11, 1.6), '#fde047');
      }
    }
    if (S.dress && S.dress.type === 'uniform' && facing !== 'up') {
      // sailor-style white collar
      if (!side) {
        c.shade(c.poly([[cx - 13, top], [cx + 13, top], [cx + 4, top + 12], [cx, top + 9], [cx - 4, top + 12]]), ramp('#ffffff'), { bevel: 3 });
        c.fill(c.poly([[cx - 3, top + 9], [cx + 3, top + 9], [cx, top + 15]]), '#e11d48');
      } else {
        c.shade(c.poly([[cx - 4, top], [cx + 10, top], [cx + 6, top + 10], [cx - 2, top + 6]]), ramp('#ffffff'), { bevel: 3 });
      }
    }
    if (S.dress && S.dress.belt) c.fill(c.rrect(cx - hw + 1, bot - 6, cx + hw - 1, bot - 3, 0), S.dress.belt);
    if (S.dress && S.dress.type === 'nurse' && facing !== 'up') {
      if (!side) for (let y = top + 8; y < bot - 4; y += 6) c.fill(c.circle(cx, y, 1.3), '#7cc3f0');
    }

    // cardigan front opening
    if (S.top.cardigan && facing !== 'up') {
      if (!side) {
        c.shade(c.poly([[cx - 5, top + 2], [cx + 5, top + 2], [cx + 3, bot], [cx - 3, bot]]), ramp(S.top.cardigan), { bevel: 3 });
        for (let y = top + 10; y < bot - 3; y += 7) c.fill(c.circle(cx - 6, y, 1.4), '#fef3c7');
      }
    }

    // vest
    if (S.vest) {
      const vr = ramp(S.vest.color);
      const vest = side ? c.rrect(cx - hw + 1, top + 3, cx + hw - 1, bot - 1, 6) : c.rrect(cx - hw + 1, top + 3, cx + hw - 1, bot - 1, 7);
      if (!side && facing !== 'up') vest.subtract(c.poly([[cx - 5, top + 3], [cx + 5, top + 3], [cx, top + 16]]));
      c.shade(vest, vr, { bevel: 5 });
      const sy1 = top + 18, sy2 = top + 25;
      [sy1, sy2].forEach((sy) => c.fill(c.rrect(cx - hw + 2, sy, cx + hw - 2, sy + 2, 0), S.vest.stripe));
    }

    // apron
    if (S.apron && facing !== 'up') {
      const ar = ramp(S.apron);
      const apron = side
        ? c.rrect(cx - hw - 1, top + 12, cx - 2, bot + 18, 3)
        : c.rrect(cx - 12, top + 12, cx + 12, bot + 18, 4);
      c.shade(apron, ar, { bevel: 4 });
      if (!side) {
        c.line(cx - 8, top + 1, cx - 10, top + 12, ar.s, 2);
        c.line(cx + 8, top + 1, cx + 10, top + 12, ar.s, 2);
        c.shade(c.rrect(cx - 6, top + 26, cx + 6, top + 33, 2), ramp('#fda4af'), { bevel: 2 });
      }
    }

    // collar
    if (S.top.collar && facing !== 'up' && !(S.dress && S.dress.type === 'uniform')) {
      const cr = ramp(S.top.collar === S.top.color ? S.top.color : S.top.collar);
      if (!side) {
        c.shade(c.poly([[cx - 11, top - 1], [cx - 1, top + 2], [cx - 4, top + 9]]), cr, { bevel: 2, bias: 0.15 });
        c.shade(c.poly([[cx + 11, top - 1], [cx + 1, top + 2], [cx + 4, top + 9]]), cr, { bevel: 2, bias: 0.15 });
        if (S.top.collar !== S.top.color) {
          // school shirt: placket + buttons
          c.line(cx, top + 4, cx, bot - 2, R.top.s);
          for (let y = top + 10; y < bot - 3; y += 7) c.fill(c.circle(cx + 1.5, y, 1), R.top.d);
        } else {
          c.line(cx, top + 5, cx, bot - 2, R.top.s);
        }
      } else {
        c.shade(c.poly([[cx - 6, top - 1], [cx + 3, top], [cx - 3, top + 8]]), cr, { bevel: 2, bias: 0.15 });
      }
    }
    if (S.top.pocket && facing === 'down') c.stroke(c.rrect(cx + 4, top + 9, cx + 12, top + 17, 1), R.top.d);
    if (S.top.badge && facing === 'down') {
      // school badge: shield with red & gold
      c.fill(c.poly([[cx - 13, top + 9], [cx - 5, top + 9], [cx - 5, top + 15], [cx - 9, top + 18], [cx - 13, top + 15]]), '#1d4ed8');
      c.fill(c.poly([[cx - 12, top + 10], [cx - 6, top + 10], [cx - 6, top + 14], [cx - 9, top + 16], [cx - 12, top + 14]]), '#fde047');
      c.fill(c.rrect(cx - 10, top + 11, cx - 8, top + 15, 0), '#dc2626');
    }
    if (S.top.idcard && facing !== 'up') {
      const ix = side ? cx - 8 : cx - 12;
      c.line(ix + 3, top + 2, ix + 3, top + 12, '#1e3a8a');
      c.shade(c.rrect(ix, top + 12, ix + 7, top + 21, 1), ramp('#fef9c3'), { bevel: 2 });
      c.fill(c.rrect(ix + 2, top + 14, ix + 5, top + 16, 0), '#10b981');
    }
    if (S.top.epaulette && facing !== 'left') {
      c.fill(c.rrect(cx - hw + 1, top + 1, cx - hw + 9, top + 4, 1), S.top.epaulette);
      c.fill(c.rrect(cx + hw - 9, top + 1, cx + hw - 1, top + 4, 1), S.top.epaulette);
    }
    if (S.belt) c.fill(c.rrect(cx - hw + 1, bot - 5, cx + hw - 1, bot - 2, 0), S.belt);
    if (S.belt && facing === 'down') c.fill(c.rrect(cx - 3, bot - 6, cx + 3, bot - 1, 1), '#e5c76b');
  }

  // -------------------------------------------------------------------- arms
  /** pose: {lAng, rAng} angles in degrees from straight-down (positive = outward) and lift. */
  armFront(c, dy, sg, swing, opts = {}) {
    const { B, S, R } = this;
    const sx = B.headCx + sg * (B.torsoHW + 1);
    const sy = B.shoulderY + dy;
    let hx, hy;
    if (opts.up) {
      hx = sx + sg * 9;
      hy = sy - B.armLen + 2;
    } else {
      hx = sx + sg * 3 - sg * Math.max(0, swing) * 1;
      hy = sy + B.armLen - Math.abs(Math.min(0, swing)) * 3 + Math.max(0, swing) * 1;
    }
    const sleeveColor = S.vest && S.top.sleeve === 'long' ? R.top : (S.dress && S.dress.type !== 'pinafore' ? R.dress : R.top);
    const sleeveRamp = S.top.cardigan ? R.top : sleeveColor;
    const elbowT = S.top.sleeve === 'long' ? 0.92 : 0.42;
    const ex = sx + (hx - sx) * elbowT, ey = sy + (hy - sy) * elbowT;
    // skin arm under sleeve
    c.shade(c.capsule(sx, sy, hx, hy, B.armR, B.armR - 0.8), this.R.skin, { bevel: 3, bias: opts.back ? -0.15 : 0 });
    c.shade(c.capsule(sx, sy, ex, ey, B.armR + 1.2), sleeveRamp, { bevel: 3, bias: opts.back ? -0.15 : 0 });
    c.shade(c.circle(hx, hy + (opts.up ? -1 : 1), B.handR), this.R.skin, { bevel: 3, bias: opts.back ? -0.15 : 0 });
  }

  armSide(c, dy, swing, back) {
    const { B, S, R } = this;
    const sx = B.headCx + 2;
    const sy = B.shoulderY + dy;
    const hx = sx - swing * 8;
    const hy = sy + B.armLen - Math.abs(swing) * 2;
    const sleeveRamp = S.dress && S.dress.type !== 'pinafore' ? R.dress : R.top;
    const elbowT = S.top.sleeve === 'long' ? 0.92 : 0.42;
    const ex = sx + (hx - sx) * elbowT, ey = sy + (hy - sy) * elbowT;
    const bias = back ? -0.2 : 0;
    c.shade(c.capsule(sx, sy, hx, hy, B.armR, B.armR - 0.8), R.skin, { bevel: 3, bias });
    c.shade(c.capsule(sx, sy, ex, ey, B.armR + 1.2), sleeveRamp, { bevel: 3, bias });
    c.shade(c.circle(hx, hy + 1, B.handR), R.skin, { bevel: 3, bias });
  }

  // -------------------------------------------------------------------- head
  head(c, dy, facing) {
    const { B, S, R } = this;
    const side = facing === 'left';
    const cx = B.headCx + (side ? B.sideHeadDX : 0);
    const cy = B.headCy + dy;
    // neck
    c.shade(c.rrect(B.headCx - 5, cy + B.headRy - 6, B.headCx + 5, B.torsoTop + dy + 3, 2), R.skin, { bevel: 3, bias: -0.25 });
    // back hair layer (behind head) for long styles
    this.hairBack(c, cx, cy, facing);
    // ears
    if (facing === 'down' || facing === 'up') {
      c.shade(c.ellipse(cx - B.headRx + 1, cy + 4, 4, 5.5), R.skin, { bevel: 3 });
      c.shade(c.ellipse(cx + B.headRx - 1, cy + 4, 4, 5.5), R.skin, { bevel: 3 });
    }
    // skull / face
    const rx = side ? Math.round(B.headRx * 0.92) : B.headRx;
    const face = c.ellipse(cx, cy, rx, B.headRy);
    if (!side) {
      face.union(c.ellipse(cx, cy + 6, B.headRx - 3, B.headRy - 5));
    } else {
      face.union(c.ellipse(cx - 2, cy + 6, rx - 3, B.headRy - 5));
    }
    c.shade(face, R.skin, { bevel: 12, spec: false, bias: 0.08 });
    if (facing !== 'up') this.face(c, cx, cy, facing);
    this.hairFront(c, cx, cy, facing);
    if (side) c.shade(c.ellipse(cx + 4, cy + 5, 3.6, 5), R.skin, { bevel: 3, bias: 0.05 });
    this.headwear(c, cx, cy, facing);
  }

  face(c, cx, cy, facing) {
    const { B, S } = this;
    const eyeRamp = ramp(S.eyes);
    const ey = B.eyeY + (cy - B.headCy);
    const drawEye = (ex) => {
      const w = B.eyeW, h = B.eyeH;
      c.fill(c.rrect(ex - w / 2, ey - h / 2, ex + w / 2, ey + h / 2, Math.min(w, h) / 2.2), EYE_DARK);
      c.fill(c.rrect(ex - w / 2 + 1, ey, ex + w / 2 - 1, ey + h / 2 - 1, 1), eyeRamp.l);
      c.fill(c.rrect(ex - w / 2 + 1, ey - h / 2 + 1, ex - w / 2 + 1 + Math.max(1, w / 3), ey - h / 2 + 1 + Math.max(1, h / 3), 0), '#ffffff');
      if (S.lashes) c.line(ex - w / 2 - 1, ey - h / 2, ex + w / 2, ey - h / 2 - 1, EYE_DARK);
    };
    if (facing === 'down') {
      drawEye(cx - B.eyeDX);
      drawEye(cx + B.eyeDX);
      // brows
      const by = ey - B.eyeH / 2 - 4;
      const browCol = ramp(S.hair).d;
      c.line(cx - B.eyeDX - 3, by + 1, cx - B.eyeDX + 2, by, browCol);
      c.line(cx + B.eyeDX - 2, by, cx + B.eyeDX + 3, by + 1, browCol);
      // blush
      c.fill(c.ellipse(cx - B.eyeDX - 4, ey + B.eyeH / 2 + 3, 3.2, 1.6), BLUSH);
      c.fill(c.ellipse(cx + B.eyeDX + 4, ey + B.eyeH / 2 + 3, 3.2, 1.6), BLUSH);
      // nose & mouth
      c.px(cx, ey + B.eyeH / 2 + 1, ramp(S.skin).s);
      const my = ey + B.eyeH / 2 + 5;
      c.line(cx - 3, my, cx + 3, my, MOUTH);
      c.px(cx - 4, my - 1, MOUTH);
      c.px(cx + 4, my - 1, MOUTH);
      if (S.mustache) c.fill(c.rrect(cx - 5, my - 3, cx + 5, my - 1, 1), ramp(S.hair).s);
      if (S.mask) {
        const mr = ramp(S.mask);
        c.shade(c.rrect(cx - 12, ey + 4, cx + 12, ey + 15, 4), mr, { bevel: 3 });
        c.line(cx - 12, ey + 6, cx - B.headRx + 1, ey + 2, mr.s);
        c.line(cx + 12, ey + 6, cx + B.headRx - 1, ey + 2, mr.s);
      }
      if (S.glasses) {
        const g = '#3a2f4f';
        c.stroke(c.rrect(cx - B.eyeDX - 5, ey - 5, cx - B.eyeDX + 5, ey + 4, 2), g);
        c.stroke(c.rrect(cx + B.eyeDX - 5, ey - 5, cx + B.eyeDX + 5, ey + 4, 2), g);
        c.line(cx - B.eyeDX + 5, ey - 2, cx + B.eyeDX - 5, ey - 2, g);
      }
    } else {
      // facing left — single eye near front
      const ex = cx - B.eyeDX - 2;
      drawEye(ex);
      const browCol = ramp(S.hair).d;
      c.line(ex - 3, ey - B.eyeH / 2 - 3, ex + 2, ey - B.eyeH / 2 - 4, browCol);
      c.fill(c.ellipse(ex + 3, ey + B.eyeH / 2 + 3, 3, 1.5), BLUSH);
      // nose bump & mouth
      c.px(cx - B.headRx, ey + B.eyeH / 2, ramp(S.skin).s);
      const my = ey + B.eyeH / 2 + 5;
      c.line(cx - B.headRx + 4, my, cx - B.headRx + 7, my, MOUTH);
      if (S.mustache) c.fill(c.rrect(cx - B.headRx + 2, my - 3, cx - B.headRx + 9, my - 1, 1), ramp(S.hair).s);
      if (S.mask) {
        const mr = ramp(S.mask);
        c.shade(c.rrect(cx - B.headRx - 1, ey + 4, cx - 4, ey + 15, 4), mr, { bevel: 3 });
        c.line(cx - 4, ey + 6, cx + 6, ey + 3, mr.s);
      }
      if (S.glasses) {
        const g = '#3a2f4f';
        c.stroke(c.rrect(ex - 5, ey - 5, ex + 5, ey + 4, 2), g);
        c.line(ex + 5, ey - 2, cx + 6, ey - 3, g);
      }
    }
  }

  hairBack(c, cx, cy, facing) {
    const { B, S, R } = this;
    if (S.hairStyle === 'bob') {
      const m = facing === 'left'
        ? c.ellipse(cx + 4, cy + 2, B.headRx + 3, B.headRy + 2)
        : c.ellipse(cx, cy + 2, B.headRx + 4, B.headRy + 2);
      m.intersect(c.rrect(0, 0, 128, cy + B.headRy - 2, 0));
      c.shade(m, R.hair, { bevel: 6 });
    }
    if (S.hairStyle === 'pigtails' && facing === 'up') this.pigtails(c, cx, cy, facing);
    if (S.hairStyle === 'ponytail' && facing === 'down') {
      const m = c.ellipse(cx + B.headRx - 2, cy + 10, 6, 12);
      c.shade(m, R.hair, { bevel: 5, bias: -0.2 });
    }
  }

  pigtails(c, cx, cy, facing) {
    const { B, S, R } = this;
    const tails = facing === 'left' ? [1] : [-1, 1];
    tails.forEach((sg) => {
      const tx = facing === 'left' ? cx + B.headRx - 1 : cx + sg * (B.headRx + 4);
      const m = c.ellipse(tx, cy + 10, 7, 12);
      m.union(c.ellipse(tx + sg * 2, cy + 20, 5, 6));
      c.shade(m, R.hair, { bevel: 5 });
      // ribbon
      const rr = ramp(S.ribbon);
      const ry = cy - 2;
      c.shade(c.poly([[tx - 8, ry - 5], [tx, ry], [tx - 8, ry + 5]]), rr, { bevel: 2 });
      c.shade(c.poly([[tx + 8, ry - 5], [tx, ry], [tx + 8, ry + 5]]), rr, { bevel: 2 });
      c.shade(c.circle(tx, ry, 2.6), rr, { bevel: 2, bias: 0.1 });
    });
  }

  hairFront(c, cx, cy, facing) {
    const { B, S, R } = this;
    const hr = R.hair;
    const style = S.hairStyle;
    const top = cy - B.headRy;

    if (facing === 'up') {
      // full back of head
      const m = c.ellipse(cx, cy - 2, B.headRx + 3, B.headRy + 2);
      m.intersect(c.rrect(0, 0, 128, cy + B.headRy - (style === 'bob' ? 1 : 6), 0));
      if (style === 'receding') m.subtract(c.rrect(0, 0, 128, 0, 0));
      c.shade(m, hr, { bevel: 9 });
      // hair strands
      c.line(cx, top + 2, cx, cy + 10, hr.s);
      c.line(cx - 9, top + 6, cx - 11, cy + 12, hr.s);
      c.line(cx + 9, top + 6, cx + 11, cy + 12, hr.s);
      if (style === 'bun') c.shade(c.ellipse(cx, top + 2, 10, 8), hr, { bevel: 6 });
      if (style === 'pigtails') this.pigtails(c, cx, cy, 'down');
      if (style === 'ponytail') {
        c.shade(c.ellipse(cx, cy + 16, 6, 13), hr, { bevel: 5 });
        c.shade(c.circle(cx, top + 9, 3), ramp(S.ribbon), { bevel: 2 });
      }
      return;
    }

    const side = facing === 'left';
    // hair cap
    let cap = side
      ? c.ellipse(cx + 3, cy - 3, B.headRx + 2, B.headRy + 1)
      : c.ellipse(cx, cy - 3, B.headRx + 3, B.headRy + 1);
    const capLimit = c.rrect(0, 0, 128, cy + (side ? 10 : 6), 0);
    cap.intersect(capLimit);
    // face window
    const fw = side
      ? c.ellipse(cx - 8, cy + 8, B.headRx - 6, B.headRy - 7)
      : c.ellipse(cx, cy + 7, B.headRx - 3, B.headRy - 7);
    if (style === 'receding') fw.union(side ? c.ellipse(cx - 6, cy - 2, B.headRx - 8, B.headRy - 8) : c.ellipse(cx, cy - 4, B.headRx - 7, B.headRy - 8));
    cap.subtract(fw);
    if (side) {
      // back of head fully covered
      cap.union(c.ellipse(cx + 8, cy + 1, B.headRx - 6, B.headRy - 3).intersect(c.rrect(0, 0, 128, cy + B.headRy - 6, 0)));
    }

    // fringe tips
    const fy = cy + 7 - (B.headRy - 7); // top of face window
    const tips = [];
    if (style === 'spiky') {
      (side ? [-16, -8, 0] : [-15, -6, 3, 12]).forEach((dx) => tips.push(c.poly([[cx + dx - 5, fy - 1], [cx + dx + 5, fy - 1], [cx + dx + (side ? -2 : 1), fy + 8]])));
      // spikes on crown
      (side ? [6, 16] : [-12, 0, 12]).forEach((dx) => tips.push(c.poly([[cx + dx - 6, top + 4], [cx + dx + 6, top + 4], [cx + dx + 2, top - 4]])));
    } else if (style === 'pigtails' || style === 'ponytail' || style === 'bob') {
      // blunt bangs
      tips.push(side ? c.rrect(cx - B.headRx + 3, fy - 2, cx + 2, fy + 6, 3) : c.rrect(cx - B.headRx + 6, fy - 2, cx + B.headRx - 6, fy + 6, 3));
      if (!side) tips.push(c.poly([[cx - 2, fy + 5], [cx + 4, fy + 5], [cx + 1, fy + 9]]));
    } else if (style === 'bun' || style === 'short') {
      tips.push(side ? c.poly([[cx - B.headRx + 4, fy - 2], [cx + 4, fy - 2], [cx - B.headRx + 6, fy + 6]]) : c.poly([[cx - 14, fy - 2], [cx + 6, fy - 2], [cx - 12, fy + 6]]));
      if (!side) tips.push(c.poly([[cx + 2, fy - 2], [cx + 15, fy - 2], [cx + 14, fy + 5]]));
    }
    tips.forEach((t) => cap.union(t));

    // side locks
    if (style === 'bob' && !side) {
      cap.union(c.rrect(cx - B.headRx - 3, cy - 4, cx - B.headRx + 5, cy + 14, 3));
      cap.union(c.rrect(cx + B.headRx - 5, cy - 4, cx + B.headRx + 3, cy + 14, 3));
    }
    if ((style === 'spiky' || style === 'short' || style === 'receding') && !side) {
      cap.union(c.rrect(cx - B.headRx - 1, cy - 6, cx - B.headRx + 4, cy + 3, 2));
      cap.union(c.rrect(cx + B.headRx - 4, cy - 6, cx + B.headRx + 1, cy + 3, 2));
    }

    c.shade(cap, hr, { bevel: 8 });
    // anime shine band
    const shine = side ? c.ellipse(cx - 2, top + 9, 9, 2.6) : c.ellipse(cx - 7, top + 9, 9, 2.6);
    shine.intersect(cap);
    c.fill(shine, hr.h);
    // strand lines
    if (!side) {
      c.line(cx - 4, top + 3, cx - 8, fy, hr.s);
      c.line(cx + 6, top + 3, cx + 9, fy, hr.s);
    } else {
      c.line(cx + 4, top + 4, cx + 14, cy + 2, hr.s);
    }

    if (style === 'bun') {
      const bx = side ? cx + 10 : cx;
      const by = side ? top + 6 : top + 1;
      c.shade(c.ellipse(bx, by, 10, 8), hr, { bevel: 6 });
      c.line(bx - 6, by, bx + 5, by - 3, hr.s);
    }
    if (style === 'pigtails') this.pigtails(c, cx, cy, facing);
    if (style === 'ponytail' && side) {
      const m = c.ellipse(cx + B.headRx + 3, cy + 6, 6, 13);
      c.shade(m, hr, { bevel: 5 });
      c.shade(c.circle(cx + B.headRx - 2, cy - 4, 3), ramp(S.ribbon), { bevel: 2 });
    }
    if (style === 'ponytail' && !side) {
      c.shade(c.circle(cx + B.headRx - 3, cy - 10, 3.2), ramp(S.ribbon), { bevel: 2 });
    }
  }

  headwear(c, cx, cy, facing) {
    const { B, S } = this;
    const top = cy - B.headRy;
    const side = facing === 'left';
    if (S.hat === 'officer') {
      const hr = ramp('#1e3a5f');
      const crown = side ? c.rrect(cx - B.headRx + 1, top - 6, cx + B.headRx + 3, top + 9, 5) : c.rrect(cx - B.headRx - 2, top - 6, cx + B.headRx + 2, top + 9, 6);
      c.shade(crown, hr, { bevel: 5 });
      c.fill(side ? c.rrect(cx - B.headRx + 1, top + 5, cx + B.headRx + 3, top + 9, 0) : c.rrect(cx - B.headRx - 2, top + 5, cx + B.headRx + 2, top + 9, 0), '#0f1a2e');
      if (facing !== 'up') {
        const visor = side ? c.ellipse(cx - B.headRx + 1, top + 10, 10, 3.2) : c.ellipse(cx, top + 10, B.headRx - 2, 4);
        c.shade(visor, ramp('#141a26'), { bevel: 2 });
        if (!side) {
          c.shade(c.circle(cx, top + 1, 3.6), ramp('#f6c945'), { bevel: 2 });
          c.fill(c.circle(cx, top + 1, 1.4), '#10b981');
        }
      }
    } else if (S.hat === 'nurse') {
      const nr = ramp('#ffffff');
      const capm = side ? c.rrect(cx - 6, top - 5, cx + 12, top + 4, 2) : c.rrect(cx - 11, top - 5, cx + 11, top + 4, 2);
      c.shade(capm, nr, { bevel: 3 });
      if (facing !== 'up') {
        const rx = side ? cx + 3 : cx;
        c.fill(c.rrect(rx - 1, top - 4, rx + 1, top + 3, 0), '#e11d48');
        c.fill(c.rrect(rx - 4, top - 1, rx + 4, top + 1, 0), '#e11d48');
      }
    } else if (S.hat === 'brim') {
      const br = ramp('#d9b46a');
      const brim = c.ellipse(cx + (side ? 2 : 0), top + 8, B.headRx + 9, 6);
      c.shade(brim, br, { bevel: 3 });
      const crown = c.ellipse(cx + (side ? 2 : 0), top + 3, B.headRx - 4, 9);
      crown.intersect(c.rrect(0, 0, 128, top + 8, 0));
      c.shade(crown, br, { bevel: 5 });
      c.fill(c.rrect(cx - B.headRx + 5 + (side ? 2 : 0), top + 4, cx + B.headRx - 5 + (side ? 2 : 0), top + 7, 0), '#3f7f5a');
    }
  }

  // ------------------------------------------------------------------- frame
  draw(dir, frame, extra = null) {
    const c = new Pix(128, 128);
    const { B } = this;
    const facing = dir === 'right' ? 'left' : dir;
    const pose = extra ? { bob: extra === 'cheerB' ? -5 : extra === 'breathe' ? 1 : 0, step: 0 } : walkPose(frame);
    const dy = pose.bob;
    const jump = extra === 'cheerB' ? -5 : 0;
    c.groundShadow(64, B.footY - 1, extra === 'cheerB' ? 17 : 21, 5, 92);

    const bodyDy = dy;
    const legDy = jump;

    if (facing === 'left') {
      const swing = pose.step;
      this.armSide(c, bodyDy, -swing, true);
      this.legsSide(c, legDy, pose.step);
      this.bottoms(c, bodyDy, facing);
      this.torso(c, bodyDy, facing);
      this.armSide(c, bodyDy, swing, false);
      this.head(c, bodyDy, facing);
    } else {
      const armL = { swing: pose.step === 1 ? 1 : pose.step === -1 ? -1 : 0 };
      const armR = { swing: -armL.swing };
      this.legsFront(c, legDy, pose.step, facing);
      if (facing === 'up') {
        this.bottoms(c, bodyDy, facing);
        this.torso(c, bodyDy, facing);
        this.armFront(c, bodyDy, -1, armL.swing);
        this.armFront(c, bodyDy, 1, armR.swing);
        this.head(c, bodyDy, facing);
      } else {
        this.bottoms(c, bodyDy, facing);
        this.torso(c, bodyDy, facing);
        const upL = extra === 'cheerA' || extra === 'cheerB';
        const upR = upL || extra === 'wave';
        this.armFront(c, bodyDy, -1, armL.swing, { up: upL });
        this.armFront(c, bodyDy, 1, armR.swing, { up: upR });
        this.head(c, bodyDy, facing);
      }
    }
    c.silhouette(OUTLINE);
    return dir === 'right' ? c.flipH() : c;
  }
}

/** Renders the full 512×640 sheet for a character spec. */
export function renderCharacterSheet(key) {
  const spec = CHARACTERS[key];
  const painter = new CharPainter(spec);
  const sheet = new Pix(512, 640);
  ['down', 'left', 'right', 'up'].forEach((dir, row) => {
    for (let f = 0; f < 4; f++) sheet.blit(painter.draw(dir, f), f * 128, row * 128);
  });
  ['breathe', 'cheerA', 'cheerB', 'wave'].forEach((ex, i) => sheet.blit(painter.draw('down', 0, ex), i * 128, 4 * 128));
  return sheet;
}

/** 192×192 bust portrait (head & shoulders, 2× nearest) for the dialogue box. */
export function renderPortrait(key) {
  const spec = CHARACTERS[key];
  const painter = new CharPainter(spec);
  const f = painter.draw('down', 0);
  const B = BODY[spec.body];
  const top = Math.max(0, B.headCy - B.headRy - 14);
  return f.crop(16, top, 96, 96).scaleInt(2);
}
