// The world behind the run: three parallax layers (sky and sun, far hills with the barn, the
// windmill and the farmhouse, a mid layer of fences, corn and pines) over a scrolling dirt
// track, plus the Pinewood gate the turkey is running for. Every prop is placed by a hash of
// its world segment, so the countryside is endless, deterministic and identical in every
// render of the same scroll position — no stored level data, no assets, all drawn.
import { ESCAPE_METERS, FIELD, METERS_PER_PIXEL, PALETTE, TURKEY } from './config.js';

const GROUND = FIELD.groundY;

/** Deterministic 0..1 hash of a segment index and a salt: the countryside's dice. */
function hash(segment, salt) {
  let h = (segment * 374761393 + salt * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/** Blend two #rrggbb colours; used to walk the sky from dawn to dusk across the run. */
export function lerpColor(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

/** The sky palette at a run progress of 0..1 (stage skies blended at their boundaries). */
export function skyAt(progress) {
  const skies = PALETTE.skies;
  const scaled = Math.min(0.999, Math.max(0, progress)) * (skies.length - 1);
  const index = Math.floor(scaled);
  const t = scaled - index;
  const a = skies[index];
  const b = skies[Math.min(skies.length - 1, index + 1)];
  return {
    top: lerpColor(a.top, b.top, t),
    mid: lerpColor(a.mid, b.mid, t),
    low: lerpColor(a.low, b.low, t),
    sun: lerpColor(a.sun, b.sun, t),
    hillFar: lerpColor(a.hillFar, b.hillFar, t),
    hillNear: lerpColor(a.hillNear, b.hillNear, t),
  };
}

function drawCloud(ctx, x, y, scale, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, y, 52 * scale, 17 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 34 * scale, y + 5 * scale, 34 * scale, 13 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 36 * scale, y + 4 * scale, 38 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * scale, y - 11 * scale, 34 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBarn(ctx, x, baseY, scale, body, roof) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = body;
  ctx.fillRect(-52, -86, 104, 86);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(-62, -84);
  ctx.lineTo(0, -122);
  ctx.lineTo(62, -84);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,246,232,0.85)';
  ctx.fillRect(-16, -58, 32, 58);
  ctx.strokeStyle = 'rgba(58,33,16,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-16, -58); ctx.lineTo(16, 0);
  ctx.moveTo(16, -58); ctx.lineTo(-16, 0);
  ctx.stroke();
  ctx.fillRect(-8, -104, 16, 16);
  ctx.restore();
}

function drawWindmill(ctx, x, baseY, scale, time, color) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-16, 0); ctx.lineTo(0, -128);
  ctx.moveTo(16, 0); ctx.lineTo(0, -128);
  ctx.moveTo(-9, -44); ctx.lineTo(9, -44);
  ctx.stroke();
  ctx.translate(0, -128);
  ctx.rotate(time * 0.7);
  ctx.fillStyle = color;
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(7, -8);
    ctx.lineTo(7, -42);
    ctx.lineTo(-3, -42);
    ctx.lineTo(-3, -8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawFarmhouse(ctx, x, baseY, scale) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#e8dcc4';
  ctx.fillRect(-70, -78, 140, 78);
  ctx.fillStyle = '#8a4a2b';
  ctx.beginPath();
  ctx.moveTo(-82, -76);
  ctx.lineTo(0, -116);
  ctx.lineTo(82, -76);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6d4a2f';
  ctx.fillRect(38, -128, 16, 34);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-52, -58, 20, 20);
  ctx.fillRect(14, -58, 20, 20);
  ctx.fillStyle = '#7a4a26';
  ctx.fillRect(-10, -44, 22, 44);
  ctx.restore();
}

