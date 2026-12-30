// Gentle iOS-safe Web Audio 8-bit sound synthesizer (zero external audio files)

export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'triangle', peak = 0.075, delay = 0, slideTo = null) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    setEnabled(val) {
      enabled = Boolean(val);
    },
    unlock() {
      ensure();
    },
    play(name) {
      if (!enabled) return;
      switch (name) {
        case 'click':
          tone(540, 0.04, 'triangle', 0.045);
          break;
        case 'hoe':
          tone(185, 0.08, 'triangle', 0.09, 0, 90);
          tone(310, 0.05, 'square', 0.025, 0.04, 140);
          break;
        case 'plant':
          tone(320, 0.06, 'triangle', 0.065, 0, 480);
          break;
        case 'water':
          tone(600, 0.06, 'sine', 0.055, 0, 880);
          tone(760, 0.08, 'sine', 0.045, 0.05, 1080);
          break;
        case 'harvest':
          tone(523, 0.08, 'triangle', 0.08, 0);
          tone(659, 0.08, 'triangle', 0.08, 0.06);
          tone(784, 0.14, 'triangle', 0.09, 0.12);
          break;
        case 'coin':
          tone(988, 0.07, 'sine', 0.065, 0);
          tone(1319, 0.16, 'sine', 0.07, 0.06);
          break;
        case 'door':
          tone(260, 0.07, 'triangle', 0.06, 0, 190);
          tone(340, 0.09, 'triangle', 0.05, 0.07, 290);
          break;
        case 'morning':
          tone(523, 0.12, 'triangle', 0.07, 0);
          tone(659, 0.12, 'triangle', 0.07, 0.11);
          tone(784, 0.14, 'triangle', 0.075, 0.22);
          tone(1046, 0.28, 'sine', 0.08, 0.34);
          break;
        case 'petDog':
          tone(330, 0.08, 'triangle', 0.085, 0, 460);
          tone(410, 0.09, 'triangle', 0.075, 0.09, 310);
          break;
        case 'petCat':
          tone(680, 0.09, 'sine', 0.07, 0, 880);
          tone(880, 0.14, 'sine', 0.06, 0.09, 720);
          break;
        case 'eat':
          tone(240, 0.06, 'square', 0.025, 0, 175);
          tone(260, 0.06, 'square', 0.025, 0.08, 195);
          tone(520, 0.08, 'triangle', 0.05, 0.16, 680);
          break;
        case 'place':
          tone(220, 0.07, 'triangle', 0.075, 0, 150);
          break;
        case 'buy':
          tone(587, 0.07, 'triangle', 0.07, 0);
          tone(880, 0.13, 'sine', 0.075, 0.06);
          break;
        case 'error':
          tone(190, 0.12, 'sawtooth', 0.035, 0, 145);
          break;
        default:
          break;
      }
    },
  };
}
