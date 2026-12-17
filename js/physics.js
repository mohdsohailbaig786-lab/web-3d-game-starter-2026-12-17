'use strict';
// Small, pure physics and smoothing helpers. No DOM and no THREE here, so they can be tested with Node.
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

  // Straight-line blend. t = 0 gives a, t = 1 gives b. t is not clamped here.
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Share of the gap to close in dt seconds with an exponential ease (frame-rate independent).
  // rate is how quick the ease is (per second). Gives 0 when dt is 0 and approaches 1 for long dt.
  function damp(rate, dt) {
    return 1 - Math.exp(-rate * dt);
  }

  // Critically damped spring: moves x toward target with no overshoot and no wobble.
  // Uses the exact formula, so the result does not depend on the step size as much as a simple spring.
  // omega sets how quick it settles (about 4 / omega seconds to close most of the gap).
  // Writes into out ({ x, v }) so no new object is made each frame. Returns out.
  function critSpring(x, v, target, omega, dt, out) {
    var o = out || { x: 0, v: 0 };
    var d = x - target;
    var e = Math.exp(-omega * dt);
    var c = v + omega * d;
    o.x = target + (d + c * dt) * e;
    o.v = (v - omega * c * dt) * e;
    return o;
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
    lerp: lerp,
    damp: damp,
    critSpring: critSpring,
    integrate: integrate,
    tryJump: tryJump,
    boxAround: boxAround,
    aabbOverlap: aabbOverlap
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Physics;
if (typeof window !== 'undefined') window.G3Physics = G3Physics;
