'use strict';
// Keyboard and touch input. The game asks for "intents" once per frame (take()), and each intent is
// true only once per press, so one tap never counts twice. jumpHeld() tells if jump is still held
// (used for the variable jump height).
// Keys: Left or A, Right or D, Space or Up or W (jump), P or Escape (pause), R (restart), Enter (start).
// Touch: drag inside the lower-left area to steer (sideways) or flick up to jump. A tap anywhere else
// on the game area jumps, and holding the finger down holds the jump.
// Sensitivity (Settings) and a small deadzone decide how far a drag must go.
var G3Input = (function () {
  var CFG = typeof G3Config !== 'undefined' ? G3Config : require('./config.js');
  var I = CFG.input;
  var KEY_MAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
    KeyP: 'pause', Escape: 'pause',
    KeyR: 'restart',
    Enter: 'start'
  };
  var NAMES = ['left', 'right', 'jump', 'pause', 'restart', 'start'];

  function blank() {
    return { left: false, right: false, jump: false, pause: false, restart: false, start: false };
  }

  // Drag distance after the deadzone is taken off, so small jitter at the start is ignored.
  function afterDeadzone(v) {
    var a = Math.abs(v);
    if (a <= I.DEADZONE_PX) return 0;
    return v > 0 ? v - I.DEADZONE_PX : v + I.DEADZONE_PX;
  }

  // canvas: the game element. options: { onGesture(), onJoystick(info or null) }
  function create(canvas, options) {
    var opts = options || {};
    var pending = blank();
    var out = blank();          // the same object is handed back on every take(), so nothing is made per frame
    var joy = null;
    var latch = { left: false, right: false, jump: false };
    var sens = I.SENSITIVITY[I.DEFAULT_SENSITIVITY] || 1;
    var keyHeld = false;
    var touchHeld = false;
    var touchId = null;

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
      if (name === 'jump') keyHeld = true;
      if (e.repeat) return;
      queue(name);
    }

    function onKeyUp(e) {
      if (KEY_MAP[e.code] === 'jump') keyHeld = false;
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
        touchId = e.pointerId;
        touchHeld = true;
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
      var steer = I.STEER_PX / sens;
      var flick = I.FLICK_PX / sens;
      var ax = afterDeadzone(dx);

      if (ax < -steer) { if (!latch.left) { queue('left'); latch.left = true; } }
      else if (ax > -steer / 2) latch.left = false;

      if (ax > steer) { if (!latch.right) { queue('right'); latch.right = true; } }
      else if (ax < steer / 2) latch.right = false;

      if (dy < -flick) { if (!latch.jump) { queue('jump'); latch.jump = true; } }
      else if (dy > -flick / 2) latch.jump = false;

      emitJoy();
    }

    function onPointerUp(e) {
      if (touchId !== null && e.pointerId === touchId) { touchId = null; touchHeld = false; }
      if (!joy || e.pointerId !== joy.id) return;
      joy = null;
      emitJoy();
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    return {
      // Returns the intents queued since the last call, and clears them. The object is reused.
      take: function () {
        for (var i = 0; i < NAMES.length; i++) {
          var n = NAMES[i];
          out[n] = pending[n];
          pending[n] = false;
        }
        return out;
      },
      // True while the jump key or the touch is held down.
      jumpHeld: function () { return keyHeld || touchHeld; },
      // Lets the buttons on the page also queue an intent.
      press: function (name) { queue(name); },
      // Settings: 'relaxed', 'normal' or 'sensitive'. Unknown names keep normal.
      setSensitivity: function (name) { sens = I.SENSITIVITY[name] || I.SENSITIVITY[I.DEFAULT_SENSITIVITY] || 1; },
      destroy: function () {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
      }
    };
  }

  return { KEY_MAP: KEY_MAP, blank: blank, create: create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Input;
if (typeof window !== 'undefined') window.G3Input = G3Input;
