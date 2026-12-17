'use strict';
// Fixed-timestep loop. The game always advances in equal steps of 1/60 s, so the game plays
// the same on a fast laptop and a slow phone. Rendering runs once per frame.
var G3Loop = (function () {
  var STEP = 1 / 60;
  var MAX_FRAME = 0.25;     // a long pause (tab hidden, slow frame) counts as at most 0.25 s
  var MAX_STEPS = 8;        // at most 8 steps per frame, so a slow phone cannot spiral

  // opts: { update(dt), render(alpha), raf(fn), caf(id) }
  function create(opts) {
    var acc = 0;
    var last = null;
    var running = false;
    var handle = null;

    function frame(now) {
      if (last === null) last = now;
      var elapsed = Math.min(MAX_FRAME, Math.max(0, (now - last) / 1000));
      last = now;
      acc += elapsed;

      var steps = 0;
      while (acc >= STEP && steps < MAX_STEPS) {
        opts.update(STEP);
        acc -= STEP;
        steps++;
      }
      if (steps === MAX_STEPS) acc = 0;
      opts.render(acc / STEP);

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
      isRunning: function () { return running; }
    };
  }

  return { STEP: STEP, MAX_FRAME: MAX_FRAME, MAX_STEPS: MAX_STEPS, create: create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Loop;
if (typeof window !== 'undefined') window.G3Loop = G3Loop;
