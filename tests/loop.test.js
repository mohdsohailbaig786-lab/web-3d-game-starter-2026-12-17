'use strict';
var u = require('./util');
var L = require('../js/loop.js');
var P = require('../js/physics.js');

function makeLoop() {
  var counts = { updates: 0, renders: 0, alphas: [], dts: [] };
  var loop = L.create({
    update: function () { counts.updates++; },
    render: function (alpha, dt) { counts.renders++; counts.alphas.push(alpha); counts.dts.push(dt); },
    raf: function () { return 7; },
    caf: function () {}
  });
  return { loop: loop, counts: counts };
}

u.test('a 1/60 second frame gives one fixed step', function () {
  var m = makeLoop();
  m.loop.frame(0);
  var steps = m.loop.frame(1000 / 60);
  u.eq(steps, 1);
  u.eq(m.counts.updates, 1);
});

u.test('a long gap (tab switch) is dropped, so the game does not jump ahead', function () {
  var m = makeLoop();
  m.loop.frame(0);
  var steps = m.loop.frame(5000);
  u.eq(steps, 0, 'no catch-up steps after a 5 second gap');
  u.eq(m.counts.updates, 0);
  var next = m.loop.frame(5000 + 1000 / 60);
  u.eq(next, 1, 'normal play carries on after the gap');
});

u.test('a short hiccup is played back, but never more than the step cap', function () {
  var m = makeLoop();
  m.loop.frame(0);
  var steps = m.loop.frame(200);
  u.ok(steps > 0 && steps <= L.MAX_STEPS, 'a 0.2 second hiccup gives steps within the cap, got ' + steps);
});

u.test('the step count per frame is always at most the cap', function () {
  var m = makeLoop();
  m.loop.frame(0);
  for (var t = 100; t <= 3000; t += 100) {
    var s = m.loop.frame(t);
    u.ok(s <= L.MAX_STEPS, 'within cap');
  }
});

u.test('render gets an alpha between 0 and 1 for interpolation', function () {
  var m = makeLoop();
  m.loop.frame(0);
  m.loop.frame(20);
  var a = m.counts.alphas[m.counts.alphas.length - 1];
  u.ok(a >= 0 && a < 1, 'alpha in range, got ' + a);
});

u.test('the smoothed frame time moves slowly toward new frame times', function () {
  var m = makeLoop();
  m.loop.frame(0);
  for (var i = 1; i <= 30; i++) m.loop.frame(i * 1000 / 60);
  var before = m.loop.frameTimes().smooth;
  m.loop.frame(30 * 1000 / 60 + 50);          // one slow frame of 50 ms
  var after = m.loop.frameTimes().smooth;
  u.ok(after > before, 'the slow frame raises the smoothed time');
  u.ok(after - before < 0.02, 'but only a little (smoothing), got ' + (after - before));
});

u.test('interpolation blend: halfway between two steps gives the middle value', function () {
  // The drawing blends from the last step to the current one with alpha (0 to 1).
  u.eq(P.lerp(10, 20, 0), 10);
  u.eq(P.lerp(10, 20, 0.5), 15);
  u.eq(P.lerp(10, 20, 1), 20);
});

u.test('start and stop control the running flag', function () {
  var m = makeLoop();
  u.eq(m.loop.isRunning(), false);
  m.loop.start();
  u.eq(m.loop.isRunning(), true);
  m.loop.stop();
  u.eq(m.loop.isRunning(), false);
});
