/* audio.js — WebAudio bleeps. One job: sound with zero external files. */
(function (g) {
  "use strict";
  var EK = g.EK = g.EK || {};
  var ctx = null;
  function ac() {
    if (!ctx) {
      var AC = g.AudioContext || g.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), gn = a.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
    gn.gain.setValueAtTime(vol || 0.12, a.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(gn); gn.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur);
  }
  EK.sfx = {
    play: function () { tone(520, 0.12, "triangle", 0.1, 760); },
    kept: function () { tone(196, 0.28, "sawtooth", 0.05, 130); },
    hit: function () { tone(160, 0.16, "square", 0.1, 70); },
    block: function () { tone(330, 0.14, "sine", 0.12, 440); },
    heal: function () { tone(523, 0.2, "sine", 0.1, 784); },
    coin: function () { tone(988, 0.1, "square", 0.06); setTimeout(function () { tone(1319, 0.16, "square", 0.06); }, 70); },
    turn: function () { tone(392, 0.14, "triangle", 0.1, 523); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { tone(f, 0.28, "triangle", 0.12); }, i * 130); }); },
    lose: function () { [392, 330, 262, 196].forEach(function (f, i) { setTimeout(function () { tone(f, 0.34, "triangle", 0.12); }, i * 170); }); }
  };
})(typeof window !== "undefined" ? window : globalThis);
