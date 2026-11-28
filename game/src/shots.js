// The screenshot scenes behind ?shot=start|play|chase|end. Each plays the real rules forward
// from a fresh world, steered by an autopilot that reads the track the way a player does —
// jump the solid hazards, duck the knives, dash when Bram gets close — so every frame is a
// real moment of a real run, and the same seed always gives the same frame. The chase scene
// runs deep into the kitchen yard and finishes with the farmer mid-lunge; the end scene hands
// the controls to a careless pilot after a while, and he is caught, as careless turkeys are.
import { STEP, TURKEY } from './config.js';
import { emptyMoves } from './input.js';
import { EVENT_OVER, OB_FENCE, OB_HAY, OB_KNIFE, OB_OVEN } from './world.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 3;
const PLAY_SECONDS = 15;
const CHASE_SECONDS = 33;
const END_CARELESS_FROM = 11;
const END_LIMIT_SECONDS = 150;

/** The autopilot's decisions for one step, written into the shared moves record. */
export function pilot(state, moves, careless) {
  moves.jump = false;
  moves.duck = false;
  moves.dash = false;
  moves.jumpPressed = false;
  moves.dashPressed = false;
  if (careless) return moves;

  const turkey = state.turkey;
  const box = { x: turkey.x + 16, w: TURKEY.width - 28 };
  const speed = Math.max(200, state.speed);
  const jumpWindow = speed * 0.3;

  let nearestHazard = Infinity;
  let knifeThreat = false;
  let knifeClosing = Infinity;
  for (const ob of state.obstacles) {
    if (!ob.active) continue;
    if (ob.kind === OB_OVEN || ob.kind === OB_FENCE || ob.kind === OB_HAY) {
      const ahead = ob.x - (box.x + box.w);
      if (ahead > -10 && ahead < nearestHazard) nearestHazard = ahead;
    } else if (ob.kind === OB_KNIFE) {
      // A knife on its way, aimed at head height, closing on the bird: get small, fast.
      // The band reaches below the bird too — a descending turkey meets the knife's line —
      // and stays live until the knife's core has fully crossed the bird.
      const closing = box.x - (ob.x + ob.w);
      if (closing > -30 && closing < 320 && ob.y + ob.h > turkey.y - 40 && ob.y < turkey.y + TURKEY.height + 60) {
        knifeThreat = true;
        if (closing < knifeClosing) knifeClosing = closing;
      }
    }
  }

  // Jump or duck? A jump answers both threats at once — the bird leaves the fence's reach
  // and rises clear of the knife's line in a few frames — so a hazard in the jump window is
  // jumped even with a knife coming. Ducking is for knives on an otherwise clear track.
  if (turkey.grounded && nearestHazard < jumpWindow && nearestHazard > 10) {
    moves.jumpPressed = true;
    moves.jump = true;
    return moves;
  }
  if (knifeThreat && turkey.grounded) {
    moves.duck = true;
    return moves;
  }
  if (!turkey.grounded && turkey.jumpsUsed === 1 && nearestHazard < 30 && nearestHazard > -110 && turkey.vy > 200) {
    // Falling onto the hazard directly below: flap, or land on it and pay.
    moves.jumpPressed = true;
    moves.jump = true;
    return moves;
  }
  if (!turkey.grounded && knifeThreat) {
    // Caught in the air with a knife coming: drop like a stone, under its line.
    moves.duck = true;
    return moves;
  }
  if (state.farmer.gap < 250 && turkey.dashCooldown <= 0 && turkey.grounded) {
    moves.dashPressed = true;
    moves.dash = true;
  }
  return moves;
}

/** Compose the chase: if the run left Bram off-screen, bring him into the frame mid-lunge. */
function composeChase(state) {
  if (state.farmer.gap > 470) {
    state.farmer.gap = 452;
    state.farmer.mode = 'lunge';
    state.farmer.timer = 0.4;
  }
}

/**
 * Set `world` to the named scene (start, play, chase or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  const moves = emptyMoves();
  world.reset();
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, moves, true);
    // On the title the farmer loiters in frame, dreaming of dinner.
    world.state.farmer.gap = 305;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play' || name === 'chase') {
    const seconds = name === 'play' ? PLAY_SECONDS : CHASE_SECONDS;
    for (let i = 0; i < seconds / STEP; i += 1) {
      if (world.step(STEP, pilot(world.state, moves, false), false) & EVENT_OVER) break;
    }
    if (name === 'chase') composeChase(world.state);
    return { screen: world.state.over ? SCREEN_CAUGHT : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  // end: a decent pilot for a while, then a careless one, until the run ends the way it ends.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    const careless = i * STEP > END_CARELESS_FROM;
    if (world.step(STEP, pilot(world.state, moves, careless), false) & EVENT_OVER) break;
    if (world.state.over) break;
  }
  return {
    screen: world.state.escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT,
    best: Math.floor(world.state.score),
  };
}
