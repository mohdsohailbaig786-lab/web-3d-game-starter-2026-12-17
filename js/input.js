'use strict';
// Keyboard and touch input. The game asks for "intents" once per step (take()), and each
// intent is true only once per press, so one tap never counts twice.
// Keys: Left or A, Right or D, Space or Up or W (jump), P or Escape (pause), R (restart), Enter (start).
// Touch: drag inside the lower-left area to steer (sideways) or flick up to jump.
// A tap anywhere else on the game area jumps.
var G3Input = (function () {
  var KEY_MAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
    KeyP: 'pause', Escape: 'pause',
    KeyR: 'restart',
    Enter: 'start'
  };
  var STEER_PX = 24;   // sideways drag needed to change lane
  var FLICK_PX = 36;   // upward drag needed to jump

  function blank() {
    return { left: false, right: false, jump: false, pause: false, restart: false, start: false };
  }

  // canvas: the game element. options: { onGesture(), onJoystick(info or null) }
  function create(canvas, options) {
    var opts = options || {};
    var pending = blank();
    var joy = null;
    var latch = { left: false, right: false, jump: false };

    function queue(name) { pending[name] = true; }

    function gesture() { if (opts.onGesture) opts.onGesture(); }

    function emitJoy() {
      if (!opts.onJoystick) return;
      opts.onJoystick(joy ? { ox: joy.ox, oy: joy.oy, x: joy.x, y: joy.y } : null);
    }

    function onKeyDown(e) {
      gesture();
      var name = KEY_MAP[e.code];
      if (!name) return;
      // Buttons handle their own Enter and Space, so do not count those twice.
      if (e.target && e.target.tagName === 'BUTTON') return;
      if (name === 'jump' || name === 'left' || name === 'right') e.preventDefault();
      if (e.repeat) return;
      queue(name);
    }

    function localPoint(e) {
      var r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
    }

    function onPointerDown(e) {
      gesture();
      var p = localPoint(e);
      if (p.x < p.w * 0.45 && p.y > p.h * 0.3) {
        joy = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
        latch = { left: false, right: false, jump: false };
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        emitJoy();
      } else {
        queue('start');
        queue('jump');
      }
      if (e.preventDefault) e.preventDefault();
    }

    function onPointerMove(e) {
      if (!joy || e.pointerId !== joy.id) return;
      var p = localPoint(e);
      joy.x = p.x;
      joy.y = p.y;
      var dx = joy.x - joy.ox;
      var dy = joy.y - joy.oy;

      if (dx < -STEER_PX) { if (!latch.left) { queue('left'); latch.left = true; } }
      else if (dx > -STEER_PX / 2) latch.left = false;

      if (dx > STEER_PX) { if (!latch.right) { queue('right'); latch.right = true; } }
      else if (dx < STEER_PX / 2) latch.right = false;

      if (dy < -FLICK_PX) { if (!latch.jump) { queue('jump'); latch.jump = true; } }
      else if (dy > -FLICK_PX / 2) latch.jump = false;

      emitJoy();
    }

    function onPointerUp(e) {
      if (!joy || e.pointerId !== joy.id) return;
      joy = null;
      emitJoy();
    }

    window.addEventListener('keydown', onKeyDown);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    return {
      // Returns the intents queued since the last call, and clears them.
      take: function () {
        var out = pending;
        pending = blank();
        return out;
      },
      // Lets the buttons on the page also queue an intent.
      press: function (name) { queue(name); },
      destroy: function () {
        window.removeEventListener('keydown', onKeyDown);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
      }
    };
  }

  return { KEY_MAP: KEY_MAP, create: create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Input;
if (typeof window !== 'undefined') window.G3Input = G3Input;
