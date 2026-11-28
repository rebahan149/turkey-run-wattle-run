// The rules of Wattle Run, with no drawing and no browser in it: a turkey that auto-runs to the
// right while the world scrolls past, a farmer whose chase gap breathes with how well the run
// is going, ovens / fences / hay bales to jump, carving knives thrown from behind to duck,
// corn to grab, mud that slows the bird, and the Pinewood gate 1200 metres away. step() advances
// one fixed step and returns what happened as bit flags, so the caller can react (sound, screens)
// without the world knowing about either. Pools are allocated once; step() allocates nothing.
import { ESCAPE_METERS, FARMER, FIELD, HAZARD, LIVES, METERS_PER_PIXEL, POOL, SCORE, STAGES, TURKEY } from './config.js';

export const OB_OVEN = 0;
export const OB_FENCE = 1;
export const OB_HAY = 2;
export const OB_KNIFE = 3;
export const OB_CORN = 4;
export const OB_GOLDEN = 5;
export const OB_MUD = 6;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_GOLDEN = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_KNIFE = 32;
export const EVENT_NEAR_MISS = 64;
export const EVENT_LUNGE = 128;
export const EVENT_STAGE = 256;
export const EVENT_GRABBED = 512;
export const EVENT_MUD = 1024;
export const EVENT_JUMP = 2048;
export const EVENT_FLAP = 4096;
export const EVENT_DASH = 8192;

