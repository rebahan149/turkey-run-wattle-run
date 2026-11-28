// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), the renderer paints what is there, and world
// events are turned into sound here, where the screens live. The game moves between title,
// play, paused and the two end screens (escaped, caught).
//
// ?seed=N fixes the run's pattern. ?shot=start|play|chase|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CORN, EVENT_DASH, EVENT_ESCAPED, EVENT_FLAP, EVENT_GOLDEN, EVENT_GRABBED, EVENT_HIT, EVENT_JUMP, EVENT_KNIFE, EVENT_LUNGE, EVENT_MUD, EVENT_NEAR_MISS, EVENT_OVER, EVENT_STAGE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput, emptyMoves } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const idleMoves = emptyMoves();

// A handle for automated play-tests: the live world and its state, nothing more.
window.__wattleRun = { world, state: world.state };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.gobble();
    announce(`Running. ${LIVES} lives. Reach the Pinewood gate!`);
  }

  function finishGame() {
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    if (world.state.escaped) {
      screen = SCREEN_ESCAPED;
      audio.escaped();
      announce(`Escaped! Score ${Math.floor(world.state.score)}.`);
    } else {
      screen = SCREEN_CAUGHT;
      audio.caught();
      announce(`Caught. Score ${Math.floor(world.state.score)}. Best ${best}.`);
    }
  }

  function playSounds(events) {
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_FLAP) audio.flap();
    if (events & EVENT_DASH) audio.dash();
    if (events & EVENT_CORN) audio.corn();
    if (events & EVENT_GOLDEN) audio.golden();
    if (events & EVENT_KNIFE) audio.knife();
    if (events & EVENT_NEAR_MISS) audio.nearMiss();
    if (events & EVENT_MUD) audio.mud();
    if (events & EVENT_LUNGE) audio.lunge();
    if (events & EVENT_STAGE) audio.stage();
    if (events & (EVENT_HIT | EVENT_GRABBED)) {
      audio.hit();
      announce(world.state.lives === 1 ? 'Hit! One life left.' : `Hit! ${world.state.lives} lives left.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) audio.toggleMute();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_ESCAPED || screen === SCREEN_CAUGHT)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Running.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        world.step(STEP, idleMoves, true);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      const moves = input.moves();
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const events = world.step(STEP, moves, false);
        // A press edge belongs to one step only: clear it before any catch-up step, or a
        // single tap would jump and flap in the same frame.
        moves.jumpPressed = false;
        moves.dashPressed = false;
        playSounds(events);
        accumulator -= STEP;
        if (events & (EVENT_OVER | EVENT_ESCAPED)) finishGame();
      }
    } else if (screen === SCREEN_ESCAPED || screen === SCREEN_CAUGHT) {
      while (accumulator >= STEP) {
        world.tickFx(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer close in unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Wattle Run. Press Space or click to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
