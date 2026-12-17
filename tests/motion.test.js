'use strict';
// Tests for the smooth-movement pieces: the lane spring, the speed ramp, jump buffering and coyote time,
// the drawing blend, the frame-gap clamp, the quality governor and the lower-quality step.
var u = require('./util');
var R = u.loadGame();
var P = require('../js/physics.js');
var L = require('../js/loop.js');
var S = require('../js/save.js');
var CFG = require('../js/config.js');
var C = R.C;

var none = function () { return ['empty', 'empty', 'empty']; };
var STEP = 1 / 60;

// Runs one logic step and returns the events it made (a copy, so the caller keeps them).
function stepEvents(s, intents) {
  s.events.length = 0;
  R.step(s, intents || {}, STEP, none);
  return s.events.slice();
}

// A running game on flat ground, in the middle lane.
function running() {
  var s = R.newState(3);
  R.start(s);
  return s;
}

// ---- smoothing: lane spring and damping ----

u.test('the lane spring settles without overshoot or wobble', function () {
  var o = { x: 0, v: 0 };
  var x = 10, v = 0, prev = 10;
  for (var i = 0; i < 180; i++) {
    P.critSpring(x, v, 0, C.LANE_OMEGA, STEP, o);
    x = o.x; v = o.v;
    u.ok(x <= prev + 1e-12, 'never moves away from the lane, step ' + i);
    u.ok(x >= -1e-9, 'never passes the lane, step ' + i + ' got ' + x);
    prev = x;
  }
  u.ok(Math.abs(x) < 0.01, 'settled on the lane after 3 seconds, got ' + x);
});

u.test('the lane spring gives the same result for one long step or two short ones', function () {
  var a = P.critSpring(10, 0, 0, C.LANE_OMEGA, 1 / 30, { x: 0, v: 0 });
  var m = P.critSpring(10, 0, 0, C.LANE_OMEGA, 1 / 60, { x: 0, v: 0 });
  var b = P.critSpring(m.x, m.v, 0, C.LANE_OMEGA, 1 / 60, { x: 0, v: 0 });
  u.near(a.x, b.x, 1e-9, 'position matches');
  u.near(a.v, b.v, 1e-9, 'speed matches');
});

u.test('damp gives 0 for no time, and approaches 1 for long time', function () {
  u.eq(P.damp(7, 0), 0);
  u.ok(P.damp(7, 1 / 60) > 0 && P.damp(7, 1 / 60) < 1, 'a share between 0 and 1 for one frame');
  u.ok(P.damp(7, 10) > 0.999, 'nearly all the way after 10 seconds');
});

// ---- acceleration: the speed ramp ----

u.test('speed changes by at most the ramp limit each step', function () {
  var s = running();
  var limit = C.SPEED_ACCEL * STEP + 1e-9;
  for (var i = 0; i < 600; i++) {
    var before = s.speed;
    R.step(s, {}, STEP, none);
    u.ok(Math.abs(s.speed - before) <= limit, 'step ' + i + ' changed speed by ' + (s.speed - before));
  }
});

u.test('speed never goes past the top speed', function () {
  var s = running();
  for (var i = 0; i < 3000; i++) R.step(s, {}, STEP, none);
  u.ok(s.speed <= C.MAX_SPEED + 1e-9, 'speed capped, got ' + s.speed);
});

// ---- input buffering and coyote time ----

u.test('a jump pressed just before landing jumps once the ball lands', function () {
  var s = running();
  s.body.y = C.BALL_R + 0.05;
  s.body.vy = -1;
  s.body.grounded = false;
  s.coyote = 0;
  var first = stepEvents(s, { jump: true });
  u.ok(first.indexOf('jump') < 0, 'no jump while still in the air');
  var seen = first.slice();
  for (var i = 0; i < 6; i++) seen = seen.concat(stepEvents(s, {}));
  var land = seen.indexOf('land');
  var jump = seen.indexOf('jump');
  u.ok(land >= 0, 'the ball landed');
  u.ok(jump > land, 'the buffered press jumped after landing');
  u.eq(seen.filter(function (e) { return e === 'jump'; }).length, 1, 'only one jump');
});

