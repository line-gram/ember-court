// Procedural WebAudio sounds: card snaps, strikes, chimes. No files,
// no network; everything is synthesized in the browser.
(function () {
  'use strict';

  let context = null;
  let enabled = true;

  function ensureContext() {
    if (!context) {
      const Factory = window.AudioContext || window.webkitAudioContext;
      if (!Factory) return null;
      context = new Factory();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, seconds, type, gain, slideTo) {
    if (!enabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    amp.gain.setValueAtTime(gain || 0.12, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, gain, filterFreq) {
    if (!enabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    const amp = ctx.createGain();
    amp.gain.value = gain || 0.15;
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start();
  }

  const sounds = {
    deal() { noise(0.12, 0.10, 2400); },
    play() { tone(420, 0.14, 'triangle', 0.14, 640); noise(0.08, 0.08, 1800); },
    strike() { noise(0.18, 0.22, 700); tone(150, 0.2, 'square', 0.10, 70); },
    hurt() { tone(220, 0.25, 'sawtooth', 0.10, 110); },
    heal() { tone(523, 0.22, 'sine', 0.12); setTimeout(() => tone(784, 0.3, 'sine', 0.12), 110); },
    draw() { noise(0.1, 0.07, 3000); },
    spell() { tone(880, 0.3, 'sine', 0.12, 1320); },
    turn() { tone(392, 0.16, 'triangle', 0.10); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.42, 'triangle', 0.14), i * 150)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'triangle', 0.13), i * 170)); },
  };

  function toggle() {
    enabled = !enabled;
    return enabled;
  }

  window.EmberAudio = { sounds, toggle, isEnabled: () => enabled };
})();
