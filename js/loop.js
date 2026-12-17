'use strict';
// Fixed-timestep loop. The game always advances in equal steps (G3Config.loop.STEP), so the game
// plays the same on a fast laptop and a slow phone. Each frame also gives a smoothed frame time
// and the leftover share of a step (alpha), so the drawing can blend between two steps.
var G3Loop = (function () {
  var CFG = typeof G3Config !== 'undefined' ? G3Config : require('./config.js');
  var L = CFG.loop;
  var STEP = L.STEP;
  var DROP_GAP = L.DROP_GAP;    // a longer gap (tab hidden, stall) is dropped instead of played back
  var MAX_STEPS = L.MAX_STEPS;  // at most this many steps per frame, so a slow phone cannot spiral

  // opts: { update(dt), render(alpha, smoothDt), raf(fn), caf(id) }
  function create(opts) {
    var acc = 0;
    var last = null;
    var running = false;
    var handle = null;
    var smoothDt = STEP;        // smoothed real frame time, in seconds
    var rawDt = STEP;           // real time of the last frame, after the gap check

    function frame(now) {
      if (last === null) last = now;
      var gap = Math.max(0, (now - last) / 1000);
      last = now;

      if (gap > DROP_GAP) {
        // A long gap (tab switch, OS stall): forget it, so the game does not jump ahead or stall.
        acc = 0;
        rawDt = STEP;
      } else {
        rawDt = gap;
        smoothDt += (gap - smoothDt) * L.SMOOTH;
        acc += gap;
      }

      var steps = 0;
      while (acc >= STEP && steps < MAX_STEPS) {
        opts.update(STEP);
        acc -= STEP;
        steps++;
      }
      if (steps === MAX_STEPS) acc = 0;
      opts.render(acc / STEP, smoothDt);

      if (running) handle = opts.raf(frame);
      return steps;
    }

    return {
      frame: frame,
      start: function () {
        if (running) return;
        running = true;
        last = null;
        handle = opts.raf(frame);
      },
      stop: function () {
        running = false;
        if (handle !== null && opts.caf) opts.caf(handle);
        handle = null;
      },
      isRunning: function () { return running; },
      // Smoothed and last real frame times, in seconds (for the quality check and the camera).
      frameTimes: function () { return { smooth: smoothDt, raw: rawDt }; }
    };
  }

  return { STEP: STEP, DROP_GAP: DROP_GAP, MAX_STEPS: MAX_STEPS, create: create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Loop;
if (typeof window !== 'undefined') window.G3Loop = G3Loop;
