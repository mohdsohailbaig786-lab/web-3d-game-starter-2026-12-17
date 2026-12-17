'use strict';
var u = require('./util');
var R = u.loadGame();

// A row where only the chosen lane holds a given cell.
function rowWith(lane, cell) {
  var r = ['empty', 'empty', 'empty'];
  r[lane + 1] = cell;
  return r;
}

// Ball close to row 2 (z = -12), on the ground, in the given lane.
function nearRow2(lane) {
  var s = R.newState(1);
  R.start(s);
  s.lane = lane;
  s.x = R.laneX(lane);
  s.dist = 11.8;
  return s;
}

u.test('newState starts ready, on the ground, in the middle lane', function () {
  var s = R.newState(5);
  u.eq(s.status, 'ready');
  u.eq(s.lane, 0);
  u.eq(s.coins, 0);
  u.eq(s.seed, 5);
});

u.test('start and pause switch between the states', function () {
  var s = R.newState(1);
  R.start(s);
  u.eq(s.status, 'running');
  R.togglePause(s);
  u.eq(s.status, 'paused');
  R.togglePause(s);
  u.eq(s.status, 'running');
});

u.test('step does nothing before the game starts', function () {
  var s = R.newState(1);
  R.step(s, { right: true }, 1 / 60, function () { return ['empty', 'empty', 'empty']; });
  u.eq(s.dist, 0);
  u.eq(s.lane, 0);
});

u.test('lanes stop at the edges', function () {
  var s = R.newState(1);
  R.start(s);
  var none = function () { return ['empty', 'empty', 'empty']; };
  R.step(s, { left: true }, 1 / 60, none);
  R.step(s, { left: true }, 1 / 60, none);
  R.step(s, { left: true }, 1 / 60, none);
  u.eq(s.lane, -1, 'left edge');
  R.step(s, { right: true }, 1 / 60, none);
  R.step(s, { right: true }, 1 / 60, none);
  R.step(s, { right: true }, 1 / 60, none);
  u.eq(s.lane, 1, 'right edge');
});

u.test('the ball moves forward with speed', function () {
  var s = R.newState(1);
  R.start(s);
  var none = function () { return ['empty', 'empty', 'empty']; };
  for (var i = 0; i < 60; i++) R.step(s, {}, 1 / 60, none);
  u.ok(s.dist > 9 && s.dist < 10, 'about 9 units in one second, got ' + s.dist);
});

u.test('a block in the lane crashes a ball on the ground', function () {
  var s = nearRow2(-1);
  R.step(s, {}, 0.001, function (i) { return i === 2 ? rowWith(-1, 'block') : ['empty', 'empty', 'empty']; });
  u.eq(s.status, 'over');
  u.eq(s.events.indexOf('crash') >= 0, true);
  u.eq(s.crashRow, 2);
});

u.test('a block in another lane does not crash the ball', function () {
  var s = nearRow2(-1);
  R.step(s, {}, 0.001, function (i) { return i === 2 ? rowWith(1, 'block') : ['empty', 'empty', 'empty']; });
  u.eq(s.status, 'running');
});

u.test('a ball high in the air clears a block', function () {
  var s = nearRow2(-1);
  s.body.y = 3;
  s.body.vy = 0;
  s.body.grounded = false;
  s.y = 3;
  R.step(s, {}, 1 / 60, function (i) { return i === 2 ? rowWith(-1, 'block') : ['empty', 'empty', 'empty']; });
  u.eq(s.status, 'running', 'still running above the block');
});

u.test('a coin is counted once, and scores points', function () {
  var s = nearRow2(0);
  var coinRow = function (i) { return i === 2 ? rowWith(0, 'coin') : ['empty', 'empty', 'empty']; };
  R.step(s, {}, 0.001, coinRow);
  u.eq(s.coins, 1, 'picked up');
  R.step(s, {}, 0.001, coinRow);
  u.eq(s.coins, 1, 'not counted twice');
  u.eq(s.score, R.score(s));
  u.ok(s.score >= R.C.COIN_POINTS, 'coin points included');
});

u.test('score adds coins and half the distance', function () {
  var s = R.newState(1);
  s.coins = 3;
  s.dist = 40;
  u.eq(R.score(s), 3 * 10 + 20);
});

u.test('events are recorded for jump and lane change', function () {
  var s = R.newState(1);
  R.start(s);
  var none = function () { return ['empty', 'empty', 'empty']; };
  R.step(s, { jump: true, left: true }, 1 / 60, none);
  u.ok(s.events.indexOf('jump') >= 0, 'jump event');
  u.ok(s.events.indexOf('lane') >= 0, 'lane event');
});

function none() { return ['empty', 'empty', 'empty']; }

function runningState() {
  var s = R.newState(1);
  R.start(s);
  return s;
}

