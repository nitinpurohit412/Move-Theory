// lib/sound.ts
export type SoundName =
  | 'move'
  | 'capture'
  | 'check'
  | 'wrong'
  | 'complete';

const MUTE_KEY = 'move-theory:sound-muted';

let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let masterGain: GainNode | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.9;
    masterGain.connect(ctx.destination);
  }

  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

function getNoiseBuffer(audio: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const length = Math.floor(audio.sampleRate * 0.25);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

export function isSoundMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean) {
  if (typeof window === 'undefined') return;
  try {
    if (muted) window.localStorage.setItem(MUTE_KEY, '1');
    else window.localStorage.removeItem(MUTE_KEY);
  } catch {
    // ignore
  }
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

/**
 * Modal wood strike:
 * - Very short filtered noise burst = hard surface contact ("tick")
 * - Sum of inharmonic fixed-frequency sine modes = wooden body resonance
 * - Low damped sine = hollow board thump
 * No pitch sweeping — wood doesn't bend pitch like an oscillator.
 */
function strikeWood(
  audio: AudioContext,
  opts: {
    time?: number;
    baseFreq?: number;
    duration?: number;
    volume?: number;
    brightness?: number;
    thud?: number;
    modes?: number[];
  } = {},
) {
  // Capture into a local const so TS keeps the non-null narrowing inside
  // nested closures (forEach / conditionals).
  const out = masterGain;
  if (!out) return;

  const now = audio.currentTime + (opts.time ?? 0);
  const base = (opts.baseFreq ?? 220) * rand(0.96, 1.04);
  const duration = opts.duration ?? 0.075;
  const volume = opts.volume ?? 0.28;
  const brightness = opts.brightness ?? 1;
  const thud = opts.thud ?? 0.35;

  // Inharmonic ratios typical of a small wooden piece / block
  const modes = opts.modes ?? [1, 1.58, 2.31, 3.18, 4.12];

  // 1) Contact transient (noise click)
  const noise = audio.createBufferSource();
  noise.buffer = getNoiseBuffer(audio);

  const bp = audio.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(rand(1800, 2600) * brightness, now);
  bp.Q.setValueAtTime(rand(0.9, 1.4), now);

  const noiseGain = audio.createGain();
  const clickDur = rand(0.012, 0.02);
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.exponentialRampToValueAtTime(volume * 0.55, now + 0.0015);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + clickDur);

  noise.connect(bp);
  bp.connect(noiseGain);
  noiseGain.connect(out);

  noise.start(now, Math.random() * 0.1, clickDur + 0.01);

  // 2) Wooden body modes (fixed pitch, fast damped decay)
  modes.forEach((ratio, i) => {
    const osc = audio.createOscillator();
    osc.type = 'sine';
    const freq = base * ratio * rand(0.985, 1.015);
    osc.frequency.setValueAtTime(freq, now);

    const g = audio.createGain();
    const modeVol = volume * (0.7 / (i + 1.1));
    // Higher modes decay faster
    const modeDecay = Math.max(0.015, duration * (0.85 / Math.pow(ratio, 0.55)));

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(modeVol, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + modeDecay);

    osc.connect(g);
    g.connect(out);

    osc.start(now);
    osc.stop(now + modeDecay + 0.01);
  });

  // 3) Low board thump (hollow wood resonance)
  if (thud > 0) {
    const osc = audio.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * 0.48 * rand(0.97, 1.03), now);

    const g = audio.createGain();
    const thudDur = duration * 1.15;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(volume * thud * 0.8, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + thudDur);

    osc.connect(g);
    g.connect(out);

    osc.start(now);
    osc.stop(now + thudDur + 0.01);
  }
}

export function playSound(name: SoundName) {
  if (typeof window === 'undefined') return;
  if (isSoundMuted()) return;

  const audio = getCtx();
  if (!audio) return;

  try {
    switch (name) {
      case 'move':
        // Single crisp wooden piece placement
        strikeWood(audio, {
          baseFreq: 225,
          duration: 0.07,
          volume: 0.27,
          brightness: 1,
          thud: 0.35,
        });
        break;

      case 'capture':
        // Piece lifted / hits captured piece, then heavier landing on board
        strikeWood(audio, {
          time: 0,
          baseFreq: 290,
          duration: 0.045,
          volume: 0.2,
          brightness: 1.35,
          thud: 0.15,
        });
        strikeWood(audio, {
          time: 0.032,
          baseFreq: 170,
          duration: 0.09,
          volume: 0.34,
          brightness: 0.75,
          thud: 0.65,
        });
        break;

      case 'check':
        // Crisp wooden tap + two short high wood-ring partials
        strikeWood(audio, {
          baseFreq: 240,
          duration: 0.06,
          volume: 0.25,
          brightness: 1.2,
          thud: 0.2,
        });
        strikeWood(audio, {
          time: 0.09,
          baseFreq: 880,
          duration: 0.11,
          volume: 0.12,
          brightness: 1.5,
          thud: 0,
          modes: [1, 1.5],
        });
        break;

      case 'wrong':
        // Dull, muffled block bump — low, no bright tick
        strikeWood(audio, {
          baseFreq: 125,
          duration: 0.085,
          volume: 0.3,
          brightness: 0.45,
          thud: 0.75,
          modes: [1, 1.35, 1.9],
        });
        strikeWood(audio, {
          time: 0.055,
          baseFreq: 105,
          duration: 0.07,
          volume: 0.22,
          brightness: 0.4,
          thud: 0.6,
          modes: [1, 1.3],
        });
        break;

      case 'complete': {
        // Ascending 4 wooden taps (marimba-like woodblock)
        const notes = [246.9, 293.7, 329.6, 392.0]; // B3, D4, E4, G4
        notes.forEach((freq, i) => {
          strikeWood(audio, {
            time: i * 0.095,
            baseFreq: freq,
            duration: 0.11,
            volume: 0.24,
            brightness: 1.15,
            thud: 0.22,
            modes: [1, 1.55, 2.4],
          });
        });
        break;
      }
    }
  } catch {
    // ignore audio errors (autoplay blocked, etc.)
  }
}