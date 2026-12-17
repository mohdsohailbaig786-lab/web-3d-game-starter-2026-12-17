'use strict';
var u = require('./util');
var T = require('../js/track.js');

u.test('rng gives numbers between 0 and 1, and the same seed repeats', function () {
  var a = T.rng(99);
  var b = T.rng(99);
  for (var i = 0; i < 200; i++) {
    var v = a();
    u.ok(v >= 0 && v < 1, 'in range');
    u.eq(v, b(), 'same seed, same numbers');
  }
});

u.test('the same seed gives the same row every time', function () {
  var first = T.rowAt(4242, 30);
  var again = T.rowAt(4242, 30);
  u.eq(JSON.stringify(first), JSON.stringify(again));
});

u.test('different seeds give different tracks', function () {
  var same = 0;
  for (var i = 6; i < 106; i++) {
    if (JSON.stringify(T.rowAt(1, i)) === JSON.stringify(T.rowAt(2, i))) same++;
  }
  u.ok(same < 90, 'most rows differ between seeds, same rows: ' + same);
});

u.test('the first rows are always empty so the start is calm', function () {
  for (var seed = 1; seed < 30; seed++) {
    for (var i = 0; i < T.SAFE_ROWS; i++) {
      u.eq(JSON.stringify(T.rowAt(seed, i)), JSON.stringify(['empty', 'empty', 'empty']));
    }
  }
});

u.test('every row has three lanes, and never three blocks', function () {
  var blockRows = 0;
  var coinSeen = false;
  for (var i = 0; i < 2000; i++) {
    var row = T.rowAt(777, i);
    u.eq(row.length, 3);
    var blocks = row.filter(function (c) { return c === 'block'; }).length;
    u.ok(blocks <= T.MAX_BLOCKS, 'row ' + i + ' has too many blocks');
    if (blocks > 0) blockRows++;
    if (row.indexOf('coin') >= 0) coinSeen = true;
    row.forEach(function (c) { u.ok(c === 'empty' || c === 'coin' || c === 'block', 'known cell'); });
  }
  u.ok(blockRows > 300, 'blocks appear often enough, got ' + blockRows);
  u.ok(coinSeen, 'coins appear');
});

u.test('rowZ puts rows further away along negative z', function () {
  u.eq(T.rowZ(0), 0);
  u.eq(T.rowZ(3), -18);
  u.eq(T.ROW_SPACING, 6);
});
