'use strict';
// All tuning values in one place. Change a number here and the game changes with it.
// Units: world units (one lane is 2 units wide), seconds, and radians for angles.
// Pure data only, so the tests and the browser read the same numbers.
var G3Config = {
  // Fixed-step loop. The game logic always runs in equal steps, so the speed does not depend on the frame rate.
  loop: {
    STEP: 1 / 60,         // one logic step, in seconds
    DROP_GAP: 0.25,       // a frame gap longer than this (tab hidden, OS stall) is dropped, not played back
    MAX_STEPS: 8,         // at most this many logic steps in one frame, so a slow device cannot spiral
    SMOOTH: 0.1,          // weight of the newest frame time in the smoothed frame time (0 to 1)
    SLOW_FRAME: 1 / 40,   // a frame longer than this counts as slow
    SLOW_SECONDS: 3       // slow frames for this long in a row drop the quality one level
  },

  // Gameplay numbers. rules.js and art.js read these.
  rules: {
    BALL_R: 0.4,
    GRAVITY: -22,
    JUMP_SPEED: 9.5,        // start speed of a jump, about 2 units high in total
    JUMP_MIN_HEIGHT: 1.3,   // letting go of jump early only cuts the rise above this height
    JUMP_CUT: 0.5,          // speed kept when jump is let go early (variable height)
    COYOTE_TIME: 0.1,       // seconds after leaving a ledge when a jump still works
    JUMP_BUFFER: 0.12,      // seconds a jump press waits in the air to be used on landing
    BLOCK_H: 1.0,
    BASE_SPEED: 9,
    SPEED_GAIN: 0.1,        // extra speed per second played
    MAX_SPEED: 18,
    SPEED_ACCEL: 3,         // speed can change by at most this much per second (eased ramp)
    LANE_OMEGA: 16,         // steering spring stiffness: higher is quicker, 0 is no spring
    CHECK_WINDOW: 1.2,      // how close the ball must be to a row's z to test it
    HITBOX_SCALE: 0.8,      // the crash check uses this part of the ball radius (forgiving)
    COIN_HEIGHT: 1.5,       // the ball can pick up a coin while it is this high or lower
    COIN_POINTS: 10
  },

  // Camera. Follow and FOV numbers are per second or per unit as noted.
  camera: {
    HEIGHT: 3.6,            // camera height above the ball
    BACK: 8.5,              // camera distance behind the ball
    SIDE: 0.5,              // share of the ball's sideways position the camera follows
    FOLLOW: 7,              // follow speed (higher is tighter), normal motion
    FOLLOW_REDUCED: 14,     // follow speed when less motion is on (settles faster, no swing)
    LOOK_AHEAD: 0.35,       // units the camera looks ahead per unit of speed (a slight look ahead)
    FOV_BASE: 60,           // field of view on a wide screen
    FOV_NARROW: 72,         // field of view on a narrow (portrait) screen
    FOV_WIDEN: 6,           // extra degrees at top speed
    BANK: 0.012,            // camera roll per unit of sideways speed
    BANK_MAX: 0.06,         // camera roll limit (radians)
    SHAKE: 0.22,            // shake strength on a crash (world units), only when less motion is off
    SHAKE_DECAY: 5          // how fast the shake fades (per second)
  },

  // Feel: the small effects that make the moves read clearly.
  feel: {
    TILT: 0.06,             // ball tilt into a lane change, radians per unit of sideways speed
    TILT_MAX: 0.4,          // tilt limit (radians)
    SQUASH_JUMP: 0.16,      // stretch when jumping (share of size)
    SQUASH_LAND: 0.2,       // squash when landing (share of size)
    SQUASH_DECAY: 9,        // how fast squash and stretch settle (per second)
    DUST_EVERY: 0.07,       // seconds between dust puffs while running on the ground
    DUST_LIFE: 0.45,        // seconds a dust puff lasts
    POP_LIFE: 0.4,          // seconds a coin pop lasts
    FLASH_LIFE: 0.4,        // seconds the red hit flash lasts
    SPEED_LINES_FROM: 0.8,  // speed lines show above this share of the top speed
    POOL: 24                // effect meshes made once and reused
  },

  // Controls. Touch steering and the Settings sensitivity choice.
  input: {
    DEADZONE_PX: 6,         // sideways finger movement ignored near the start of a drag
    STEER_PX: 24,           // sideways drag (after the deadzone) that changes lane at normal sensitivity
    FLICK_PX: 36,           // upward drag that jumps
    SENSITIVITY: { relaxed: 0.7, normal: 1, sensitive: 1.4 },   // a higher number changes lane sooner
    SENSITIVITY_ORDER: ['relaxed', 'normal', 'sensitive'],
    DEFAULT_SENSITIVITY: 'normal'
  }
};

if (typeof module !== 'undefined' && module.exports) module.exports = G3Config;
if (typeof window !== 'undefined') window.G3Config = G3Config;
