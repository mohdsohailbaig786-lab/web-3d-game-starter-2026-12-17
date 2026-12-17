'use strict';
// Small, pure physics helpers. No DOM and no THREE here, so they can be tested with Node.
// Units are world units: the ball radius is about 0.4 and one lane is 2 units wide.
var G3Physics = (function () {
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  // Moves a value toward a target by at most maxStep. Never overshoots.
  function approach(value, target, maxStep) {
    if (value < target) return Math.min(target, value + maxStep);
    if (value > target) return Math.max(target, value - maxStep);
    return value;
  }

  // One semi-implicit Euler step for a body that stands on a flat floor at groundY.
  // body: { y, vy, grounded }. gravity is negative (for example -22).
  function integrate(body, dt, gravity, groundY) {
    body.vy += gravity * dt;
    body.y += body.vy * dt;
    if (body.y <= groundY) {
      body.y = groundY;
      if (body.vy < 0) body.vy = 0;
      body.grounded = true;
    } else {
      body.grounded = false;
    }
    return body;
  }

  // A jump only starts from the ground. Returns true when the jump started.
  function tryJump(body, jumpSpeed) {
    if (!body.grounded) return false;
    body.vy = jumpSpeed;
    body.grounded = false;
    return true;
  }

  // Axis-aligned box from a centre point and half sizes.
  function boxAround(x, y, z, hx, hy, hz) {
    return { minX: x - hx, maxX: x + hx, minY: y - hy, maxY: y + hy, minZ: z - hz, maxZ: z + hz };
  }

  // True when two boxes overlap. Touching faces do not count as overlap.
  function aabbOverlap(a, b) {
    return a.minX < b.maxX && a.maxX > b.minX &&
      a.minY < b.maxY && a.maxY > b.minY &&
      a.minZ < b.maxZ && a.maxZ > b.minZ;
  }

  return {
    clamp: clamp,
    approach: approach,
    integrate: integrate,
    tryJump: tryJump,
    boxAround: boxAround,
    aabbOverlap: aabbOverlap
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Physics;
if (typeof window !== 'undefined') window.G3Physics = G3Physics;
