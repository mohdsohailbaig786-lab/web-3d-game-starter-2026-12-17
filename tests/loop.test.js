'use strict';
var u = require('./util');
var L = require('../js/loop.js');

function makeLoop() {
  var counts = { updates: 0, renders: 0, alphas: [] };
  var loop = L.create({
    update: function () { counts.updates++; },
    render: function (alpha) { counts.renders++; counts.alphas.push(alpha); },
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

u.test('a long pause is capped, so the game never jumps far ahead', function () {
  var m = makeLoop();
  m.loop.frame(0);
  var steps = m.loop.frame(5000);
  u.ok(steps <= L.MAX_STEPS, 'steps capped, got ' + steps);
  u.eq(steps, L.MAX_STEPS, 'a big gap uses the step cap');
});

u.test('the step count per frame is always at most 8', function () {
  var m = makeLoop();
  m.loop.frame(0);
  for (var t = 100; t <= 3000; t += 100) {
    var s = m.loop.frame(t);
    u.ok(s <= L.MAX_STEPS, 'within cap');
  }
});

u.test('render gets a value between 0 and 1', function () {
  var m = makeLoop();
  m.loop.frame(0);
  m.loop.frame(20);
  var a = m.counts.alphas[m.counts.alphas.length - 1];
  u.ok(a >= 0 && a < 1, 'alpha in range, got ' + a);
});

u.test('start and stop control the running flag', function () {
  var m = makeLoop();
  u.eq(m.loop.isRunning(), false);
  m.loop.start();
  u.eq(m.loop.isRunning(), true);
  m.loop.stop();
  u.eq(m.loop.isRunning(), false);
});