function drawPine(ctx, x, baseY, scale, dark) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#5d3c17';
  ctx.fillRect(-4, -18, 8, 18);
  ctx.fillStyle = dark;
  for (let i = 0; i < 3; i += 1) {
    const w = 44 - i * 10;
    const y = -14 - i * 22;
    ctx.beginPath();
    ctx.moveTo(-w / 2, y);
    ctx.lineTo(w / 2, y);
    ctx.lineTo(0, y - 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawFenceRun(ctx, scrollX, stageIndex) {
  // A split-rail fence scrolling at half speed along the back of the track.
  const parallax = 0.5;
  const spacing = 132;
  const offset = (scrollX * parallax) % spacing;
  const baseY = GROUND - 6;
  ctx.strokeStyle = '#8a5a2b';
  ctx.fillStyle = '#9c6b30';
  for (let x = -offset - spacing; x < FIELD.width + spacing; x += spacing) {
    ctx.fillRect(x, baseY - 56, 9, 56);
    ctx.fillRect(x + spacing - 9, baseY - 56, 9, 56);
  }
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-spacing, baseY - 44);
  ctx.lineTo(FIELD.width + spacing, baseY - 44);
  ctx.moveTo(-spacing, baseY - 20);
  ctx.lineTo(FIELD.width + spacing, baseY - 20);
  ctx.stroke();
  if (stageIndex === 2) {
    // In the woods the fence gives out; pines crowd in behind the track instead.
    const pineSpacing = 210;
    const pineOffset = (scrollX * parallax) % pineSpacing;
    for (let x = -pineOffset - pineSpacing; x < FIELD.width + pineSpacing; x += pineSpacing) {
      const segment = Math.floor((scrollX * parallax + x) / pineSpacing);
      drawPine(ctx, x + hash(segment, 7) * 60, baseY - 30, 0.9 + hash(segment, 8) * 0.5, '#33502e');
    }
  }
}

function drawCornRow(ctx, scrollX) {
  // Corn stalks standing in the mid layer, tassels up, at the same half-speed parallax.
  const parallax = 0.5;
  const spacing = 86;
  const offset = (scrollX * parallax) % spacing;
  for (let x = -offset - spacing; x < FIELD.width + spacing; x += spacing) {
    const segment = Math.floor((scrollX * parallax + x) / spacing);
    const h = hash(segment, 21);
    if (h < 0.3) continue;
    const height = 74 + h * 36;
    const baseY = GROUND - 2;
    ctx.strokeStyle = '#5f8f3e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + 4, baseY - height * 0.6, x + (h - 0.5) * 10, baseY - height);
    ctx.stroke();
    ctx.fillStyle = '#7fae4c';
    for (let leaf = 0; leaf < 3; leaf += 1) {
      const ly = baseY - height * (0.35 + leaf * 0.22);
      ctx.beginPath();
      ctx.ellipse(x + (leaf % 2 === 0 ? -9 : 9), ly, 11, 4, leaf % 2 === 0 ? -0.5 : 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(x + 5, baseY - height * 0.55, 5, 10, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c96a';
    ctx.fillRect(x - 3, baseY - height - 8, 6, 10);
  }
}

/** Sky, sun, clouds, far hills and their landmarks, then the mid layer. Called before the ground. */
export function drawBackground(ctx, state) {
  const progress = Math.min(1, state.distance / ESCAPE_METERS);
  const sky = skyAt(progress);
  const gradient = ctx.createLinearGradient(0, 0, 0, GROUND);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(0.62, sky.mid);
  gradient.addColorStop(1, sky.low);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, GROUND + 2);

  // The sun rides lower as the run goes on.
  const sunX = 1050 - progress * 260;
  const sunY = 92 + progress * 120;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
  glow.addColorStop(0, sky.sun);
  glow.addColorStop(1, 'rgba(255, 220, 150, 0)');
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.globalAlpha = 1;
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 40, 0, Math.PI * 2);
  ctx.fill();

  // Clouds at a slow parallax, drifting a little on their own.
  const cloudScroll = state.scrollX * 0.1 + state.time * 6;
  const cloudSpacing = 460;
  const cloudOffset = cloudScroll % cloudSpacing;
  for (let x = -cloudOffset - cloudSpacing; x < FIELD.width + cloudSpacing; x += cloudSpacing) {
    const segment = Math.floor((cloudScroll + x) / cloudSpacing);
    drawCloud(ctx, x + hash(segment, 3) * 120, 52 + hash(segment, 4) * 110, 0.8 + hash(segment, 5) * 0.7, 0.55 + hash(segment, 6) * 0.3);
  }

  // Far hills: two rolling sine ridges, the farther one slower.
  for (const layer of [{ p: 0.16, amp: 26, base: GROUND - 118, color: sky.hillFar }, { p: 0.3, amp: 34, base: GROUND - 62, color: sky.hillNear }]) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, GROUND + 2);
    for (let x = 0; x <= FIELD.width; x += 16) {
      const wx = x + state.scrollX * layer.p;
      const y = layer.base - Math.sin(wx * 0.004) * layer.amp - Math.sin(wx * 0.011 + 2) * layer.amp * 0.4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, GROUND + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Landmarks on the far ridge, placed by world position so they pass once and are gone.
  const farScroll = state.scrollX * 0.3;
  const barnX = 1500 - farScroll;
  if (barnX > -260 && barnX < FIELD.width + 260) drawBarn(ctx, barnX, GROUND - 96, 1.05, '#a03d2d', '#6d3423');
  const millX = 3400 - farScroll;
  if (millX > -200 && millX < FIELD.width + 200) drawWindmill(ctx, millX, GROUND - 92, 1.0, state.time, '#5d4630');
  const houseX = 7600 - farScroll;
  if (houseX > -260 && houseX < FIELD.width + 260) drawFarmhouse(ctx, houseX, GROUND - 90, 1.1);
  if (state.stageIndex === 2) {
    const pineSpacing = 300;
    const pineOffset = farScroll % pineSpacing;
    for (let x = -pineOffset - pineSpacing; x < FIELD.width + pineSpacing; x += pineSpacing) {
      const segment = Math.floor((farScroll + x) / pineSpacing);
      drawPine(ctx, x + hash(segment, 11) * 90, GROUND - 84, 1.1 + hash(segment, 12) * 0.6, '#2c4429');
    }
  }

  drawFenceRun(ctx, state.scrollX, state.stageIndex);
  if (state.stageIndex < 2) drawCornRow(ctx, state.scrollX);
}

/** The dirt track itself, with hashed stones, tufts and the odd pumpkin rushing past. */
export function drawGround(ctx, state) {
  const gradient = ctx.createLinearGradient(0, GROUND, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.groundTop);
  gradient.addColorStop(0.25, PALETTE.ground);
  gradient.addColorStop(1, PALETTE.groundDark);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, GROUND, FIELD.width, FIELD.height - GROUND);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, GROUND, FIELD.width, 7);

  // The worn running path.
  ctx.fillStyle = 'rgba(93, 60, 23, 0.35)';
  ctx.fillRect(0, GROUND + 30, FIELD.width, 52);

  const spacing = 74;
  const offset = state.scrollX % spacing;
  for (let x = -offset - spacing; x < FIELD.width + spacing; x += spacing) {
    const segment = Math.floor((state.scrollX + x) / spacing);
    const h1 = hash(segment, 31);
    const h2 = hash(segment, 32);
    const h3 = hash(segment, 33);
    if (h1 < 0.55) {
      // A tuft of grass at the track's edge.
      ctx.strokeStyle = PALETTE.grass;
      ctx.lineWidth = 2.5;
      const tx = x + h2 * 40;
      ctx.beginPath();
      ctx.moveTo(tx, GROUND + 8);
      ctx.lineTo(tx - 4, GROUND - 4 - h3 * 5);
      ctx.moveTo(tx + 4, GROUND + 8);
      ctx.lineTo(tx + 5, GROUND - 6 - h2 * 5);
      ctx.moveTo(tx + 8, GROUND + 8);
      ctx.lineTo(tx + 13, GROUND - 3 - h3 * 4);
      ctx.stroke();
    }
    if (h2 < 0.4) {
      ctx.fillStyle = 'rgba(70, 44, 16, 0.5)';
      ctx.beginPath();
      ctx.ellipse(x + h3 * 52, GROUND + 52 + h1 * 34, 6 + h3 * 8, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (h3 > 0.93) {
      // A leftover pumpkin from the patch.
      const px = x + h1 * 40;
      ctx.fillStyle = '#e2703a';
      ctx.beginPath();
      ctx.ellipse(px, GROUND + 20, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(122, 62, 20, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 7, GROUND + 12);
      ctx.quadraticCurveTo(px - 4, GROUND + 20, px - 7, GROUND + 28);
      ctx.moveTo(px + 7, GROUND + 12);
      ctx.quadraticCurveTo(px + 4, GROUND + 20, px + 7, GROUND + 28);
      ctx.stroke();
      ctx.fillStyle = '#5f7038';
      ctx.fillRect(px - 2, GROUND + 7, 4, 5);
    }
  }
}

/** The Pinewood gate: two pine posts and a banner. Its screen x comes from the distance left. */
export function drawGate(ctx, state) {
  const gateWorldX = ESCAPE_METERS / METERS_PER_PIXEL;
  const x = gateWorldX - state.scrollX + TURKEY.anchorX;
  if (x < -220 || x > FIELD.width + 60) return;
  ctx.save();
  ctx.translate(x, GROUND);
  for (const side of [-86, 86]) {
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(side - 9, -196, 18, 196);
    ctx.fillStyle = '#33502e';
    ctx.beginPath();
    ctx.moveTo(side - 30, -178);
    ctx.lineTo(side + 30, -178);
    ctx.lineTo(side, -238);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#7a4a26';
  ctx.fillRect(-104, -196, 208, 34);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(-104, -196, 208, 4);
  ctx.fillRect(-104, -166, 208, 4);
  ctx.fillStyle = '#fff6e8';
  ctx.font = '700 21px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ PINEWOOD ★', 0, -180);
  ctx.restore();
}
