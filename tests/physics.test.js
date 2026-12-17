'use strict';
var u = require('./util');
var P = require('../js/physics.js');

u.test('clamp keeps a value inside the range', function () {
  u.eq(P.clamp(5, 0, 3), 3);
  u.eq(P.clamp(-2, 0, 3), 0);
  u.eq(P.clamp(1.5, 0, 3), 1.5);
});

u.test('approach moves toward the target and never overshoots', function () {
  u.eq(P.approach(0, 2, 0.5), 0.5);
  u.eq(P.approach(1.8, 2, 0.5), 2);
  u.eq(P.approach(2, 0, 0.5), 1.5);
  u.eq(P.approach(2, 2, 0.5), 2);
});

u.test('integrate falls under gravity and lands on the floor', function () {
  var body = { y: 3, vy: 0, grounded: false };
  for (var i = 0; i < 600; i++) P.integrate(body, 1 / 60, -22, 0.4);
  u.eq(body.y, 0.4, 'lands on the floor height');
  u.eq(body.grounded, true);
  u.ok(body.vy === 0, 'speed is cleared on landing');
});

u.test('tryJump starts only from the ground', function () {
  var body = { y: 0.4, vy: 0, grounded: true };
  u.eq(P.tryJump(body, 9.5), true);
  u.eq(body.vy, 9.5);
  u.eq(P.tryJump(body, 9.5), false, 'no second jump in the air');
});

u.test('a jump reaches about two units high', function () {
  var body = { y: 0.4, vy: 0, grounded: true };
  P.tryJump(body, 9.5);
  var top = body.y;
  for (var i = 0; i < 120; i++) {
    P.integrate(body, 1 / 60, -22, 0.4);
    if (body.y > top) top = body.y;
  }
  u.ok(top - 0.4 > 1.9 && top - 0.4 < 2.2, 'apex about 2.05 units above the floor, got ' + (top - 0.4));
});

u.test('boxAround builds the right bounds', function () {
  var b = P.boxAround(1, 2, 3, 0.5, 1, 2);
  u.eq(b.minX, 0.5);
  u.eq(b.maxX, 1.5);
  u.eq(b.minY, 1);
  u.eq(b.maxY, 3);
  u.eq(b.minZ, 1);
  u.eq(b.maxZ, 5);
});

u.test('aabbOverlap: overlapping boxes collide, touching faces do not', function () {
  var a = P.boxAround(0, 0, 0, 1, 1, 1);
  u.eq(P.aabbOverlap(a, P.boxAround(1.5, 0, 0, 1, 1, 1)), true);
  u.eq(P.aabbOverlap(a, P.boxAround(2, 0, 0, 1, 1, 1)), false, 'touching faces');
  u.eq(P.aabbOverlap(a, P.boxAround(0, 5, 0, 1, 1, 1)), false, 'far apart in y');
});

u.test('critical spring reaches the target without overshooting', function () {
  var x = 0, v = 0, out = { x: 0, v: 0 }, peak = 0;
  for (var i = 0; i < 120; i++) {
    P.critSpring(x, v, 2, 16, 1 / 60, out);
    x = out.x; v = out.v;
    if (x > peak) peak = x;
  }
  u.ok(peak <= 2 + 1e-9, 'no overshoot past the target, peak ' + peak);
  u.near(x, 2, 0.001, 'settled on the target');
});

u.test('critical spring starts gently: no snap in the first step', function () {
  var out = { x: 0, v: 0 };
  P.critSpring(0, 0, 2, 16, 1 / 60, out);
  u.ok(out.x > 0 && out.x < 0.5, 'moves a little per step, got ' + out.x);
});

u.test('critical spring gives the same result for two half steps and one full step', function () {
  var a = P.critSpring(0, 0, 2, 16, 1 / 60, {});
  var h = P.critSpring(0, 0, 2, 16, 1 / 120, {});
  var b = P.critSpring(h.x, h.v, 2, 16, 1 / 120, {});
  u.near(a.x, b.x, 1e-9, 'position matches');
  u.near(a.v, b.v, 1e-9, 'speed matches');
});

u.test('damp is 0 with no time, and grows toward 1 with more time', function () {
  u.eq(P.damp(7, 0), 0);
  u.ok(P.damp(7, 0.1) > 0 && P.damp(7, 0.1) < 1, 'between 0 and 1');
  u.ok(P.damp(7, 1) > P.damp(7, 0.1), 'more time closes more of the gap');
});