const GROUND = FIELD.groundY;

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.anchorX, y: GROUND - TURKEY.height, w: TURKEY.width, h: TURKEY.height,
    vy: 0, grounded: true, jumpsUsed: 0, ducking: false,
    dashTime: 0, dashCooldown: 0, invulnerable: 0, mudTime: 0, runPhase: 0,
  };
  const farmer = { gap: FARMER.startGap, mode: 'chase', timer: 3.5, animPhase: 0 };
  const obstacles = [];
  for (let i = 0; i < POOL.obstacles; i += 1) {
    obstacles.push({ active: false, kind: OB_OVEN, x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, spin: 0, spinRate: 0, scored: false });
  }
  const particles = [];
  for (let i = 0; i < POOL.particles; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#ffffff', gravity: 0, shape: 0 });
  }
  const floaters = [];
  for (let i = 0; i < POOL.floaters; i += 1) {
    floaters.push({ active: false, x: 0, y: 0, life: 0, text: '', color: '#ffffff', size: 22 });
  }
  const state = {
    turkey, farmer, obstacles, particles, floaters,
    scrollX: 0, distance: 0, score: 0, lives: LIVES, time: 0,
    speed: 0, stageIndex: 0, over: false, escaped: false, caughtByFarmer: false,
    shake: 0, flash: 0, cornStreak: 0,
  };

  let spawnIn = 620;
  let knifeTimer = 3.2;
  let stageWas = 0;

  function freeObstacle() {
    for (const ob of obstacles) if (!ob.active) return ob;
    return null;
  }

  function burst(x, y, count, options) {
    let made = 0;
    for (const p of particles) {
      if (made >= count) break;
      if (p.active) continue;
      p.active = true;
      p.x = x + random.range(-8, 8);
      p.y = y + random.range(-8, 8);
      const angle = random.range(0, Math.PI * 2);
      const speed = random.range(options.speedMin, options.speedMax);
      p.vx = Math.cos(angle) * speed + (options.driftX || 0);
      p.vy = Math.sin(angle) * speed - (options.lift || 0);
      p.maxLife = random.range(options.lifeMin, options.lifeMax);
      p.life = p.maxLife;
      p.size = random.range(options.sizeMin, options.sizeMax);
      p.color = random.pick(options.colors);
      p.gravity = options.gravity;
      p.shape = options.shape;
      made += 1;
    }
  }

  function floater(x, y, text, color, size = 22) {
    for (const f of floaters) {
      if (f.active) continue;
      f.active = true;
      f.x = x; f.y = y; f.life = 0.9; f.text = text; f.color = color; f.size = size;
      return;
    }
  }

  function spawnObstacle(kind, x) {
    const ob = freeObstacle();
    if (ob === null) return null;
    ob.active = true;
    ob.kind = kind;
    ob.scored = false;
    ob.vx = 0; ob.vy = 0; ob.spin = 0;
    if (kind === OB_OVEN) { ob.w = 104; ob.h = 118; ob.y = GROUND - ob.h; }
    else if (kind === OB_FENCE) { ob.w = 118; ob.h = 76; ob.y = GROUND - ob.h; }
    else if (kind === OB_HAY) { ob.w = 88; ob.h = 66; ob.y = GROUND - ob.h; }
    else if (kind === OB_MUD) { ob.w = random.range(100, 170); ob.h = 14; ob.y = GROUND - 4; }
    else if (kind === OB_CORN) { ob.w = 34; ob.h = 34; ob.y = GROUND - 44; }
    else if (kind === OB_GOLDEN) { ob.w = 40; ob.h = 40; ob.y = GROUND - 168; }
    ob.x = x;
    return ob;
  }

  /** Deal the next stretch of track: a hazard, sometimes corn before or after it, sometimes mud. */
  function spawnStretch() {
    const x = FIELD.width + 80;
    const roll = random.next();
    const kind = roll < 0.36 ? OB_OVEN : roll < 0.68 ? OB_FENCE : OB_HAY;
    spawnObstacle(kind, x);
    if (random.chance(HAZARD.cornChance)) {
      // A little arc of three cobs, on the ground or up where a jump collects them.
      const airy = random.chance(0.5);
      for (let i = 0; i < 3; i += 1) {
        const cob = spawnObstacle(OB_CORN, x + 150 + i * 62);
        if (cob !== null) cob.y = airy ? GROUND - 150 - Math.sin((i / 2) * Math.PI) * 42 : GROUND - 44;
      }
    }
    if (random.chance(HAZARD.goldenCornChance)) spawnObstacle(OB_GOLDEN, x + random.range(240, 420));
    if (random.chance(HAZARD.mudChance)) spawnObstacle(OB_MUD, x + random.range(430, 640));
    const ramp = Math.min(1, state.distance / HAZARD.gapRampMeters);
    const gap = HAZARD.gapStart + (HAZARD.gapMin - HAZARD.gapStart) * ramp;
    spawnIn = gap + random.range(0, HAZARD.gapJitter) + 260;
  }

  function throwKnife() {
    // Only thrown when the farmer is far enough back that the bird gets a fair moment to duck.
    if (farmer.gap < 240) return false;
    // And only on a clear stretch: Bram waits rather than throw while a fence or an oven is
    // about to reach the bird — a knife that lands in the same breath as a forced jump is a
    // trap no player can answer, so the game does not deal one.
    const box = turkeyBox();
    for (const other of obstacles) {
      if (!other.active) continue;
      if (other.kind !== OB_OVEN && other.kind !== OB_FENCE && other.kind !== OB_HAY) continue;
      const ahead = other.x - (box.x + box.w);
      if (ahead > -40 && ahead < 460) return false;
    }
    const ob = freeObstacle();
    if (ob === null) return false;
    ob.active = true;
    ob.kind = OB_KNIFE;
    ob.scored = false;
    ob.w = 46; ob.h = 18;
    // From the farmer's hand, arcing forward (rightward on screen) faster than the run. Bram
    // aims at the bird's head: the arc is chosen so the knife arrives at y 540 at whatever
    // range he throws from — squarely in the standing bird's head zone, a clear hand's
    // breadth above a ducking one — and a knife that has dropped past head height on its
    // way to the dirt no longer counts (see the hit test).
    ob.x = TURKEY.anchorX - farmer.gap + 66;
    ob.y = GROUND - 148;
    ob.vx = random.range(330, 410);
    const flight = Math.max(0.3, (farmer.gap - 66) / ob.vx);
    ob.vy = (540 - ob.y - 0.5 * 560 * flight * flight) / flight;
    ob.spin = 0;
    ob.spinRate = random.range(9, 14) * (random.chance(0.5) ? 1 : -1);
    return true;
  }

  function turkeyBox() {
    const h = turkey.ducking && turkey.grounded ? TURKEY.duckHeight : TURKEY.height;
    return { x: turkey.x + 16, y: GROUND - h - (GROUND - (turkey.y + TURKEY.height)), w: TURKEY.width - 28, h };
  }

  function loseLife(events, byFarmer) {
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    state.shake = Math.max(state.shake, 11);
    state.flash = 0.28;
    burst(turkey.x + 48, turkey.y + 30, 16, {
      colors: ['#f3e2c7', '#d9b380', '#b5773a', '#ffffff'], speedMin: 60, speedMax: 260,
      lifeMin: 0.4, lifeMax: 0.9, sizeMin: 3, sizeMax: 7, gravity: 500, shape: 1, lift: 90,
    });
    if (state.lives <= 0) {
      state.over = true;
      state.escaped = false;
      state.caughtByFarmer = byFarmer;
      return events | EVENT_OVER;
    }
    return events;
  }

  function reset() {
    turkey.y = GROUND - TURKEY.height;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.jumpsUsed = 0;
    turkey.ducking = false;
    turkey.dashTime = 0;
    turkey.dashCooldown = 0;
    turkey.invulnerable = 0;
    turkey.mudTime = 0;
    farmer.gap = FARMER.startGap;
    farmer.mode = 'chase';
    farmer.timer = 3.5;
    for (const ob of obstacles) ob.active = false;
    for (const p of particles) p.active = false;
    for (const f of floaters) f.active = false;
    state.scrollX = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.time = 0;
    state.speed = 0;
    state.stageIndex = 0;
    state.over = false;
    state.escaped = false;
    state.caughtByFarmer = false;
    state.shake = 0;
    state.flash = 0;
    state.cornStreak = 0;
    spawnIn = 620;
    knifeTimer = 3.2;
    stageWas = 0;
  }

  /**
   * One fixed step. `moves` is the held-moves record from input.js. With `harmless` set (the
   * title screen's backdrop) the run scrolls gently with no hazards and nothing can be hit.
   */
  function step(dt, moves, harmless) {
    let events = 0;
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);

    // --- speed: ramps with distance, cut by mud, boosted by a dash ---
    const ramp = Math.min(1, state.distance / TURKEY.runSpeedRampMeters);
    let speed = harmless ? 205 : TURKEY.runSpeedStart + (TURKEY.runSpeedMax - TURKEY.runSpeedStart) * ramp;
    if (turkey.mudTime > 0) speed *= 0.55;
    if (turkey.dashTime > 0) speed += TURKEY.dashSpeed;
    state.speed = speed;
    const travel = speed * dt;
    state.scrollX += travel;
    if (!harmless) {
      state.distance = state.scrollX * METERS_PER_PIXEL;
      state.score += travel * METERS_PER_PIXEL * SCORE.perMeter;
    }
    turkey.runPhase += dt * (7 + speed / 55);

    // --- the stage the run has reached ---
    let stage = 0;
    while (stage < STAGES.length - 1 && state.distance >= STAGES[stage].until) stage += 1;
    state.stageIndex = stage;
    if (!harmless && stage !== stageWas) {
      stageWas = stage;
      floater(FIELD.width / 2, 150, STAGES[stage].name + '!', '#ffd98a', 34);
      events |= EVENT_STAGE;
    }

    // --- turkey verticals: jump, flap, duck, dash ---
    if (moves.jumpPressed && !harmless) {
      if (turkey.grounded) {
        turkey.vy = -TURKEY.jumpVelocity;
        turkey.grounded = false;
        turkey.jumpsUsed = 1;
        events |= EVENT_JUMP;
        burst(turkey.x + 40, GROUND - 2, 6, {
          colors: ['#c9a061', '#a97d3f'], speedMin: 30, speedMax: 110,
          lifeMin: 0.25, lifeMax: 0.5, sizeMin: 2, sizeMax: 4, gravity: 300, shape: 0,
        });
      } else if (turkey.jumpsUsed < 2) {
        turkey.vy = -TURKEY.flapVelocity;
        turkey.jumpsUsed = 2;
        events |= EVENT_FLAP;
        burst(turkey.x + 30, turkey.y + 60, 8, {
          colors: ['#f3e2c7', '#d9b380'], speedMin: 40, speedMax: 130,
          lifeMin: 0.3, lifeMax: 0.6, sizeMin: 2, sizeMax: 5, gravity: 380, shape: 1,
        });
      }
    }
    turkey.ducking = moves.duck && turkey.grounded;
    if (moves.duck && !turkey.grounded && turkey.vy < 240) turkey.vy = 240; // duck in the air: drop fast
    if (!turkey.grounded) {
      turkey.vy += TURKEY.gravity * dt * (moves.duck ? 1.7 : 1);
      turkey.y += turkey.vy * dt;
      if (turkey.y >= GROUND - TURKEY.height) {
        turkey.y = GROUND - TURKEY.height;
        turkey.vy = 0;
        turkey.grounded = true;
        turkey.jumpsUsed = 0;
        burst(turkey.x + 44, GROUND - 2, 5, {
          colors: ['#c9a061', '#a97d3f'], speedMin: 25, speedMax: 90,
          lifeMin: 0.2, lifeMax: 0.45, sizeMin: 2, sizeMax: 4, gravity: 300, shape: 0,
        });
      }
    }
    if (moves.dashPressed && !harmless && turkey.dashCooldown <= 0 && turkey.dashTime <= 0) {
      turkey.dashTime = TURKEY.dashSeconds;
      turkey.dashCooldown = TURKEY.dashCooldown;
      events |= EVENT_DASH;
    }
    if (turkey.dashTime > 0) turkey.dashTime -= dt;
    if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.mudTime > 0) turkey.mudTime -= dt;
    if (turkey.grounded && !harmless && state.time % 0.14 < dt) {
      burst(turkey.x + 18, GROUND - 2, 1, {
        colors: ['#b98d4f', '#8f6527'], speedMin: 15, speedMax: 55,
        lifeMin: 0.3, lifeMax: 0.55, sizeMin: 2, sizeMax: 4, gravity: 160, shape: 0, driftX: -60,
      });
    }

    // --- the farmer: drift, wind up, lunge, recover; grab if he gets close ---
    farmer.animPhase += dt * (8 + speed / 60);
    if (!harmless) {
      if (farmer.mode === 'chase') {
        farmer.gap += FARMER.driftBackPerSecond * dt;
        if (turkey.dashTime > 0) farmer.gap += 130 * dt;
        if (turkey.mudTime > 0) farmer.gap -= FARMER.closeInMudPerSecond * dt;
        farmer.timer -= dt;
        if (farmer.timer <= 0) {
          farmer.mode = 'windup';
          farmer.timer = FARMER.lungeWindup;
          events |= EVENT_LUNGE;
        }
      } else if (farmer.mode === 'windup') {
        farmer.gap += 6 * dt;
        farmer.timer -= dt;
        if (farmer.timer <= 0) { farmer.mode = 'lunge'; farmer.timer = FARMER.lungeSeconds; }
      } else if (farmer.mode === 'lunge') {
        farmer.gap -= FARMER.lungeSpeed * dt;
        farmer.timer -= dt;
        if (farmer.timer <= 0) { farmer.mode = 'recover'; farmer.timer = FARMER.recoverSeconds; }
      } else {
        farmer.gap += 120 * dt;
        farmer.timer -= dt;
        if (farmer.timer <= 0) {
          farmer.mode = 'chase';
          farmer.timer = random.range(FARMER.lungeEveryMin, FARMER.lungeEveryMax);
        }
      }
      farmer.gap = Math.min(FARMER.maxGap, Math.max(FARMER.minGap, farmer.gap));
      if (farmer.gap <= FARMER.catchGap) {
        if (turkey.invulnerable > 0) {
          farmer.gap = FARMER.catchGap + 90;
          farmer.mode = 'recover';
          farmer.timer = FARMER.recoverSeconds;
        } else {
          floater(turkey.x + 40, turkey.y - 30, 'GOTCHA!', '#ff8a75', 30);
          events |= EVENT_GRABBED;
          events = loseLife(events, true);
          farmer.gap = 400;
          farmer.mode = 'recover';
          farmer.timer = FARMER.recoverSeconds;
          if (state.over) return events;
        }
      }
    }

    // --- spawning ---
    if (!harmless) {
      spawnIn -= travel;
      if (spawnIn <= 0) spawnStretch();
      knifeTimer -= dt;
      if (knifeTimer <= 0 && state.distance > 60) {
        if (throwKnife()) events |= EVENT_KNIFE;
        knifeTimer = random.range(HAZARD.knifeEveryMin, HAZARD.knifeEveryMax);
      }
    }

    // --- move and judge every obstacle ---
    const box = turkeyBox();
    for (const ob of obstacles) {
      if (!ob.active) continue;
      if (ob.kind === OB_KNIFE) {
        // Knives fly in screen space: forward from the farmer's hand, arcing down.
        ob.x += ob.vx * dt;
        ob.vy += 560 * dt;
        ob.y += ob.vy * dt;
        ob.spin += ob.spinRate * dt;
        if (ob.y > GROUND - 8) {
          ob.active = false;
          burst(ob.x + 20, GROUND - 4, 4, {
            colors: ['#c9a061'], speedMin: 20, speedMax: 80,
            lifeMin: 0.2, lifeMax: 0.4, sizeMin: 2, sizeMax: 3, gravity: 300, shape: 0,
          });
          continue;
        }
        if (ob.x > FIELD.width + 80) { ob.active = false; continue; }
      } else {
        ob.x -= travel;
      }
      if (ob.x + ob.w < -80) { ob.active = false; continue; }
      if (harmless) continue;

      if (ob.kind === OB_CORN || ob.kind === OB_GOLDEN) {
        if (overlaps(box, { x: ob.x + 4, y: ob.y + 4, w: ob.w - 8, h: ob.h - 8 })) {
          ob.active = false;
          if (ob.kind === OB_CORN) {
            state.score += SCORE.corn;
            state.cornStreak += 1;
            turkey.dashCooldown = Math.max(0, turkey.dashCooldown - 0.35);
            floater(ob.x, ob.y - 14, '+' + SCORE.corn, '#ffd94d', 22);
            burst(ob.x + 17, ob.y + 17, 7, {
              colors: ['#ffd94d', '#f7b731', '#fff3b0'], speedMin: 30, speedMax: 120,
              lifeMin: 0.25, lifeMax: 0.5, sizeMin: 2, sizeMax: 4, gravity: 200, shape: 0,
            });
            events |= EVENT_CORN;
          } else {
            state.score += SCORE.goldenCorn;
            turkey.dashCooldown = 0;
            floater(ob.x, ob.y - 16, '+' + SCORE.goldenCorn + ' GOLD!', '#ffe97a', 26);
            burst(ob.x + 20, ob.y + 20, 16, {
              colors: ['#ffe97a', '#ffd94d', '#ffffff'], speedMin: 50, speedMax: 190,
              lifeMin: 0.35, lifeMax: 0.7, sizeMin: 2, sizeMax: 5, gravity: 160, shape: 0,
            });
            events |= EVENT_GOLDEN;
          }
        }
        continue;
      }

      if (ob.kind === OB_MUD) {
        if (turkey.grounded && overlaps(box, ob) && turkey.mudTime <= 0) {
          turkey.mudTime = 0.9;
          floater(turkey.x + 30, turkey.y - 18, 'Squelch!', '#c9a061', 20);
          burst(turkey.x + 44, GROUND - 4, 8, {
            colors: ['#5d3c17', '#7a4f21'], speedMin: 40, speedMax: 130,
            lifeMin: 0.25, lifeMax: 0.5, sizeMin: 2, sizeMax: 5, gravity: 420, shape: 0, lift: 70,
          });
          events |= EVENT_MUD;
        }
        continue;
      }

      // Solid hazards and thrown knives: pass them for points, touch them and pay a life.
      // Ground hazards are passed when their right edge clears the turkey; a knife, flying
      // forward, is passed when its nose clears the turkey's tail.
      const passed = ob.kind === OB_KNIFE ? ob.x > box.x + box.w : ob.x + ob.w < box.x;
      if (!ob.scored && passed) {
        ob.scored = true;
        if (ob.kind === OB_KNIFE) {
          const gapY = Math.max(box.y - (ob.y + ob.h), ob.y - (box.y + box.h), 0);
          if (gapY <= HAZARD.nearMissPixels) {
            state.score += SCORE.nearMiss;
            floater(box.x, box.y - 24, 'Close! +' + SCORE.nearMiss, '#ffd98a', 20);
            events |= EVENT_NEAR_MISS;
          }
        } else if (turkey.dashTime > 0) {
          state.score += SCORE.dashPast;
        } else {
          const clearance = box.y + box.h <= ob.y ? ob.y - (box.y + box.h) : 999;
          if (clearance <= 30) {
            state.score += SCORE.nearMiss;
            floater(box.x, box.y - 24, 'Close! +' + SCORE.nearMiss, '#ffd98a', 20);
            events |= EVENT_NEAR_MISS;
          }
        }
      }
      // A knife that has fallen to dirt level on its way down is spent: it cannot cut anyone.
      // Knives also judge by their middle, not their whole spinning length.
      const spentKnife = ob.kind === OB_KNIFE && ob.y > GROUND - 62;
      const core = ob.kind === OB_KNIFE
        ? { x: ob.x + 14, y: ob.y + 5, w: ob.w - 28, h: ob.h - 10 }
        : { x: ob.x + 6, y: ob.y + 6, w: ob.w - 12, h: ob.h - 8 };
      if (!spentKnife && turkey.invulnerable <= 0 && overlaps(box, core)) {
        ob.active = false;
        farmer.gap = Math.max(FARMER.minGap, farmer.gap - FARMER.closeOnHit);
        floater(turkey.x + 30, turkey.y - 26, 'OUCH!', '#ff8a75', 28);
        events |= EVENT_HIT;
        events = loseLife(events, false);
        if (state.over) return events;
      }
    }

    // --- particles and floaters ---
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt - travel * 0.85;
      p.y += p.vy * dt;
      if (p.y > GROUND - 2 && p.gravity > 0) { p.y = GROUND - 2; p.vy *= -0.3; }
    }
    for (const f of floaters) {
      if (!f.active) continue;
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) f.active = false;
    }

    // --- the gate ---
    if (!harmless && !state.over && state.distance >= ESCAPE_METERS) {
      state.over = true;
      state.escaped = true;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  /**
   * Advance only the cosmetic clock — particles, floaters, shake and flash — without moving
   * the run. The end screens use it so their scene stays alive behind the panel.
   */
  function tickFx(dt) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > GROUND - 2 && p.gravity > 0) { p.y = GROUND - 2; p.vy *= -0.3; }
    }
    for (const f of floaters) {
      if (!f.active) continue;
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) f.active = false;
    }
  }

  reset();
  return { state, reset, step, tickFx };
}
