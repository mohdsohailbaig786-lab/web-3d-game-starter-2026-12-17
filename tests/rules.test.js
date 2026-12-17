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
