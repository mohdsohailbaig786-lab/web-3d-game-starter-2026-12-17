'use strict';
// Runs the real game files in a sandbox with fake browser objects (DOM, WebGL, storage and
// frame timing). It checks that the game starts, moves, pauses, saves and restarts.
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var u = require('./util');

var ROOT = path.join(__dirname, '..');
var FILES = [
  'js/config.js', 'js/platform.js', 'js/save.js', 'js/physics.js', 'js/track.js', 'js/rules.js', 'js/loop.js',
  'js/input.js', 'js/audio.js', 'js/art.js', 'js/feel.js', 'js/camera.js', 'js/main.js'
];
var IDS = [
  'game', 'hud', 'score', 'coins', 'best', 'overlay', 'overlay-title', 'overlay-text', 'btn-main',
  'btn-pause', 'btn-quality', 'btn-sound', 'btn-motion', 'btn-sens', 'flash', 'fallback', 'joy', 'knob'
];

function Emitter() {
  this.listeners = {};
}
Emitter.prototype.addEventListener = function (type, fn) {
  (this.listeners[type] = this.listeners[type] || []).push(fn);
};
Emitter.prototype.removeEventListener = function () {};
Emitter.prototype.fire = function (type, ev) {
  (this.listeners[type] || []).slice().forEach(function (fn) { fn(ev || {}); });
};

function Elem(id) {
  Emitter.call(this);
  this.id = id;
  this.tagName = id === 'game' ? 'CANVAS' : 'DIV';
  this.textContent = '';
  this.hidden = id === 'fallback' || id === 'joy' || id === 'flash';   // these start hidden in index.html
  this.style = {};
  this.getBoundingClientRect = function () { return { left: 0, top: 0, width: 800, height: 600 }; };
}
Elem.prototype = Object.create(Emitter.prototype);

// Generic stand-in for any three.js object (meshes, lights, groups, cameras, geometry).
function Thing() {
  this.position = { x: 0, y: 0, z: 0, set: function (x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
  this.rotation = { x: 0, y: 0, z: 0 };
  this.visible = true;
  this.scale = {
    x: 1, y: 1, z: 1,
    set: function (x, y, z) { this.x = x; this.y = y; this.z = z; return this; },
    setScalar: function (v) { this.x = v; this.y = v; this.z = v; return this; }
  };
  this.up = { x: 0, y: 1, z: 0, set: function (x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
  this.castShadow = false;
  this.receiveShadow = false;
  this.children = [];
  this.shadow = { camera: {}, map: null, mapSize: { x: 512, y: 512, set: function (x, y) { this.x = x; this.y = y; } } };
  this.target = { position: { set: function () {} } };
  this.updateMatrixWorld = function () {};
  this.add = function (c) { this.children.push(c); };
  this.remove = function () {};
  this.dispose = function () {};
  this.lookAt = function () {};
  this.updateProjectionMatrix = function () {};
}

function makeThree() {
  var renders = 0;
  var THREE = {};
  ['Group', 'Mesh', 'Scene', 'HemisphereLight', 'DirectionalLight', 'MeshStandardMaterial',
    'IcosahedronGeometry', 'BoxGeometry', 'OctahedronGeometry', 'ConeGeometry', 'PerspectiveCamera', 'MeshBasicMaterial']
    .forEach(function (name) { THREE[name] = Thing; });
  THREE.WebGLRenderer = function (opts) {
    return {
      domElement: opts.canvas,
      shadowMap: { enabled: false, type: 0 },
      setClearColor: function () {},
      setPixelRatio: function (v) { this.pixelRatio = v; },
      setSize: function (w, h) { this.width = w; this.height = h; },
      render: function () { renders++; },
      dispose: function () {}
    };
  };
  THREE.renderCount = function () { return renders; };
  return THREE;
}

// Builds a sandbox with one document. webgl false gives a document with no WebGL.
function makeEnv(webgl) {
  var doc = new Emitter();
  doc.hidden = false;
  doc.readyState = 'complete';
  doc.elements = {};
  IDS.forEach(function (id) { doc.elements[id] = new Elem(id); });
  doc.getElementById = function (id) { return doc.elements[id] || null; };
  doc.createElement = function () {
    var el = new Elem('temp');
    el.getContext = function () { return webgl === false ? null : {}; };
    return el;
  };

  var win = new Emitter();
  win.innerWidth = 800;
  win.innerHeight = 600;
  win.devicePixelRatio = 2;
  win.pending = null;
  win.requestAnimationFrame = function (fn) { win.pending = fn; return 1; };
  win.cancelAnimationFrame = function () { win.pending = null; };

  var storage = {
    data: {},
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(storage.data, k) ? storage.data[k] : null; },
    setItem: function (k, v) { storage.data[k] = String(v); }
  };

  var ctx = vm.createContext({});
  ctx.window = win;
  ctx.document = doc;
  ctx.localStorage = storage;
  ctx.THREE = makeThree();
  win.G3_NO_AUTOSTART = true;   // the game checks this on window, so the tests start it by hand
  ctx.console = console;

  FILES.forEach(function (rel) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });
  });
  return { ctx: ctx, doc: doc, win: win, storage: storage };
}

