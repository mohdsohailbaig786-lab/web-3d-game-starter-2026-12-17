'use strict';
// Pure game rules for the demo: lanes, jumping, speed, blocks, coins and score.
// No DOM and no THREE here. The main file draws the state and plays sounds from its events.
var G3Rules = (function () {
  var P = G3Physics;
  var T = G3Track;

  var C = {
    BALL_R: 0.4,
    GRAVITY: -22,
    JUMP_SPEED: 9.5,      // jump height about 2 units, enough to clear a block
    BLOCK_H: 1.0,
    BASE_SPEED: 9,
    SPEED_GAIN: 0.1,      // extra speed per second played
    MAX_SPEED: 18,
    LANE_SLIDE: 14,       // how fast the drawn ball slides between lanes (units per second)
    CHECK_WINDOW: 1.2,    // how close the ball must be to a row's z to test it
    COIN_HEIGHT: 1.5,     // the ball can pick up a coin while it is this high or lower
    COIN_POINTS: 10
  };

  function laneX(lane) {
    return lane * T.LANE_WIDTH;
  }

  function newState(seed) {
    return {
      seed: seed >>> 0,
      status: 'ready',      // ready | running | paused | over
      t: 0,
      dist: 0,
      speed: C.BASE_SPEED,
      lane: 0,              // logical lane -1, 0 or 1
      x: 0,                 // drawn x, slides toward the lane
      y: C.BALL_R,
      body: { y: C.BALL_R, vy: 0, grounded: true },
      coins: 0,
      score: 0,
      collected: {},
      events: [],           // 'jump', 'lane', 'coin', 'crash', drained by the main file
      crashRow: -1
    };
  }

  function score(state) {
    return state.coins * C.COIN_POINTS + Math.floor(state.dist / 2);
  }

  function start(state) {
    if (state.status === 'ready') state.status = 'running';
    return state;
  }

  // Running and paused switch places. Other states are left alone.
  function togglePause(state) {
    if (state.status === 'running') state.status = 'paused';
    else if (state.status === 'paused') state.status = 'running';
    return state;
  }

  function checkRow(state, getRow) {
    // The row that is closest to the ball. Rows are 6 units apart, so only this one can matter.
    var row = Math.round(state.dist / T.ROW_SPACING);
    var gap = Math.abs(T.rowZ(row) + state.dist);   // ball z is -dist
    if (gap >= C.CHECK_WINDOW) return;

    var cell = getRow(row)[state.lane + 1];
    if (cell === 'block' && state.body.y - C.BALL_R < C.BLOCK_H) {
      state.status = 'over';
      state.crashRow = row;
      state.events.push('crash');
      return;
    }
    if (cell === 'coin' && state.body.y - C.BALL_R <= C.COIN_HEIGHT) {
      var key = row * 3 + state.lane + 1;
      if (!state.collected[key]) {
        state.collected[key] = true;
        state.coins += 1;
        state.events.push('coin');
      }
    }
  }

  // Advances the game by dt seconds. intents: { left, right, jump } (true for this step only).
  // getRow(index) gives the cells of a row. The default reads the seeded track.
  function step(state, intents, dt, getRow) {
    if (state.status !== 'running') return state;
    var it = intents || {};
    var rowOf = getRow || function (i) { return T.rowAt(state.seed, i); };

    if (it.left && state.lane > -1) { state.lane -= 1; state.events.push('lane'); }
    if (it.right && state.lane < 1) { state.lane += 1; state.events.push('lane'); }
    if (it.jump && P.tryJump(state.body, C.JUMP_SPEED)) state.events.push('jump');

    state.t += dt;
    state.speed = Math.min(C.MAX_SPEED, C.BASE_SPEED + C.SPEED_GAIN * state.t);
    state.dist += state.speed * dt;

    P.integrate(state.body, dt, C.GRAVITY, C.BALL_R);
    state.y = state.body.y;
    state.x = P.approach(state.x, laneX(state.lane), C.LANE_SLIDE * dt);

    checkRow(state, rowOf);
    state.score = score(state);
    return state;
  }

  return {
    C: C,
    laneX: laneX,
    newState: newState,
    score: score,
    start: start,
    togglePause: togglePause,
    step: step
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Rules;
if (typeof window !== 'undefined') window.G3Rules = G3Rules;
