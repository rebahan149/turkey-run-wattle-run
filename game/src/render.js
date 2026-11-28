// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 field is
// scaled to fit the window and centred. This file owns the obstacles' looks, the particles and
// floaters, the HUD and the four screens (title, paused, escaped, caught); the countryside is
// scenery.js and the two characters are characters.js.
import { ESCAPE_METERS, FIELD, FONT, LIVES, PALETTE, TURKEY } from './config.js';
import { OB_CORN, OB_FENCE, OB_GOLDEN, OB_HAY, OB_KNIFE, OB_MUD, OB_OVEN } from './world.js';
import { drawBackground, drawGate, drawGround } from './scenery.js';
import { drawCorn, drawFarmer, drawKnife, drawTurkey } from './characters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ESCAPED = 'escaped';
export const SCREEN_CAUGHT = 'caught';

const GROUND = FIELD.groundY;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

/** A cast-iron oven squatting on the track, fire lit inside, smoke curling from its pipe. */
function drawOven(ctx, ob, time) {
  ctx.save();
  ctx.translate(ob.x, ob.y);
  // Legs and body.
  ctx.fillStyle = '#211d24';
  ctx.fillRect(8, ob.h - 10, 12, 10);
  ctx.fillRect(ob.w - 20, ob.h - 10, 12, 10);
  const body = ctx.createLinearGradient(0, 0, 0, ob.h);
  body.addColorStop(0, '#453e4d');
  body.addColorStop(0.5, '#322c38');
  body.addColorStop(1, '#241f29');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(0, 14, ob.w, ob.h - 24, 10);
  ctx.fill();
  ctx.strokeStyle = '#17131b';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Stovepipe with drifting smoke.
  ctx.fillStyle = '#2b2531';
  ctx.fillRect(ob.w - 30, -12, 13, 28);
  ctx.fillRect(ob.w - 34, -16, 21, 6);
  ctx.fillStyle = 'rgba(230, 225, 220, 0.4)';
  for (let puff = 0; puff < 3; puff += 1) {
    const rise = ((time * 26 + puff * 22 + ob.x) % 66);
    ctx.beginPath();
    ctx.ellipse(ob.w - 24 + Math.sin(time * 2 + puff * 2) * 4 - rise * 0.2, -22 - rise, 6 + rise * 0.22, 5 + rise * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The fire door: an arch of flame behind black bars, flickering.
  const flicker = 0.82 + Math.sin(time * 13 + ob.x) * 0.18;
  const fire = ctx.createRadialGradient(ob.w / 2, ob.h - 34, 4, ob.w / 2, ob.h - 34, 34);
  fire.addColorStop(0, `rgba(255, 214, 90, ${flicker})`);
  fire.addColorStop(0.55, `rgba(255, 120, 40, ${flicker * 0.9})`);
  fire.addColorStop(1, 'rgba(160, 40, 10, 0.9)');
  ctx.fillStyle = fire;
  ctx.beginPath();
  ctx.roundRect(22, ob.h - 66, ob.w - 44, 44, 8);
  ctx.fill();
  ctx.strokeStyle = '#100d12';
  ctx.lineWidth = 4;
  for (let bar = 0; bar < 3; bar += 1) {
    ctx.beginPath();
    ctx.moveTo(34 + bar * 18, ob.h - 64);
    ctx.lineTo(34 + bar * 18, ob.h - 24);
    ctx.stroke();
  }
  ctx.strokeStyle = '#17131b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(22, ob.h - 66, ob.w - 44, 44, 8);
  ctx.stroke();
  // Door handle, hinges, rivets, and a warning plate.
  ctx.fillStyle = '#c9ced6';
  ctx.fillRect(30, ob.h - 20, ob.w - 60, 5);
  ctx.fillStyle = '#0f0c11';
  for (const [rx, ry] of [[8, 22], [ob.w - 8, 22], [8, ob.h - 32], [ob.w - 8, ob.h - 32]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffb347';
  ctx.font = '900 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', ob.w / 2, 34);
  ctx.restore();
}

/** A split-rail fence section with a hand-painted sign. */
function drawFence(ctx, ob) {
  ctx.save();
  ctx.translate(ob.x, ob.y);
  ctx.fillStyle = '#8a5a2b';
  for (const px of [4, ob.w / 2 - 5, ob.w - 14]) {
    ctx.fillRect(px, 0, 10, ob.h);
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px + 5, -8);
    ctx.lineTo(px + 10, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#9c6b30';
  ctx.fillRect(0, 14, ob.w, 11);
  ctx.fillRect(0, 44, ob.w, 11);
  ctx.strokeStyle = 'rgba(70, 44, 16, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(2, 19);
  ctx.lineTo(ob.w - 4, 17);
  ctx.moveTo(3, 50);
  ctx.lineTo(ob.w - 3, 52);
  ctx.stroke();
  ctx.fillStyle = '#e8dcc4';
  ctx.beginPath();
  ctx.roundRect(ob.w / 2 - 27, 22, 54, 22, 3);
  ctx.fill();
  ctx.fillStyle = '#a03d2d';
  ctx.font = '900 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TURKEY XING', ob.w / 2, 37);
  ctx.restore();
}

/** A round hay bale, ringed and tufted. */
function drawHay(ctx, ob) {
  ctx.save();
  ctx.translate(ob.x, ob.y);
  const cx = ob.w / 2;
  const cy = ob.h / 2;
  const r = ob.h / 2;
  const bale = ctx.createRadialGradient(cx - 8, cy - 10, 6, cx, cy, r + 6);
  bale.addColorStop(0, '#f2cd6b');
  bale.addColorStop(1, '#cf9a35');
  ctx.fillStyle = bale;
  ctx.beginPath();
  ctx.ellipse(cx, cy, ob.w / 2, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(146, 100, 20, 0.65)';
  ctx.lineWidth = 2.4;
  for (const ring of [0.32, 0.58, 0.84]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, (ob.w / 2) * ring, r * ring, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e8bd54';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const sx = 8 + ((i * 37) % (ob.w - 16));
    ctx.beginPath();
    ctx.moveTo(sx, ob.h - 4);
    ctx.lineTo(sx + 4, ob.h + 5);
    ctx.stroke();
  }
  ctx.restore();
}

/** A glossy mud puddle. */
function drawMud(ctx, ob) {
  ctx.save();
  ctx.translate(ob.x, ob.y);
  ctx.fillStyle = 'rgba(84, 54, 20, 0.9)';
  ctx.beginPath();
  ctx.ellipse(ob.w / 2, 6, ob.w / 2, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(140, 100, 50, 0.8)';
  ctx.beginPath();
  ctx.ellipse(ob.w / 2 - 8, 5, ob.w / 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ob.w / 3, 4, 16, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    if (!p.active) continue;
    const t = p.life / p.maxLife;
    ctx.globalAlpha = Math.min(1, t * 1.6);
    ctx.fillStyle = p.color;
    if (p.shape === 1) {
      // A little feather: an ellipse with a shaft, tumbling as it falls.
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.x * 0.05 + state.time * 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * t + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of state.floaters) {
    if (!f.active) continue;
    ctx.globalAlpha = Math.min(1, f.life * 2.2);
    ctx.font = `900 ${f.size}px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(46, 24, 8, 0.8)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-13, -3, -7, -13, 0, -6);
  ctx.bezierCurveTo(7, -13, 13, -3, 0, 8);
  ctx.fill();
  if (filled) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(-4.5, -5.5, 2.6, 1.8, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const bestLabel = cachedLabel('BEST ');
  const finalScoreLabel = cachedLabel('Final score: ');
  const distLabel = cachedLabel('');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight = 700) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }

  function drawHud(state, best) {
    // A soft top shade so the HUD reads against any sky.
    const shade = ctx.createLinearGradient(0, 0, 0, 92);
    shade.addColorStop(0, 'rgba(30, 16, 4, 0.5)');
    shade.addColorStop(1, 'rgba(30, 16, 4, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, FIELD.width, 92);
    ctx.textBaseline = 'top';

    for (let life = 0; life < LIVES; life += 1) drawHeart(ctx, 40 + life * 34, 34, 25, life < state.lives);
    text(bestLabel(Math.max(best, Math.floor(state.score))), FIELD.width - 24, 16, 17, PALETTE.textDim, 'right');
    text(scoreLabel(Math.floor(state.score)), FIELD.width - 24, 36, 27, PALETTE.text, 'right', 900);

    // The road to freedom: a progress track with the turkey's place and the gate at the end.
    const trackX = 400;
    const trackW = 480;
    const progress = Math.min(1, state.distance / ESCAPE_METERS);
    ctx.fillStyle = 'rgba(30, 16, 4, 0.55)';
    ctx.beginPath();
    ctx.roundRect(trackX - 10, 14, trackW + 20, 40, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 246, 232, 0.28)';
    ctx.beginPath();
    ctx.roundRect(trackX, 30, trackW, 9, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.roundRect(trackX, 30, trackW * progress, 9, 4);
    ctx.fill();
    // Gate flag at the end, turkey dot at the bird's place.
    ctx.fillStyle = PALETTE.text;
    ctx.fillRect(trackX + trackW - 2, 16, 3, 18);
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath();
    ctx.moveTo(trackX + trackW + 1, 16);
    ctx.lineTo(trackX + trackW + 15, 20);
    ctx.lineTo(trackX + trackW + 1, 25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath();
    ctx.arc(trackX + trackW * progress, 34.5, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b5773a';
    ctx.beginPath();
    ctx.arc(trackX + trackW * progress, 34.5, 4, 0, Math.PI * 2);
    ctx.fill();
    text(distLabel(Math.floor(state.distance) + ' m of ' + ESCAPE_METERS + ' m'), FIELD.width / 2, 58, 16, PALETTE.textDim, 'center');

    // Dash meter, bottom left: full and green means a dash is ready.
    const dashReady = state.turkey.dashCooldown <= 0;
    const dashFill = dashReady ? 1 : 1 - state.turkey.dashCooldown / 1.15;
    ctx.fillStyle = 'rgba(30, 16, 4, 0.55)';
    ctx.beginPath();
    ctx.roundRect(14, FIELD.height - 44, 196, 32, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 246, 232, 0.25)';
    ctx.beginPath();
    ctx.roundRect(74, FIELD.height - 32, 124, 9, 4);
    ctx.fill();
    ctx.fillStyle = dashReady ? PALETTE.dash : 'rgba(123, 216, 143, 0.45)';
    ctx.beginPath();
    ctx.roundRect(74, FIELD.height - 32, 124 * dashFill, 9, 4);
    ctx.fill();
    text('DASH', 24, FIELD.height - 36, 15, dashReady ? PALETTE.dash : PALETTE.textDim, 'left', 900);

    // When Bram is on the bird's tail, the left edge throbs red.
    if (state.farmer.gap < 205 && state.farmer.gap > 0) {
      const pulse = 0.25 + Math.sin(state.time * 10) * 0.13;
      const edge = ctx.createLinearGradient(0, 0, 130, 0);
      edge.addColorStop(0, `rgba(229, 72, 77, ${pulse + 0.2})`);
      edge.addColorStop(1, 'rgba(229, 72, 77, 0)');
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, 130, FIELD.height);
      text("HE'S CLOSE!", 20, 96, 19, '#ffb3ab', 'left', 900);
    }
  }

  function drawSpeedLines(state) {
    if (state.turkey.dashTime <= 0) return;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i += 1) {
      const seedLine = Math.floor(state.time * 24) * 7 + i * 131;
      const y = 120 + ((seedLine * 37) % 420);
      const x = TURKEY.anchorX - 40 - ((seedLine * 53) % 190);
      const len = 42 + ((seedLine * 29) % 60);
      ctx.beginPath();
      ctx.moveTo(x - len, y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  function panel(width, height) {
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    return { x, y };
  }

  function keyCap(label, x, y) {
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath();
    ctx.roundRect(x - 26, y - 15, 52, 30, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `900 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
  }

  function drawTitle(state, best) {
    const shade = ctx.createLinearGradient(0, 0, 0, 330);
    shade.addColorStop(0, 'rgba(30, 14, 2, 0.55)');
    shade.addColorStop(1, 'rgba(30, 14, 2, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, FIELD.width, 330);
    ctx.textBaseline = 'alphabetic';
    // The title, cream on a fat chestnut shadow, slightly arched by two lines.
    ctx.textAlign = 'center';
    ctx.font = `900 104px ${FONT}`;
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#7a3410';
    ctx.strokeText('WATTLE RUN', FIELD.width / 2, 148);
    ctx.fillStyle = '#fff3d6';
    ctx.fillText('WATTLE RUN', FIELD.width / 2, 148);
    ctx.font = `900 30px ${FONT}`;
    ctx.fillStyle = '#ffb347';
    ctx.strokeStyle = 'rgba(58, 33, 16, 0.85)';
    ctx.lineWidth = 6;
    ctx.strokeText('— THE GREAT THANKSGIVING ESCAPE —', FIELD.width / 2, 196);
    ctx.fillText('— THE GREAT THANKSGIVING ESCAPE —', FIELD.width / 2, 196);

    const { y } = panel(660, 218);
    ctx.textAlign = 'center';
    text('Dinner is at six. You are the dinner.', FIELD.width / 2, y + 44, 24, PALETTE.text, 'center', 900);
    text('Outrun Farmer Bram to the Pinewood gate, 1,200 m away.', FIELD.width / 2, y + 76, 19, PALETTE.textDim, 'center', 400);
    text('Jump the ovens, duck his carving knives, grab corn to dash again.', FIELD.width / 2, y + 104, 19, PALETTE.textDim, 'center', 400);
    const capY = y + 148;
    keyCap('SPACE', FIELD.width / 2 - 218, capY);
    keyCap('↓', FIELD.width / 2 - 74, capY);
    keyCap('SHIFT', FIELD.width / 2 + 74, capY);
    ctx.font = `700 16px ${FONT}`;
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText('jump ×2', FIELD.width / 2 - 218, capY + 32);
    ctx.fillText('duck', FIELD.width / 2 - 74, capY + 32);
    ctx.fillText('dash', FIELD.width / 2 + 74, capY + 32);
    ctx.fillText('pause: P · sound: M', FIELD.width / 2 + 196, capY + 4);
    const pulse = 0.72 + Math.sin(state.time * 4.4) * 0.28;
    ctx.globalAlpha = pulse;
    text('PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, y + 200, 23, '#ffd94d', 'center', 900);
    ctx.globalAlpha = 1;
    if (best > 0) text(bestLabel(best), FIELD.width / 2, FIELD.height - 22, 17, PALETTE.textDim, 'center');
  }

  function drawOver(state, best, escaped) {
    ctx.fillStyle = escaped ? 'rgba(20, 40, 16, 0.35)' : 'rgba(46, 10, 4, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const { y } = panel(620, 300);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    if (escaped) {
      text('ESCAPED!', FIELD.width / 2, y + 78, 58, '#a7e8a0', 'center', 900);
      text('Through the Pinewood gate and gone —', FIELD.width / 2, y + 116, 21, PALETTE.text, 'center', 400);
      text('a free bird, with all his feathers.', FIELD.width / 2, y + 142, 21, PALETTE.text, 'center', 400);
    } else {
      text('CAUGHT!', FIELD.width / 2, y + 78, 58, '#ff9d8a', 'center', 900);
      text(state.caughtByFarmer ? 'Bram finally got his hands on dinner.' : 'The kitchen wins this year.', FIELD.width / 2, y + 116, 21, PALETTE.text, 'center', 400);
      text('He ran ' + Math.floor(state.distance) + ' of ' + ESCAPE_METERS + ' metres to freedom.', FIELD.width / 2, y + 142, 21, PALETTE.text, 'center', 400);
    }
    text(finalScoreLabel(Math.floor(state.score)), FIELD.width / 2, y + 188, 27, PALETTE.text, 'center', 900);
    text(bestLabel(Math.max(best, Math.floor(state.score))), FIELD.width / 2, y + 220, 19, PALETTE.textDim, 'center');
    const pulse = 0.72 + Math.sin(state.time * 4.4) * 0.28;
    ctx.globalAlpha = pulse;
    text('PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, y + 264, 21, '#ffd94d', 'center', 900);
    ctx.globalAlpha = 1;
    if (escaped) {
      // Leaf confetti over the gate, falling forever on this screen.
      for (let i = 0; i < 26; i += 1) {
        const seedLeaf = i * 97;
        const lx = (seedLeaf * 41) % FIELD.width;
        const ly = ((state.time * (26 + (seedLeaf % 5) * 9) + seedLeaf * 13) % (FIELD.height + 40)) - 20;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(state.time * 2 + seedLeaf);
        ctx.fillStyle = ['#e2703a', '#f7b731', '#7fae4c', '#d2691e'][i % 4];
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  /** Paint one frame: countryside, track, cast and hazards, then HUD or the screen's panel. */
  function draw(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2a1608';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.save();
    if (state.shake > 0.2) {
      const s = state.shake;
      ctx.translate(Math.sin(state.time * 91) * s * 0.6, Math.cos(state.time * 113) * s * 0.45);
    }
    drawBackground(ctx, state);
    drawGround(ctx, state);
    drawGate(ctx, state);

    // Mud first (it lies on the track), then the solid hazards, corn and knives.
    for (const pass of [OB_MUD, OB_OVEN, OB_CORN]) {
      for (const ob of state.obstacles) {
        if (!ob.active || ob.kind !== pass) continue;
        if (ob.kind === OB_MUD) drawMud(ctx, ob);
        else if (ob.kind === OB_OVEN) drawOven(ctx, ob, state.time);
        else drawCorn(ctx, ob, state.time, false);
      }
    }
    for (const ob of state.obstacles) {
      if (!ob.active) continue;
      if (ob.kind === OB_FENCE) drawFence(ctx, ob);
      else if (ob.kind === OB_HAY) drawHay(ctx, ob);
      else if (ob.kind === OB_GOLDEN) drawCorn(ctx, ob, state.time, true);
      else if (ob.kind === OB_KNIFE) drawKnife(ctx, ob);
    }

    drawFarmer(ctx, state);
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    const turkey = state.turkey;
    if (!(turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 11) % 2 === 0)) drawTurkey(ctx, state);
    drawSpeedLines(state);
    drawParticles(ctx, state);
    drawFloaters(ctx, state);
    ctx.restore();

    if (state.flash > 0) {
      ctx.fillStyle = `rgba(229, 72, 77, ${state.flash * 0.55})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      const { y } = panel(430, 170);
      text('PAUSED', FIELD.width / 2, y + 74, 40, PALETTE.text, 'center', 900);
      text('The farmer waits. He is good at waiting.', FIELD.width / 2, y + 112, 18, PALETTE.textDim, 'center', 400);
      text('Press P to run on', FIELD.width / 2, y + 146, 19, '#ffd94d', 'center', 900);
    } else if (screen === SCREEN_ESCAPED) drawOver(state, best, true);
    else if (screen === SCREEN_CAUGHT) drawOver(state, best, false);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
