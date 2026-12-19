// Gentle synthesized Web Audio API feedback chimes (no external files)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSnapSound(enabled: boolean) {
  if (!enabled) return;
  playTone(620, 0.055, 'triangle', 0.035);
}

export function playRayPlaceSound(enabled: boolean) {
  if (!enabled) return;
  playTone(440, 0.09, 'sine', 0.045);
  playTone(587.3, 0.1, 'sine', 0.035, 0.04);
}

export function playCorrectSound(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.14, 'triangle', 0.06, 0);
  playTone(659.25, 0.14, 'triangle', 0.06, 0.08);
  playTone(783.99, 0.28, 'triangle', 0.06, 0.16);
}

export function playRetrySound(enabled: boolean) {
  if (!enabled) return;
  playTone(260, 0.14, 'sine', 0.05, 0);
  playTone(220, 0.2, 'sine', 0.05, 0.09);
}

export function playFinishSound(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.15, 'triangle', 0.06, 0);
  playTone(659.25, 0.15, 'triangle', 0.06, 0.09);
  playTone(783.99, 0.16, 'triangle', 0.06, 0.18);
  playTone(1046.5, 0.35, 'triangle', 0.06, 0.27);
}
