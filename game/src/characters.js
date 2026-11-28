// The two characters, drawn fresh each frame from the state: a plump, characterful turkey with
// a fanned tail, scalloped plumage, a blue head, a red wattle and a proper running gait — and
// Farmer Bram, all plaid, overalls and straw hat, whose arms and face change with what he is
// doing (chasing, winding up, lunging for the grab, or bent over catching his breath).
import { FIELD, TURKEY } from './config.js';

const GROUND = FIELD.groundY;

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** One tail feather: a long teardrop with a darker shaft and a pale eye near the tip. */
function tailFeather(ctx, length, width, base, tip) {
  const gradient = ctx.createLinearGradient(0, 0, 0, -length);
  gradient.addColorStop(0, base);
  gradient.addColorStop(1, tip);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-width, -length * 0.55, 0, -length);
  ctx.quadraticCurveTo(width, -length * 0.55, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58, 33, 16, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -length + 8);
  ctx.stroke();
  ellipse(ctx, 0, -length + 16, width * 0.42, 8, 'rgba(255, 230, 170, 0.55)');
}

/**
 * The turkey. Its box in the world is TURKEY.width x TURKEY.height with its top at turkey.y;
 * ducking squashes the whole bird toward the ground, airtime tucks the legs and works the wing.
 */
