// Sound from nothing but oscillators: every effect in Wattle Run is synthesized with the Web
// Audio API when it happens — gobbles, wing flaps, corn chimes, knife whooshes, thuds and two
// little jingles. No audio files, no network. The context is created lazily on the first user
// gesture (browsers refuse one before that) and M mutes everything.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      context = new AudioCtor();
      master = context.createGain();
      master.gain.value = 0.32;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** One enveloped tone; `slide` bends the pitch across the note. */
  function tone(freq, seconds, type, volume, slideTo, delay = 0) {
    if (muted || !ensure()) return;
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  /** A short burst of filtered noise, for whooshes, thuds and rustling feathers. */
  function noise(seconds, volume, filterFreq, delay = 0) {
    if (muted || !ensure()) return;
    const start = context.currentTime + delay;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
  }

  return {
    /** Call from any user gesture so the context is unlocked before play starts. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    gobble() {
      // A rattling little gobble: three fast descending square blips.
      tone(620, 0.07, 'square', 0.20, 300);
      tone(560, 0.07, 'square', 0.20, 260, 0.08);
      tone(500, 0.1, 'square', 0.22, 210, 0.16);
    },
    jump() {
      tone(300, 0.16, 'sine', 0.22, 640);
    },
    flap() {
      noise(0.14, 0.16, 900);
      tone(420, 0.1, 'sine', 0.10, 700);
    },
    dash() {
      noise(0.22, 0.20, 1600);
    },
    corn() {
      tone(880, 0.09, 'triangle', 0.22);
      tone(1318, 0.14, 'triangle', 0.20, undefined, 0.07);
    },
    golden() {
      tone(784, 0.1, 'triangle', 0.22);
      tone(988, 0.1, 'triangle', 0.22, undefined, 0.08);
      tone(1318, 0.2, 'triangle', 0.24, undefined, 0.16);
    },
    knife() {
      noise(0.16, 0.14, 3200);
      tone(1900, 0.12, 'sawtooth', 0.05, 700);
    },
    nearMiss() {
      tone(1560, 0.06, 'sine', 0.12, 1900);
    },
    hit() {
      noise(0.2, 0.3, 500);
      tone(160, 0.28, 'sawtooth', 0.24, 60);
    },
    mud() {
      noise(0.3, 0.18, 300);
      tone(120, 0.25, 'sine', 0.16, 70);
    },
    lunge() {
      tone(220, 0.3, 'sawtooth', 0.12, 330);
    },
    stage() {
      tone(523, 0.1, 'triangle', 0.18);
      tone(659, 0.1, 'triangle', 0.18, undefined, 0.09);
      tone(784, 0.16, 'triangle', 0.2, undefined, 0.18);
    },
    escaped() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach((freq, i) => tone(freq, 0.18, 'triangle', 0.22, undefined, i * 0.11));
    },
    caught() {
      const notes = [392, 370, 349, 311];
      notes.forEach((freq, i) => tone(freq, 0.24, 'triangle', 0.2, undefined, i * 0.16));
    },
  };
}
