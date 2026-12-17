'use strict';
// Sound made in code with WebAudio. No sound files. The browser blocks sound until the player
// taps or presses a key, so the context is created and resumed inside that first gesture.
var G3Audio = (function () {
  var ctx = null;
  var enabled = true;

  function Ctor() {
    if (typeof window === 'undefined') return null;
    return window.AudioContext || window.webkitAudioContext || null;
  }

  // Call from a user gesture (tap, click or key). Returns true when sound can play.
  function unlock() {
    try {
      if (!ctx) {
        var C = Ctor();
        if (!C) return false;
        ctx = new C();
      }
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  function setEnabled(on) {
    enabled = !!on;
  }

  function tone(freq, dur, type, vol, delay) {
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function sweep(from, to, dur) {
    var t0 = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.linearRampToValueAtTime(to, t0 + dur);
    gain.gain.setValueAtTime(0.06, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Plays a named sound: 'start', 'jump', 'land', 'lane', 'coin' or 'crash'. Silent when off or locked.
  function play(name) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    try {
      switch (name) {
        case 'start':
          tone(523, 0.1, 'triangle', 0.05, 0);
          tone(784, 0.12, 'triangle', 0.05, 0.1);
          break;
        case 'jump': sweep(220, 520, 0.12); break;
        case 'land': tone(110, 0.09, 'sine', 0.06, 0); break;
        case 'lane': tone(440, 0.03, 'sine', 0.02, 0); break;
        case 'coin':
          tone(988, 0.06, 'square', 0.035, 0);
          tone(1319, 0.08, 'square', 0.035, 0.06);
          break;
        case 'crash':
          tone(140, 0.4, 'sawtooth', 0.08, 0);
          tone(90, 0.5, 'square', 0.05, 0.05);
          break;
        default: break;
      }
    } catch (e) {
      // Sound is a bonus. A failure here must never stop the game.
    }
  }

  function suspend() {
    try { if (ctx && ctx.suspend) ctx.suspend(); } catch (e) { /* ignore */ }
  }

  function resume() {
    try { if (ctx && ctx.resume) ctx.resume(); } catch (e) { /* ignore */ }
  }

  return { unlock: unlock, setEnabled: setEnabled, play: play, suspend: suspend, resume: resume };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Audio;
if (typeof window !== 'undefined') window.G3Audio = G3Audio;
