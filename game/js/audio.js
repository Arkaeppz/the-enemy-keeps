/* audio.js — tiny WebAudio synth. No assets, no network. Mutable (M). */
'use strict';
window.EK = window.EK || {};
EK.audio = (function () {
  var ctx = null, muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted || !ensure()) return;
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, delay) {
    if (muted || !ensure()) return;
    var t = ctx.currentTime + (delay || 0);
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 900;
    var g = ctx.createGain(); g.gain.value = vol || 0.15;
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(t);
  }
  return {
    unlock: function () { ensure(); },
    toggle: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    play: function (name) {
      if (muted) return;
      switch (name) {
        case 'card': noise(0.09, 0.10, 2400); tone(520, 0.07, 'triangle', 0.05, 760); break;
        case 'hit': noise(0.14, 0.22, 500); tone(150, 0.16, 'square', 0.10, 60); break;
        case 'big': noise(0.3, 0.3, 320); tone(90, 0.34, 'square', 0.16, 40); break;
        case 'hurt': tone(220, 0.2, 'sawtooth', 0.10, 90); noise(0.12, 0.14, 700); break;
        case 'block': tone(340, 0.12, 'triangle', 0.10, 240); noise(0.06, 0.06, 1600); break;
        case 'poison': tone(680, 0.3, 'sine', 0.07, 240); noise(0.22, 0.05, 3000); break;
        case 'trap': tone(880, 0.1, 'square', 0.06, 1320); noise(0.08, 0.12, 2000, 0.05); break;
        case 'grudge': tone(196, 0.4, 'triangle', 0.12, 147); tone(294, 0.4, 'triangle', 0.07, 220, 0.08); break;
        case 'shred': noise(0.28, 0.16, 3400); break;
        case 'gold': tone(1180, 0.09, 'sine', 0.08); tone(1560, 0.14, 'sine', 0.08, null, 0.07); break;
        case 'heal': tone(523, 0.22, 'sine', 0.08); tone(784, 0.3, 'sine', 0.08, null, 0.1); break;
        case 'die': tone(330, 0.5, 'sawtooth', 0.09, 55); noise(0.4, 0.12, 400); break;
        case 'win': [523,659,784,1046].forEach(function (f, i) { tone(f, 0.32, 'triangle', 0.1, null, i * 0.13); }); break;
        case 'lose': [392,330,262,196].forEach(function (f, i) { tone(f, 0.4, 'triangle', 0.1, null, i * 0.17); }); break;
        case 'click': tone(700, 0.05, 'triangle', 0.05); break;
        case 'turn': tone(440, 0.1, 'triangle', 0.06, 554); break;
      }
    }
  };
})();
