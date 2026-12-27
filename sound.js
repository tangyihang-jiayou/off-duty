// Everything, including the music, passes through the same limiter and capture bus.
(() => {
  'use strict';
  let ctx, output, capture, fx, bgm, noise, yowl, track, playing, charging;
  let musicOn = false, muted = false, paused = false;
  const cooldown = new Map();
  const random = (a, b) => a + Math.random() * (b - a);

  function volume(node, level, time = 0.012) {
    if (!node) return;
    node.gain.cancelScheduledValues(ctx.currentTime);
    node.gain.setTargetAtTime(level, ctx.currentTime, time);
  }
  function bus(destination, level = 1) {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(destination);
    return node;
  }
  function init() {
    if (!ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      try { ctx = new AC({latencyHint: 'interactive'}); } catch (_) { return; }
      output = bus(ctx.destination, muted ? 0 : 0.94);
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.knee.value = 5;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.12;
      limiter.connect(output);
      bgm = bus(limiter, 0);
      fx = bus(limiter, 0.86);
      noise = buffer(1.2, () => random(-1, 1));
      // A little vocal tract model. Shape the buzz with a nasal onset and an open "ow".
      let cycle = 0;
      yowl = buffer(0.49, t => {
        const x = t / 0.49;
        const pitch = 470 + 420 * Math.exp(-Math.pow((x - 0.35) / 0.24, 2))
          + 14 * Math.sin(73 * t) - 150 * x;
        cycle += (pitch + random(-6, 6)) * 2 * Math.PI / ctx.sampleRate;
        const vowel = Math.sin(Math.PI * x) ** 1.6;
        const formant = 2000 - 860 * x;
        let sample = 0;
        for (let n = 1; n <= 8; n++) {
          const freq = n * pitch;
          const gain = (0.45 / n + vowel * (
            0.48 * Math.exp(-Math.pow((freq - formant) / 515, 2)) +
            0.22 * Math.exp(-Math.pow((freq - 3030) / 690, 2))));
          sample += gain * Math.sin(n * cycle);
        }
        return Math.tanh(sample) * Math.min(x * 18, (1 - x) * 5, 1);
      });
      if (globalThis.AUDIO_DATA) loadTrack();
    }
    if (!paused && ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function buffer(duration, sample) {
    const b = ctx.createBuffer(1, Math.ceil(duration * ctx.sampleRate), ctx.sampleRate);
    const data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = sample(i / ctx.sampleRate);
    return b;
  }
  async function loadTrack() {
    try {
      const response = await fetch(globalThis.AUDIO_DATA);
      if (!response.ok) return;
      track = await ctx.decodeAudioData(await response.arrayBuffer());
      music(musicOn);
    } catch (_) { /* SFX are still available offline. */ }
  }
  function music(on) {
    musicOn = !!on;
    if (!track) return;
    if (on && !playing) {
      playing = ctx.createBufferSource();
      playing.loop = true;
      playing.buffer = track;
      playing.connect(bgm);
      playing.start();
    }
    volume(bgm, on ? 0.48 : 0, on ? 0.015 : 0.045);
    if (!on && playing) {
      playing.stop(ctx.currentTime + 0.26);
      playing = null;
    }
  }
  function mute(on) {
    muted = !!on;
    volume(output, muted ? 0 : 0.94);
  }
  function pause(on) {
    paused = !!on;
    if (!ctx) return;
    if (on) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  }
  function stream() {
    if (!ctx) init();
    if (!ctx?.createMediaStreamDestination) return null;
    if (!capture) {
      capture = ctx.createMediaStreamDestination();
      output.connect(capture);
    }
    return capture.stream;
  }

  // Each cue gets a local gain so the launch can cut short the spring wind-up.
  function cutCharge() {
    volume(charging, 0, 0.006);
    charging = null;
  }
  function play(name, intensity = 1) {
    if (!ctx || paused) return;
    const now = ctx.currentTime;
    if (name === 'launch' || name === 'land' || name === 'charge') cutCharge();
    const previous = cooldown.get(name) ?? -1;
    if (muted || now < previous) return;
    cooldown.set(name, now + (name === 'meow' ? 0.25 : name === 'coin' ? 0.042 : 0.06));
    const channel = bus(fx, Math.min(1.45, Math.max(0, intensity)));
    function envelope(source, delay, length, loudness, attack, node = source) {
      const start = now + delay;
      const amp = bus(channel, 0);
      node.connect(amp);
      amp.gain.setValueAtTime(0, start);
      amp.gain.linearRampToValueAtTime(loudness, start + attack);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
      source.start(start);
      source.stop(start + length + 0.008);
    }
    function chirp(hz, to, length, level, delay = 0, type = 'sine', attack = 0.003) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(hz, now + delay);
      osc.frequency.exponentialRampToValueAtTime(to, now + delay + length * 0.84);
      envelope(osc, delay, length, level, attack);
    }
    function hiss(hz, to, length, level, delay = 0, attack = 0.005, q = 0.75) {
      const source = ctx.createBufferSource(), band = ctx.createBiquadFilter();
      source.buffer = noise;
      band.type = 'bandpass';
      band.Q.value = q;
      band.frequency.setValueAtTime(hz, now + delay);
      band.frequency.exponentialRampToValueAtTime(to, now + delay + length);
      source.connect(band);
      envelope(source, delay, length, level, attack, band);
    }
    function cat(rate, delay) {
      const source = ctx.createBufferSource();
      source.buffer = yowl;
      source.playbackRate.value = rate;
      source.connect(bus(channel, 0.35));
      source.start(now + delay);
    }
    function impact(power) {
      chirp(180, 42, 0.33, 0.55 * power, 0, 'triangle');
      chirp(115, 35, 0.4, 0.46 * power);
      hiss(2400, 350, 0.19, 0.64 * power);
      hiss(420, 85, 0.55, power, 0.017);
    }
    function whoosh() {
      // Air rushing past the chair between takeoff and the next dive.
      hiss(430, 2600, 1.18, 0.155, 0.08, 0.49, 0.42);
      hiss(1600, 280, 0.93, 0.16, 0.47, 0.33, 0.38);
    }
    function shards() {
      hiss(8000, 1600, 0.6, 0.42);
      for (let i = 0; i < 21; i++) {
        const hz = random(1800, 8200);
        const delay = random(0, 1) ** 2 * 0.47;
        chirp(hz, hz * random(0.88, 1.05), random(0.06, 0.4), 0.07 - 0.09 * delay, delay);
      }
    }
    function spring(level) {
      const root = random(240, 285);
      chirp(root, root * 3.6, 0.19, level, 0.01, 'triangle', 0.024);
      chirp(root * 3.3, root, 0.18, level * 0.5, 0.133, 'triangle');
      chirp(root * 1.4, root * 2.5, 0.13, level * 0.25, 0.248);
    }
    function sparkle(count) {
      for (let i = 0; i < count; i++) {
        const hz = random(1730, 2830);
        chirp(hz, hz * 1.05, 0.24, 0.065, i * 0.029);
      }
    }

    switch (name) {
      case 'tap':
        chirp(690, 185, 0.09, 0.29, 0, 'triangle');
        hiss(3000, 1300, 0.04, 0.2);
        break;
      case 'charge':
        charging = channel;
        hiss(190, 5800, 1.14, 0.32, 0, 0.88);
        chirp(95, 850, 1.13, 0.19, 0, 'triangle', 0.91);
        for (let i = 0; i < 16; i++) {
          const t = i * (0.081 - i * 0.0016);
          hiss(1550 + i * 145, 900, 0.04, 0.35, t);
          chirp(510 + 40 * i, 220, 0.04, 0.14, t, 'triangle');
        }
        break;
      case 'launch':
        impact(1.1);
        whoosh();
        hiss(580, 4800, 0.87, 0.48, 0, 0.16);
        chirp(95, 1640, 0.61, 0.27, 0, 'triangle', 0.15);
        cat(1.08, 0.14);
        break;
      case 'smash':
        impact(1);
        shards();
        break;
      case 'dive':
        hiss(4600, 180, 0.36, 0.52, 0, 0.08);
        chirp(1020, 105, 0.39, 0.19, 0, 'triangle', 0.048);
        break;
      case 'bounce':
        impact(0.7);
        whoosh();
        spring(0.38);
        break;
      case 'perfect':
        impact(1.05);
        whoosh();
        spring(0.49);
        sparkle(7);
        break;
      case 'coin': {
        // Several fish can be collected within 300 ms. Keep the leading ping clear.
        const level = now - previous < 0.25 ? 0.48 : 0.8;
        const pitch = random(0.96, 1.07);
        chirp(1340 * pitch, 1820 * pitch, 0.068, 0.17 * level);
        chirp(1990 * pitch, 1994 * pitch, 0.22, 0.14 * level, 0.046);
        chirp(4810 * pitch, 4770 * pitch, 0.2, 0.048 * level, 0.047);
        break;
      }
      case 'fever':
        impact(1.2);
        hiss(320, 4600, 1.13, 0.54, 0, 0.39);
        hiss(160, 960, 1.12, 0.48, 0.32, 0.71, 0.38);
        hiss(960, 230, 1.16, 0.41, 1.19, 0.64, 0.38);
        chirp(90, 1260, 0.88, 0.21, 0, 'triangle', 0.34);
        cat(0.81, now < cooldown.get('meow') ? 0.47 : 0.18);
        sparkle(12);
        break;
      case 'ring':
        for (let n = 0; n < 2; n++) {
          for (let j = 0; j < 7; j++){
            const delay = n * .25 + j * .023
            chirp(830, 808, .041, .12, delay, 'square')
            chirp(1080, 1074, .052, .13, delay, 'triangle')
          }
        }
        break;
      case 'hurt':
        impact(0.78);
        whoosh();
        chirp(330, 82, 0.34, 0.19, 0, 'sawtooth');
        cat(1.4, 0.025);
        break;
      case 'land':
        impact(0.92);
        hiss(810, 190, 0.57, 0.44, 0.09);
        cat(0.68, 0.18);
        chirp(290, 42, 0.72, 0.23, 0.22, 'triangle', 0.09);
        break;
      case 'win':
        impact(0.78);
        sparkle(20);
        cat(0.97, 0.1);
        cat(1.28, 0.48);
        hiss(700, 5300, 1.18, 0.3, 0, 0.32);
        break;
      case 'meow':
        cat(random(0.89, 1.22), 0);
        break;
    }
  }
  globalThis.SFX = { init, play, music, mute, pause, stream, cutCharge };
})();
