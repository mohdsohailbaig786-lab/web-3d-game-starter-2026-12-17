'use strict';
// Camera rig: sits behind and above the ball and follows it with smooth easing.
// Reduced motion makes the camera settle faster and never swings wide.
var G3Camera = (function () {
  function Rig(camera) {
    this.camera = camera;
    this.x = 0;
    this.y = 3.6;
    this.z = 8.5;
    this.primed = false;
  }

  Rig.prototype.update = function (target, dt, reduce) {
    var wantX = target.x * 0.5;
    var wantY = target.y + 3.6;
    var wantZ = target.z + 8.5;
    if (!this.primed) {
      this.x = wantX; this.y = wantY; this.z = wantZ;
      this.primed = true;
    }
    var k = 1 - Math.exp(-dt * (reduce ? 14 : 7));
    this.x += (wantX - this.x) * k;
    this.y += (wantY - this.y) * k;
    this.z += (wantZ - this.z) * k;
    this.camera.position.set(this.x, this.y, this.z);
    this.camera.lookAt(target.x * 0.3, target.y * 0.6 + 0.5, target.z - 6);
  };

  // Narrow screens (portrait phones) get a wider field of view so the track fits.
  Rig.prototype.setAspect = function (width, height) {
    var aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.8 ? 72 : 60;
    this.camera.updateProjectionMatrix();
  };

  return { Rig: Rig };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Camera;
if (typeof window !== 'undefined') window.G3Camera = G3Camera;
