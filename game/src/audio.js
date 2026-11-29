// Synthesized sound only: short oscillator pops and thuds, no audio files
// and no network. Created lazily on the first user gesture.
export function createAudio() {
  let context = null;
  const audio = {
    ensure() {
      try {
        if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
        if (context.state === 'suspended') context.resume();
      } catch { context = null; }
      return context;
    },
    blip(freq, dur, type, gain) {
      const ac = audio.ensure();
      if (!ac) return;
      try {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = type || 'sine';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
        osc.connect(g); g.connect(ac.destination);
        osc.start(); osc.stop(ac.currentTime + dur);
      } catch { /* sound is optional */ }
    },
    pop() { audio.blip(520, 0.09, 'triangle', 0.07); },
    crack() { audio.blip(140, 0.16, 'sawtooth', 0.09); },
    thud(strength) { audio.blip(70 + strength * 40, 0.18, 'sine', 0.05 + strength * 0.08); },
    win() {
      audio.blip(523, 0.12, 'triangle', 0.08);
      setTimeout(() => audio.blip(659, 0.12, 'triangle', 0.08), 110);
      setTimeout(() => audio.blip(784, 0.2, 'triangle', 0.08), 220);
    },
  };
  return audio;
}