u.test('speed eases up toward its target and never jumps past the cap', function () {
  var s = runningState();
  var last = s.speed;
  var biggest = 0;
  for (var i = 0; i < 60; i++) {
    R.step(s, {}, 1 / 60, none);
    u.ok(s.speed >= last, 'speed never drops while running');
    biggest = Math.max(biggest, s.speed - last);
    last = s.speed;
  }
  u.ok(biggest <= R.C.SPEED_ACCEL / 60 + 1e-9, 'one step changes speed by at most the accel limit');
  for (var j = 0; j < 60 * 120; j++) R.step(s, {}, 1 / 60, none);
  u.ok(s.speed <= R.C.MAX_SPEED + 1e-9, 'never above the cap');
});

u.test('steering is smooth: the drawn x eases toward the lane, no snap', function () {
  var s = runningState();
  R.step(s, { right: true }, 1 / 60, none);
  u.eq(s.lane, 1, 'logical lane changed at once');
  u.ok(s.x > 0 && s.x < R.laneX(1) / 2, 'drawn x moved only part of the way in one step, got ' + s.x);
  var prev = s.x;
  for (var i = 0; i < 90; i++) {
    R.step(s, {}, 1 / 60, none);
    u.ok(s.x >= prev - 1e-9, 'moves steadily toward the lane');
    prev = s.x;
  }
  u.near(s.x, R.laneX(1), 0.01, 'settled in the lane');
});

u.test('input buffer: a jump pressed just before landing still jumps', function () {
  var s = runningState();
  s.body.y = 1.2; s.body.vy = -6; s.body.grounded = false; s.y = 1.2;
  s.coyote = 0;
  var before = s.events.length;
  // Press jump while in the air, 1 step before landing.
  R.step(s, { jump: true, jumpHeld: true }, 1 / 60, none);
  u.eq(s.events.indexOf('jump', before), -1, 'no jump in the air at first');
  u.ok(s.jumpBuffer > 0, 'the press is remembered');
  for (var i = 0; i < 30 && s.events.indexOf('jump', before) < 0; i++) R.step(s, { jumpHeld: true }, 1 / 60, none);
  u.ok(s.events.indexOf('jump', before) >= 0, 'jumped soon after landing from the buffered press');
});

u.test('input buffer runs out: an old press does not jump much later', function () {
  var s = runningState();
  s.body.y = 3; s.body.vy = 0; s.body.grounded = false; s.y = 3;
  R.step(s, { jump: true }, 1 / 60, none);
  for (var i = 0; i < 120; i++) R.step(s, {}, 1 / 60, none);
  u.eq(s.jumpBuffer, 0, 'buffer cleared by time');
});

u.test('coyote time: a jump still works just after leaving a ledge', function () {
  var s = runningState();
  R.step(s, {}, 1 / 60, none);            // on the ground, coyote is full
  s.body.grounded = false;                // walked off the edge
  s.body.vy = 0; s.body.y = 0.5;
  R.step(s, { jump: true }, 1 / 60, none);
  u.ok(s.events.indexOf('jump') >= 0, 'jump worked in the coyote window');
});

u.test('coyote time ends: a jump well after leaving the ground does not work', function () {
  var s = runningState();
  R.step(s, {}, 1 / 60, none);
  s.body.grounded = false;
  s.body.vy = 0; s.body.y = 2.5;
  for (var i = 0; i < 10; i++) R.step(s, {}, 1 / 60, none);
  s.events = [];
  R.step(s, { jump: true }, 1 / 60, none);
  u.eq(s.events.indexOf('jump'), -1, 'no jump in mid-air');
});

u.test('variable height: letting go early cuts the rise, holding keeps it', function () {
  function apexAfterRelease(releaseAfter) {
    var s = runningState();
    R.step(s, { jump: true, jumpHeld: true }, 1 / 60, none);
    var top = s.body.y;
    for (var i = 1; i < 200; i++) {
      var held = i < releaseAfter;
      R.step(s, { jumpHeld: held }, 1 / 60, none);
      if (s.body.y > top) top = s.body.y;
      if (s.body.grounded && i > 2) break;
    }
    return top - R.C.BALL_R;
  }
  var held = apexAfterRelease(10000);
  var tapped = apexAfterRelease(10);     // let go at about 1.3 units high
  u.ok(held > tapped + 0.3, 'holding is higher than an early release, held ' + held + ' tapped ' + tapped);
  u.ok(tapped >= R.C.JUMP_MIN_HEIGHT - 0.3, 'an early release still clears a block, got ' + tapped);
});

u.test('forgiving hit: a ball just grazing the top of a block does not crash', function () {
  var s = nearRow2(-1);
  s.body.y = R.C.BLOCK_H + R.C.BALL_R * 0.95;   // the bottom of the ball is just under the top edge
  s.body.grounded = false;
  s.body.vy = 0;
  s.y = s.body.y;
  R.step(s, {}, 0.001, function (i) { return i === 2 ? rowWith(-1, 'block') : none(); });
  u.eq(s.status, 'running', 'still running, the outer edge of the ball does not count');
});