export function drawTurkey(ctx, state) {
  const turkey = state.turkey;
  const feetY = turkey.y + TURKEY.height;
  const ducking = turkey.ducking && turkey.grounded;
  const squash = ducking ? 0.62 : 1;
  const bob = turkey.grounded && !ducking ? Math.sin(turkey.runPhase * 2) * 2.2 : 0;
  const cx = turkey.x + 50;
  const cy = feetY - 34 * squash + bob;

  ctx.save();
  ctx.translate(cx, feetY);
  ctx.scale(1, squash);
  ctx.translate(-cx, -feetY);

  // Tail fan: seven feathers fanned behind the body, swaying with the run.
  const fanX = turkey.x + 16;
  const fanY = cy + 8;
  const sway = Math.sin(turkey.runPhase) * 0.05;
  const featherColors = [
    ['#6d4520', '#a0522d'], ['#7a4a26', '#c97b2f'], ['#8a5a2b', '#e8a33c'],
    ['#7a4a26', '#d2691e'], ['#8a5a2b', '#e8a33c'], ['#7a4a26', '#c97b2f'], ['#6d4520', '#a0522d'],
  ];
  for (let i = 0; i < 7; i += 1) {
    ctx.save();
    ctx.translate(fanX, fanY);
    ctx.rotate(-1.15 + i * 0.21 + sway);
    tailFeather(ctx, 62 - Math.abs(i - 3) * 4, 11, featherColors[i][0], featherColors[i][1]);
    ctx.restore();
  }

  // Legs: a two-beat run cycle on the ground, trailing in the air, folded away when ducking.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  if (!ducking) {
    for (let leg = 0; leg < 2; leg += 1) {
      const phase = turkey.runPhase + leg * Math.PI;
      const hipX = cx + (leg === 0 ? -6 : 8);
      const hipY = cy + 22;
      let footX;
      let footY;
      if (turkey.grounded) {
        footX = hipX + Math.sin(phase) * 20;
        footY = feetY - Math.max(0, Math.cos(phase)) * 13;
      } else {
        footX = hipX - 12 - leg * 7;
        footY = feetY - 7 + Math.sin(state.time * 9 + leg) * 2;
      }
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo((hipX + footX) / 2 + 5, (hipY + footY) / 2);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      // Three little toes.
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(footX, footY);
      ctx.lineTo(footX + 8, footY);
      ctx.moveTo(footX, footY);
      ctx.lineTo(footX + 6, footY - 3.5);
      ctx.moveTo(footX, footY);
      ctx.lineTo(footX + 5, footY + 2.5);
      ctx.stroke();
      ctx.lineWidth = 5;
    }
  }

  // Body: a plump ellipse under rows of scalloped feathers.
  const bodyGradient = ctx.createRadialGradient(cx - 8, cy - 12, 8, cx, cy, 52);
  bodyGradient.addColorStop(0, '#a06a33');
  bodyGradient.addColorStop(1, '#7a4a20');
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 37, 29, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 42, 16, 0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row += 1) {
    const ry = cy - 12 + row * 12;
    for (let col = 0; col < 5; col += 1) {
      const rx = cx - 26 + col * 13 + (row % 2) * 6;
      ctx.beginPath();
      ctx.arc(rx, ry, 8, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
  }
  ellipse(ctx, cx + 12, cy + 14, 20, 11, 'rgba(240, 205, 150, 0.5)');

  // Wing: tucked and bobbing at a run, beating hard in the air, spread wide on a dash.
  const flap = !turkey.grounded ? Math.sin(state.time * 34) * 0.75 : Math.sin(turkey.runPhase * 2) * 0.08;
  const dashing = turkey.dashTime > 0;
  ctx.save();
  ctx.translate(cx - 2, cy - 6);
  ctx.rotate(dashing ? -0.5 : flap - 0.15);
  const wingGradient = ctx.createLinearGradient(0, 0, -20, 30);
  wingGradient.addColorStop(0, '#8a5a2b');
  wingGradient.addColorStop(1, '#5d3c17');
  ctx.fillStyle = wingGradient;
  ctx.beginPath();
  ctx.moveTo(10, -8);
  ctx.quadraticCurveTo(-26, -12, -30, 8);
  ctx.quadraticCurveTo(-14, 24, 8, 18);
  ctx.quadraticCurveTo(16, 4, 10, -8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(46, 27, 8, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(4 - i * 3, -2 + i * 6);
    ctx.quadraticCurveTo(-12, 0 + i * 6, -22 + i * 2, 8 + i * 4);
    ctx.stroke();
  }
  ctx.restore();

  // Neck and head: bare blue skin, a proud crest, the red snood over an orange beak, and the
  // wattle swinging under it. The head bobs forward with each stride.
  const headBob = turkey.grounded ? Math.sin(turkey.runPhase * 2) * 3 : 0;
  const headX = cx + 38 + headBob;
  const headY = cy - 34 + (ducking ? 8 : 0);
  ctx.strokeStyle = '#7fa3c4';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(cx + 22, cy - 12);
  ctx.quadraticCurveTo(cx + 34, cy - 24, headX - 4, headY + 6);
  ctx.stroke();
  ellipse(ctx, headX, headY, 13.5, 12, '#8fb4d6');
  ellipse(ctx, headX - 2, headY - 9, 6, 5, '#a8c8e4');
  // Beak.
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(headX + 9, headY - 3);
  ctx.lineTo(headX + 27, headY + 1);
  ctx.lineTo(headX + 9, headY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(146, 64, 14, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(headX + 11, headY + 1);
  ctx.lineTo(headX + 24, headY + 1);
  ctx.stroke();
  // Snood: the red finger of skin draped over the beak, swinging as he runs.
  const snoodSwing = Math.sin(turkey.runPhase * 2 + 1) * 2;
  ctx.strokeStyle = '#d63a2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(headX + 8, headY - 6);
  ctx.quadraticCurveTo(headX + 14 + snoodSwing, headY + 2, headX + 12 + snoodSwing, headY + 9);
  ctx.stroke();
  // Wattle under the beak.
  ctx.fillStyle = '#e5484d';
  ctx.beginPath();
  ctx.ellipse(headX + 3, headY + 12 + Math.sin(turkey.runPhase * 2) * 1.5, 6, 9, 0.15, 0, Math.PI * 2);
  ctx.fill();
  // Eye: bright, determined, with a worried brow when the farmer is close.
  ellipse(ctx, headX + 3, headY - 2, 3.4, 3.8, '#1d130a');
  ellipse(ctx, headX + 4.2, headY - 3.4, 1.3, 1.3, '#ffffff');
  const danger = state.farmer.gap < 190;
  ctx.strokeStyle = '#5d7d9c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  if (danger) {
    ctx.moveTo(headX - 3, headY - 10);
    ctx.lineTo(headX + 9, headY - 7);
  } else {
    ctx.moveTo(headX - 3, headY - 8);
    ctx.lineTo(headX + 9, headY - 9);
  }
  ctx.stroke();

  ctx.restore();
}

/** A carving knife, drawn pointing right with its spin, blade glinting. */
export function drawKnife(ctx, ob) {
  ctx.save();
  ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2);
  ctx.rotate(ob.spin);
  // Handle.
  ctx.fillStyle = '#5d3c17';
  ctx.beginPath();
  ctx.roundRect(-32, -5, 22, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#c9ced6';
  ctx.beginPath();
  ctx.moveTo(-10, -7);
  ctx.lineTo(22, -7);
  ctx.quadraticCurveTo(34, 0, 22, 6);
  ctx.lineTo(-10, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(18, -4);
  ctx.lineTo(10, 0);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A corn cob, kernels in rows; golden cobs glow and wear a little crown of husk. */
export function drawCorn(ctx, ob, time, golden) {
  const cx = ob.x + ob.w / 2;
  const cy = ob.y + ob.h / 2 + Math.sin(time * 3 + ob.x * 0.05) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.5);
  if (golden) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    glow.addColorStop(0, 'rgba(255, 233, 122, 0.55)');
    glow.addColorStop(1, 'rgba(255, 233, 122, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-34, -34, 68, 68);
  }
  ctx.fillStyle = golden ? '#ffd94d' : '#f7b731';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = golden ? '#d98e04' : '#d98e04';
  ctx.lineWidth = 1.4;
  for (let row = -2; row <= 2; row += 1) {
    ctx.beginPath();
    ctx.moveTo(-8, row * 6);
    ctx.lineTo(8, row * 6);
    ctx.stroke();
  }
  for (let col = -1; col <= 1; col += 1) {
    ctx.beginPath();
    ctx.moveTo(col * 5, -14);
    ctx.lineTo(col * 5, 14);
    ctx.stroke();
  }
  // Husk leaves at the base.
  ctx.fillStyle = '#7fae4c';
  ctx.beginPath();
  ctx.moveTo(-4, 12);
  ctx.quadraticCurveTo(-14, 20, -16, 26);
  ctx.quadraticCurveTo(-6, 24, -1, 15);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, 12);
  ctx.quadraticCurveTo(14, 20, 16, 26);
  ctx.quadraticCurveTo(6, 24, 1, 15);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Farmer Bram. His screen x comes from the chase gap; his pose follows farmer.mode. */
export function drawFarmer(ctx, state) {
  const farmer = state.farmer;
  const fx = TURKEY.anchorX - farmer.gap;
  if (fx < -190 || fx > FIELD.width + 60) return;
  const phase = farmer.animPhase;
  const mode = farmer.mode;
  const lean = mode === 'lunge' ? 0.24 : mode === 'windup' ? -0.1 : mode === 'recover' ? 0.16 : 0.07;
  const baseY = GROUND + 2;

  ctx.save();
  ctx.translate(fx, baseY);
  ctx.rotate(lean * 0.4);
  ctx.translate(0, mode === 'recover' ? 7 : 0);

  const legSwing = mode === 'recover' ? Math.sin(phase * 0.5) * 8 : Math.sin(phase) * 17;
  // Legs in overalls, boots below.
  ctx.lineCap = 'round';
  for (const leg of [0, 1]) {
    const swing = leg === 0 ? legSwing : -legSwing;
    const hipX = leg === 0 ? -8 : 9;
    const footX = hipX + swing;
    const footY = -2 - Math.max(0, Math.cos(phase + leg * Math.PI)) * (mode === 'recover' ? 2 : 8);
    ctx.strokeStyle = '#33549e';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(hipX, -64);
    ctx.lineTo((hipX + footX) / 2 + 3, -32);
    ctx.lineTo(footX, footY - 6);
    ctx.stroke();
    ctx.fillStyle = '#4a2f18';
    ctx.beginPath();
    ctx.ellipse(footX + 4, footY - 3, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Torso: overalls over a red plaid shirt.
  ctx.fillStyle = '#33549e';
  ctx.beginPath();
  ctx.roundRect(-21, -118, 44, 58, 7);
  ctx.fill();
  ctx.fillStyle = '#b3402e';
  ctx.beginPath();
  ctx.roundRect(-24, -128, 50, 26, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 190, 0.5)';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-24 + i * 14, -128);
    ctx.lineTo(-24 + i * 14, -102);
    ctx.stroke();
  }
  ctx.fillStyle = '#f7b731';
  ctx.fillRect(-16, -118, 5, 12);
  ctx.fillRect(13, -118, 5, 12);
  ellipse(ctx, -13, -104, 2.6, 2.6, '#ffe97a');
  ellipse(ctx, 16, -104, 2.6, 2.6, '#ffe97a');

  // Arms: pumping at a run; the right one cocks back with a knife on the windup and both
  // reach out, fingers spread, on the lunge.
  ctx.strokeStyle = '#b3402e';
  ctx.lineWidth = 11;
  const armSwing = Math.sin(phase) * 14;
  const backHandX = -20 + (mode === 'lunge' ? 26 : -armSwing * 0.5);
  ctx.beginPath(); // back arm, sleeve then forearm
  ctx.moveTo(-16, -120);
  ctx.lineTo(-24, -92);
  ctx.lineTo(backHandX, -70);
  ctx.stroke();
  ctx.strokeStyle = '#e8a87c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-24, -92);
  ctx.lineTo(backHandX, -70);
  ctx.stroke();
  ctx.strokeStyle = '#b3402e';
  ctx.lineWidth = 11;
  ctx.beginPath(); // front arm
  ctx.moveTo(18, -120);
  if (mode === 'windup') {
    ctx.lineTo(34, -104);
    ctx.lineTo(46, -128);
  } else if (mode === 'lunge') {
    ctx.lineTo(38, -112);
    ctx.lineTo(58, -104);
  } else {
    ctx.lineTo(28, -94);
    ctx.lineTo(24 + armSwing * 0.6, -72);
  }
  ctx.stroke();
  // The knife in his hand while he winds up.
  if (mode === 'windup') {
    ctx.save();
    ctx.translate(48, -130);
    ctx.rotate(-0.7 + Math.sin(state.time * 26) * 0.12);
    ctx.fillStyle = '#5d3c17';
    ctx.fillRect(-4, -4, 16, 8);
    ctx.fillStyle = '#dfe5ec';
    ctx.beginPath();
    ctx.moveTo(12, -6);
    ctx.lineTo(38, -3);
    ctx.quadraticCurveTo(44, 0, 38, 3);
    ctx.lineTo(12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Head: sunburnt, straw-hatted, and furious about his dinner escaping.
  const headY = -146;
  ellipse(ctx, 2, headY, 16, 17, '#e8a87c');
  ellipse(ctx, 17, headY + 3, 4.5, 3.5, '#e8a87c'); // nose
  ctx.fillStyle = '#c9853f'; // straw hat
  ctx.beginPath();
  ctx.ellipse(0, headY - 12, 27, 6.5, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, headY - 17, 14, 9, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-14, headY - 13, 28, 4);
  // Angry eyes under a heavy brow, and a shouting mouth.
  ctx.strokeStyle = '#4a2f18';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, headY - 6);
  ctx.lineTo(2, headY - 3);
  ctx.moveTo(14, headY - 4);
  ctx.lineTo(6, headY - 2);
  ctx.stroke();
  ellipse(ctx, 0, headY - 1, 2.2, 2.6, '#1d130a');
  ellipse(ctx, 10, headY - 1, 2.2, 2.6, '#1d130a');
  ctx.fillStyle = '#7a2d20';
  ctx.beginPath();
  if (mode === 'recover') ctx.ellipse(6, headY + 10, 5, 3, 0, 0, Math.PI * 2);
  else ctx.ellipse(6, headY + 10, 7, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, headY + 6.4, 12, 3);
  // Sweat drops when he is working hard.
  if (mode === 'lunge' || mode === 'recover') {
    ctx.fillStyle = 'rgba(160, 210, 245, 0.9)';
    const drop = (state.time * 40) % 14;
    ctx.beginPath();
    ctx.ellipse(-16, headY - 4 + drop, 2.4, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // The windup gets a warning mark any player can read at a glance.
  if (mode === 'windup') {
    ctx.save();
    ctx.translate(fx + 8, GROUND - 196 + Math.sin(state.time * 18) * 3);
    ctx.fillStyle = '#ff5d47';
    ctx.font = '900 44px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}
