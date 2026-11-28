// Keyboard and pointer input for a runner: three held moves (jump, duck, dash) plus one-shot
// presses (confirm, pause, mute) queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Held state is exposed as a plain
// object the world reads each step; the autopilot writes the same shape for screenshots.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK = new Set(['ArrowDown', 'KeyS']);
const DASH = new Set(['ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyX']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

/** A fresh held-moves record: the shape both real input and the shot autopilot produce. */
export function emptyMoves() {
  return { jump: false, duck: false, dash: false, jumpPressed: false, dashPressed: false };
}

export function createInput(target) {
  const held = emptyMoves();
  let queuedJump = false;
  let queuedDash = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      held.jump = true;
      if (!event.repeat) {
        queuedJump = true;
        actions |= ACTION_CONFIRM;
      }
    } else if (DUCK.has(event.code)) held.duck = true;
    else if (DASH.has(event.code)) {
      held.dash = true;
      if (!event.repeat) queuedDash = true;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (JUMP.has(event.code)) held.jump = false;
    else if (DUCK.has(event.code)) held.duck = false;
    else if (DASH.has(event.code)) held.dash = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.jump = false;
    held.duck = false;
    held.dash = false;
  });
  target.addEventListener('pointerdown', () => {
    held.jump = true;
    queuedJump = true;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointerup', () => {
    held.jump = false;
  });

  return {
    /** The held moves this step, with one-frame jump/dash press edges folded in. */
    moves() {
      held.jumpPressed = queuedJump;
      held.dashPressed = queuedDash;
      queuedJump = false;
      queuedDash = false;
      return held;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