u.test('a jump pressed too early (longer than the buffer) does nothing', function () {
  var s = running();
  s.body.y = C.BALL_R + 3;
  s.body.vy = 0;
  s.body.grounded = false;
  s.coyote = 0;
  var seen = stepEvents(s, { jump: true });
  for (var i = 0; i < 60; i++) seen = seen.concat(stepEvents(s, {}));
  u.ok(seen.indexOf('land') >= 0, 'the ball landed');
  u.ok(seen.indexOf('jump') < 0, 'the old press expired, so no jump on landing');
});

u.test('coyote time: a jump still works just after walking off a ledge', function () {
  var s = running();
  stepEvents(s, {});                       // on the ground: the coyote window is full
  u.near(s.coyote, C.COYOTE_TIME, 1e-9, 'window full on the ground');
  s.body.grounded = false;                 // walks off the edge
  s.body.vy = 0;
  s.body.y = C.BALL_R + 0.5;
  s.y = s.body.y;
  var ev = stepEvents(s, { jump: true });
  u.ok(ev.indexOf('jump') >= 0, 'jump works inside the coyote window');
});

u.test('coyote time: a jump after the window has run out does nothing', function () {
  var s = running();
  stepEvents(s, {});
  s.body.grounded = false;
  s.body.vy = 0;
  s.body.y = C.BALL_R + 0.5;
  s.y = s.body.y;
  var seen = [];
  for (var i = 0; i < 12; i++) seen = seen.concat(stepEvents(s, {}));   // about 0.2 seconds, past the 0.1 window
  u.eq(s.coyote, 0, 'window has run out');
  seen = seen.concat(stepEvents(s, { jump: true }));
  u.ok(seen.indexOf('jump') < 0, 'no jump after the window');
});

// ---- drawing blend and frame-gap clamp ----

u.test('the drawing blend stays between the two values it joins', function () {
  u.eq(L.mix(0, 10, -1), 0, 'below 0 gives the start');
  u.eq(L.mix(0, 10, 2), 10, 'above 1 gives the end');
  u.eq(L.mix(0, 10, 0.25), 2.5, 'a quarter of the way');
});

function makeLoop() {
  var counts = { updates: 0, alphas: [] };
  var loop = L.create({
    update: function () { counts.updates++; },
    render: function (alpha) { counts.alphas.push(alpha); },
    raf: function () { return 1; },
    caf: function () {}
  });
  return { loop: loop, counts: counts };
}

u.test('a frame gap longer than the drop limit does not move the smoothed time', function () {
  var m = makeLoop();
  m.loop.frame(0);
  for (var i = 1; i <= 30; i++) m.loop.frame(i * 1000 / 60);
  var before = m.loop.frameTimes().smooth;
  m.loop.frame(30 * 1000 / 60 + 5000);     // a 5 second gap
  u.eq(m.loop.frameTimes().smooth, before, 'the gap is ignored by the smoothing');
  u.near(m.loop.frameTimes().raw, STEP, 1e-9, 'the raw frame time is reset to one step');
  var a = m.counts.alphas[m.counts.alphas.length - 1];
  u.ok(a >= 0 && a < 1, 'the blend amount is still in range after a gap');
});

// ---- quality governor and lower-quality step ----

u.test('the governor drops the quality only after slow frames last for the set time', function () {
  var g = new L.Governor(3, 1 / 40);
  for (var i = 0; i < 5; i++) u.eq(g.feed(0.5, true), false, 'still counting ' + i);
  u.eq(g.feed(0.5, true), true, 'third second of slow frames drops the quality');
  u.eq(g.feed(0.5, true), false, 'the count starts again after a drop');
});

u.test('a fast frame or a paused run starts the governor count again', function () {
  var g = new L.Governor(3, 1 / 40);
  for (var i = 0; i < 5; i++) g.feed(0.5, true);
  u.eq(g.feed(STEP, true), false, 'one fast frame resets');
  u.eq(g.feed(0.5, false), false, 'a paused run resets');
  for (var j = 0; j < 5; j++) u.eq(g.feed(0.5, true), false, 'counting again ' + j);
});

u.test('the governor reads its limits from the tuning object', function () {
  var g = L.governor();
  u.eq(g.seconds, CFG.loop.SLOW_SECONDS);
  u.eq(g.slowFrame, CFG.loop.SLOW_FRAME);
});

u.test('lowering the quality steps down one level and stops at low', function () {
  u.eq(S.lowerQuality('high'), 'medium');
  u.eq(S.lowerQuality('medium'), 'low');
  u.eq(S.lowerQuality('low'), 'low');
});
