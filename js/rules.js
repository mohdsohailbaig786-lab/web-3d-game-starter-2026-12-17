'use strict';
// Pure game rules for the demo: lanes, jumping, speed, blocks, coins and score.
// No DOM and no THREE here. The main file draws the state and plays sounds from its events.
// The numbers come from js/config.js (G3Config.rules).
var G3Rules = (function () {
  var P = G3Physics;
  var T = G3Track;
  var CFG = typeof G3Config !== 'undefined' ? G3Config : require('./config.js');
  var C = CFG.rules;

  var spring = { x: 0, v: 0 };   // scratch output for the steering spring, reused every step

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
      x: 0,                 // drawn x, follows the lane with a critically damped spring
      vx: 0,                // sideways speed of the spring (used for tilt and camera bank)
      y: C.BALL_R,
      body: { y: C.BALL_R, vy: 0, grounded: true },
      coyote: 0,            // seconds left in which a jump still counts after leaving the ground
      jumpBuffer: 0,        // seconds left for a jump press to wait for the ball to land
      jumpHeld: false,      // is the jump button still held (variable height)
      jumpCut: false,       // the rise was already cut for this jump
      coins: 0,
      score: 0,
      collected: {},
      events: [],           // 'jump', 'land', 'lane', 'coin', 'crash', drained by the main file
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
    // Forgiving: only the middle part of the ball's radius can hit a block.
    if (cell === 'block' && state.body.y - C.BALL_R * C.HITBOX_SCALE < C.BLOCK_H) {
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

  // Advances the game by dt seconds.
  // intents: { left, right, jump } (true for this step only, a press), and jumpHeld (true while held).
  // getRow(index) gives the cells of a row. The default reads the seeded track.
  function step(state, intents, dt, getRow) {
    if (state.status !== 'running') return state;
    var it = intents || {};
    var body = state.body;
    var rowOf = getRow || function (i) { return T.rowAt(state.seed, i); };

    if (it.left && state.lane > -1) { state.lane -= 1; state.events.push('lane'); }
    if (it.right && state.lane < 1) { state.lane += 1; state.events.push('lane'); }
    state.jumpHeld = !!it.jumpHeld;

    // Coyote time: while on the ground the window is full, and it runs down once the ball is in the air.
    if (body.grounded) state.coyote = C.COYOTE_TIME;
    else state.coyote = Math.max(0, state.coyote - dt);

    // Input buffering: a press is remembered for a short time, so a jump pressed a little early still works.
    if (it.jump) state.jumpBuffer = C.JUMP_BUFFER;
    if (state.jumpBuffer > 0 && (body.grounded || state.coyote > 0)) {
      body.vy = C.JUMP_SPEED;
      body.grounded = false;
      state.coyote = 0;
      state.jumpBuffer = 0;
      state.jumpCut = false;
      state.events.push('jump');
    }

    // Variable height: letting go early cuts the rise, once per jump and only above the minimum height.
    if (!state.jumpHeld && !state.jumpCut && !body.grounded && body.vy > 0 &&
        body.y - C.BALL_R > C.JUMP_MIN_HEIGHT) {
      body.vy *= C.JUMP_CUT;
      state.jumpCut = true;
    }

    state.t += dt;
    // Gradual speed: the speed eases toward the target instead of jumping to it.
    var target = Math.min(C.MAX_SPEED, C.BASE_SPEED + C.SPEED_GAIN * state.t);
    state.speed = P.approach(state.speed, target, C.SPEED_ACCEL * dt);
    state.dist += state.speed * dt;

    var wasGrounded = body.grounded;
    P.integrate(body, dt, C.GRAVITY, C.BALL_R);
    if (body.grounded && !wasGrounded) {
      state.jumpCut = false;
      state.events.push('land');
    }
    state.y = body.y;

    // Smooth steering: the drawn x is pulled to the lane by a critically damped spring.
    P.critSpring(state.x, state.vx, laneX(state.lane), C.LANE_OMEGA, dt, spring);
    state.x = spring.x;
    state.vx = spring.v;

    checkRow(state, rowOf);
    state.jumpBuffer = Math.max(0, state.jumpBuffer - dt);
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
