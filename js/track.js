'use strict';
// Procedural track: an endless run of rows. Each row has three lanes, and each lane is
// 'empty', 'coin' or 'block'. A row is a pure function of (seed, index), so the same seed
// always gives the same track, and no track data is stored in a file.
var G3Track = (function () {
  var ROW_SPACING = 6;   // world units between rows
  var LANE_WIDTH = 2;    // world units between lane centres
  var SAFE_ROWS = 6;     // the first rows are always empty, so the start is calm
  var MAX_BLOCKS = 2;    // never three blocks in one row, so one lane is always free

  // Small seeded generator (mulberry32). Returns a function that gives numbers in [0, 1).
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Mixes the seed with the row index so neighbouring rows look unrelated.
  function mix(seed, index) {
    return ((seed >>> 0) ^ Math.imul(index + 1, 0x9E3779B1)) >>> 0;
  }

  // Row z position. Row 0 is at z = 0 and the ball runs toward negative z.
  function rowZ(index) {
    return -index * ROW_SPACING;
  }

  // Cells for one row: array of three strings, lane 0 is the left lane.
  function rowAt(seed, index) {
    var cells = ['empty', 'empty', 'empty'];
    if (index < SAFE_ROWS) return cells;
    var rand = rng(mix(seed, index));
    var roll = rand();
    var blocks = roll < 0.3 ? 1 : roll < 0.38 ? MAX_BLOCKS : 0;
    var order = [0, 1, 2];
    for (var i = order.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = order[i]; order[i] = order[j]; order[j] = tmp;
    }
    for (var k = 0; k < blocks; k++) cells[order[k]] = 'block';
    for (var lane = 0; lane < 3; lane++) {
      if (cells[lane] === 'empty' && rand() < 0.5) cells[lane] = 'coin';
    }
    return cells;
  }

  return {
    ROW_SPACING: ROW_SPACING,
    LANE_WIDTH: LANE_WIDTH,
    SAFE_ROWS: SAFE_ROWS,
    MAX_BLOCKS: MAX_BLOCKS,
    rng: rng,
    rowZ: rowZ,
    rowAt: rowAt
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Track;
if (typeof window !== 'undefined') window.G3Track = G3Track;
