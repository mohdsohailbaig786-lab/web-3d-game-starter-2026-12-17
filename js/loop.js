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

  // Blends from a to b by alpha (0 is a, 1 is b). Alpha is clamped, so a late frame never overshoots.
  function mix(a, b, alpha) {
    var t = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha;
    return a + (b - a) * t;
  }

  // Quality governor: reports true once frames have been slow for `seconds` in a row while the run is going.
  // Any fast frame (or a paused or finished run) starts the count again, so one hitch never drops the quality.
  function Governor(seconds, slowFrame) {
    this.seconds = seconds;
    this.slowFrame = slowFrame;
    this.slowFor = 0;
  }
  // dt: smoothed frame time in seconds. active: true while the run is going. Returns true when the quality should drop.
  Governor.prototype.feed = function (dt, active) {
    if (!active || !(dt > this.slowFrame)) {
      this.slowFor = 0;
      return false;
    }
    this.slowFor += dt;
    if (this.slowFor < this.seconds) return false;
    this.slowFor = 0;
    return true;
  };

  function governor() {
    return new Governor(L.SLOW_SECONDS, L.SLOW_FRAME);
  }

  return {
    STEP: STEP, DROP_GAP: DROP_GAP, MAX_STEPS: MAX_STEPS, create: create,
    mix: mix, Governor: Governor, governor: governor
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Loop;
if (typeof window !== 'undefined') window.G3Loop = G3Loop;