// Runs animation frames, the way the browser would. The clock keeps going between calls.
function tick(env, count) {
  for (var i = 0; i < count; i++) {
    var cb = env.win.pending;
    env.win.pending = null;
    if (!cb) throw new Error('no frame was scheduled');
    env.now = (env.now || 0) + 1000 / 60;
    cb(env.now);
  }
}

function key(env, code) {
  env.win.fire('keydown', { code: code, target: env.doc.elements.game, preventDefault: function () {}, repeat: false });
}

function boot(env, seed) {
  return vm.runInContext('G3Game.init({ document: document, window: window, THREE: THREE, store: localStorage, seed: ' + seed + ' })', env.ctx);
}

u.test('the game boots, waits on the start screen, and draws frames', function () {
  var env = makeEnv(true);
  var api = boot(env, 4242);
  u.ok(api, 'init returned the game handle');
  u.eq(env.doc.elements.fallback.hidden, true, 'fallback hidden');
  u.eq(env.doc.elements.overlay.hidden, false, 'start card shown');
  u.eq(env.doc.elements['overlay-title'].textContent, 'Lane Runner');
  tick(env, 30);
  u.eq(api.getState().status, 'ready', 'still waiting for a start');
  u.ok(env.ctx.THREE.renderCount() > 0, 'frames were drawn');
  api.stop();
});

u.test('keys start, steer and pause the run, and the score moves', function () {
  var env = makeEnv(true);
  var api = boot(env, 4242);
  key(env, 'Space');
  tick(env, 60);
  var s = api.getState();
  u.eq(s.status, 'running', 'running after Space');
  u.ok(s.dist > 5, 'the ball moved forward');
  u.eq(env.doc.elements.overlay.hidden, true, 'start card hidden');

  key(env, 'ArrowLeft');
  tick(env, 5);
  u.eq(api.getState().lane, -1, 'moved left');

  key(env, 'KeyP');
  tick(env, 1);
  u.eq(api.getState().status, 'paused', 'paused');
  var stopped = api.getState().dist;
  tick(env, 30);
  u.eq(api.getState().dist, stopped, 'no movement while paused');
  u.eq(env.doc.elements.overlay.hidden, false, 'pause card shown');
  key(env, 'KeyP');
  tick(env, 1);
  u.eq(api.getState().status, 'running', 'resumed');
  api.stop();
});

u.test('hiding the tab pauses the run', function () {
  var env = makeEnv(true);
  var api = boot(env, 4242);
  key(env, 'Space');
  tick(env, 10);
  env.doc.hidden = true;
  env.doc.fire('visibilitychange');
  u.eq(api.getState().status, 'paused', 'paused when hidden');
  env.doc.hidden = false;
  env.doc.fire('visibilitychange');
  u.eq(api.getState().status, 'paused', 'does not restart by itself');
  api.stop();
});

u.test('settings buttons change the saved settings', function () {
  var env = makeEnv(true);
  var api = boot(env, 4242);
  env.doc.elements['btn-quality'].fire('click');
  u.eq(api.getData().settings.quality, 'high', 'quality moved on from medium');
  env.doc.elements['btn-sound'].fire('click');
  u.eq(api.getData().settings.sound, false, 'sound off');
  env.doc.elements['btn-motion'].fire('click');
  u.eq(api.getData().settings.reduceMotion, true, 'less motion on');
  env.doc.elements['btn-sens'].fire('click');
  u.eq(api.getData().settings.sensitivity, 'sensitive', 'touch sensitivity moved on from normal');
  var saved = JSON.parse(env.storage.data['g3-starter-v1']);
  u.eq(saved.settings.quality, 'high', 'written to storage');
  api.stop();
});

u.test('a crash ends the run, saves the best score, and a restart works', function () {
  var env = makeEnv(true);
  var api = boot(env, 4242);
  key(env, 'Space');
  tick(env, 5);
  u.eq(api.getState().status, 'running', 'running before the crash');
  var frames = 0;
  while (api.getState().status === 'running' && frames < 30000) {
    tick(env, 1);
    frames++;
  }
  u.eq(api.getState().status, 'over', 'the ball crashed into a block');
  u.eq(env.doc.elements.overlay.hidden, false, 'game over card shown');
  u.ok(api.getData().best > 0, 'best score is above zero');
  var saved = JSON.parse(env.storage.data['g3-starter-v1']);
  u.eq(saved.best, api.getData().best, 'best saved to storage');

  key(env, 'Space');
  tick(env, 1);
  u.eq(api.getState().status, 'over', 'a tap right after the crash is ignored');
  tick(env, 60);
  key(env, 'KeyR');
  tick(env, 1);
  u.eq(api.getState().status, 'running', 'restarted');
  tick(env, 10);
  u.ok(api.getState().dist > 0, 'a fresh run is moving');
  api.stop();
});

u.test('resizing keeps the game running', function () {
  var env = makeEnv(true);
  var api = boot(env, 4242);
  env.win.innerWidth = 390;
  env.win.innerHeight = 844;
  env.win.fire('resize');
  tick(env, 3);
  u.eq(api.getState().status, 'ready', 'no crash on resize');
  api.stop();
});

u.test('without WebGL the fallback message shows and nothing crashes', function () {
  var env = makeEnv(false);
  var api = boot(env, 4242);
  u.eq(api, null, 'no game handle');
  u.eq(env.doc.elements.fallback.hidden, false, 'fallback message shown');
  u.eq(env.doc.elements.game.hidden, true, 'canvas hidden');
});
