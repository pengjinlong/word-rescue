let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0,
): void {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export type SoundCue = 'hit' | 'miss' | 'hint' | 'win' | 'lose';

export function playCue(cue: SoundCue, enabled: boolean): void {
  if (!enabled) return;
  try {
    if (cue === 'hit') {
      playTone(587.33, 0.11, 'sine', 0.08);
      playTone(783.99, 0.13, 'sine', 0.07, 0.05);
    } else if (cue === 'miss') {
      playTone(220, 0.16, 'triangle', 0.09);
      playTone(174.61, 0.18, 'triangle', 0.07, 0.06);
    } else if (cue === 'hint') {
      playTone(659.25, 0.14, 'sine', 0.07);
    } else if (cue === 'win') {
      playTone(523.25, 0.12, 'sine', 0.08, 0);
      playTone(659.25, 0.12, 'sine', 0.08, 0.08);
      playTone(783.99, 0.14, 'sine', 0.08, 0.16);
      playTone(1046.5, 0.24, 'sine', 0.09, 0.24);
    } else if (cue === 'lose') {
      playTone(311.13, 0.18, 'triangle', 0.08, 0);
      playTone(261.63, 0.22, 'triangle', 0.08, 0.14);
      playTone(207.65, 0.3, 'triangle', 0.08, 0.28);
    }
  } catch {
    // Ignore audio context restrictions gracefully
  }
}
