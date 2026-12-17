'use strict';
// Camera rig: sits behind and above the ball and follows it with a damped ease (the same on any frame rate).
// Extras: a slight look-ahead, field of view that widens with speed, a gentle bank on sideways moves,
// and a shake on a crash. Less motion turns off the shake and the bank and makes the follow settle faster.
// The numbers come from js/config.js (G3Config.camera).
var G3Camera = (function () {
  var CFG = typeof G3Config !== 'undefined' ? G3Config : require('./config.js');
  var K = CFG.camera;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function Rig(camera) {
    this.camera = camera;
    this.x = 0;
    this.y = K.HEIGHT;
    this.z = K.BACK;
    this.primed = false;
    this.baseFov = K.FOV_BASE;
    this.fov = K.FOV_BASE;
    this.roll = 0;
    this.shakeAmt = 0;
    this.shakePhase = 0;
  }

  // target: { x, y, z } of the ball. dt: smoothed frame time in seconds.
  // speed: units per second. lateral: sideways speed. speedShare: 0 to 1 of top speed.
  Rig.prototype.update = function (target, dt, reduce, speed, lateral, speedShare) {
    var wantX = target.x * K.SIDE;
    var wantY = target.y + K.HEIGHT;
    var wantZ = target.z + K.BACK;
    if (!this.primed) {
      this.x = wantX; this.y = wantY; this.z = wantZ;
      this.primed = true;
    }
    var k = G3Physics.damp(reduce ? K.FOLLOW_REDUCED : K.FOLLOW, dt);
    this.x += (wantX - this.x) * k;
    this.y += (wantY - this.y) * k;
    this.z += (wantZ - this.z) * k;

    // Bank: a slight roll into the sideways move. Off with less motion.
    var rollWant = reduce ? 0 : clamp(-(lateral || 0) * K.BANK, -K.BANK_MAX, K.BANK_MAX);
    this.roll += (rollWant - this.roll) * G3Physics.damp(5, dt);

    // Shake: only when less motion is off (the rig is told so by shake()).
    var ox = 0;
    var oy = 0;
    if (this.shakeAmt > 0.001) {
      this.shakePhase += dt * 60;
      this.shakeAmt *= Math.exp(-K.SHAKE_DECAY * dt);
      ox = Math.sin(this.shakePhase * 1.7) * this.shakeAmt;
      oy = Math.cos(this.shakePhase * 2.3) * this.shakeAmt * 0.6;
    } else {
      this.shakeAmt = 0;
    }

    this.camera.position.set(this.x + ox, this.y + oy, this.z);

    // Field of view widens a little at top speed. Only touch the projection when it really changes.
    var wantFov = this.baseFov + (reduce ? 0 : K.FOV_WIDEN * clamp(speedShare || 0, 0, 1));
    if (Math.abs(wantFov - this.fov) > 0.01) {
      this.fov = wantFov;
      this.camera.fov = wantFov;
      this.camera.updateProjectionMatrix();
    }

    this.camera.up.set(Math.sin(this.roll), Math.cos(this.roll), 0);
    var lookZ = target.z - 6 - (speed || 0) * K.LOOK_AHEAD;
    this.camera.lookAt(target.x * 0.3, target.y * 0.6 + 0.5, lookZ);
  };

  // A crash shake. Does nothing when less motion is on.
  Rig.prototype.shake = function (amount, reduce) {
    if (reduce) return;
    this.shakeAmt = Math.max(this.shakeAmt, amount);
  };

  // Narrow screens (portrait phones) get a wider field of view so the track fits.
  Rig.prototype.setAspect = function (width, height) {
    var aspect = width / Math.max(1, height);
    this.baseFov = aspect < 0.8 ? K.FOV_NARROW : K.FOV_BASE;
    this.fov = this.baseFov;
    this.camera.aspect = aspect;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  };

  return { Rig: Rig };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Camera;
if (typeof window !== 'undefined') window.G3Camera = G3Camera;
