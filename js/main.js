'use strict';
// Main file. Connects the pure rules to the screen, the sound and the saved data.
// The game logic lives in rules.js; this file only reads intents, moves the game forward
// in fixed steps, draws the result and shows the menus.
var G3Game = (function () {
  var SKY = 0x8fd3ff;
  var OVER_WAIT = 0.6;    // seconds after a crash before a tap can start again
  var TITLE = 'Lane Runner';

  // True when the browser can make a WebGL context. Uses a throwaway canvas.
  function supportsWebGL(doc) {
    try {
      var c = doc.createElement('canvas');
      if (!c || !c.getContext) return false;
      return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
    } catch (e) {
      return false;
    }
  }

  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }

  function show(el, on) {
    if (el) el.hidden = !on;
  }

  // Joins two intent objects. A true value in either one stays true.
  function merge(a, b) {
    if (!a) return b;
    var out = {};
    for (var k in a) out[k] = !!(a[k] || (b && b[k]));
    for (var j in b) out[j] = !!(b[j] || out[j]);
    return out;
  }

  // env: { document, window, THREE, store, random?, seed? }. seed fixes the track (used by tests).
  function init(env) {
    var doc = env.document;
    var win = env.window;
    var THREE = env.THREE;
    var store = env.store || null;
    var random = env.random || Math.random;

    function $(id) { return doc.getElementById(id); }
    var ui = {
      canvas: $('game'), hud: $('hud'), score: $('score'), coins: $('coins'), best: $('best'),
      overlay: $('overlay'), title: $('overlay-title'), text: $('overlay-text'), main: $('btn-main'),
      pause: $('btn-pause'), quality: $('btn-quality'), sound: $('btn-sound'), motion: $('btn-motion'),
      fallback: $('fallback'), joy: $('joy'), knob: $('knob')
    };

    var data = G3Save.load(store);
    var settings = data.settings;

    function showFallback() {
      show(ui.fallback, true);
      show(ui.canvas, false);
      show(ui.hud, false);
      show(ui.overlay, false);
      return null;
    }

    if (!THREE || !ui.canvas || !supportsWebGL(doc)) return showFallback();

    var renderer;
    var scene;
    var camera;
    var art;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: ui.canvas,
        antialias: settings.quality !== 'low',
        powerPreference: 'high-performance'
      });
      renderer.setClearColor(SKY, 1);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
      art = G3Art.build(THREE, scene, G3Rules.C);
    } catch (e) {
      return showFallback();
    }

    var rig = new G3Camera.Rig(camera);
    var state = G3Rules.newState(0);
    var carry = null;          // intents waiting for the next fixed step
    var overTimer = 0;
    var lastScore = -1;
    var lastCoins = -1;
    var shownBest = -1;
    var loop = null;

    function newSeed() {
      if (typeof env.seed === 'number') return env.seed >>> 0;
      return Math.floor(random() * 4294967296) >>> 0;
    }

    function persist() {
      data.settings = settings;
      G3Save.save(store, data);
    }

    function resize() {
      var w = win.innerWidth || 800;
      var h = win.innerHeight || 600;
      var cap = G3Art.QUALITY[settings.quality].pixelRatioCap;
      renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, cap));
      renderer.setSize(w, h, false);
      rig.setAspect(w, h);
    }

    function applySettings() {
      var q = art.applyQuality(settings.quality);
      renderer.shadowMap.enabled = q.shadows;
      G3Audio.setEnabled(settings.sound);
      setText(ui.quality, 'Quality: ' + settings.quality);
      setText(ui.sound, 'Sound: ' + (settings.sound ? 'on' : 'off'));
      setText(ui.motion, 'Less motion: ' + (settings.reduceMotion ? 'on' : 'off'));
      resize();
    }

    function refreshHud() {
      if (state.score !== lastScore) { setText(ui.score, 'Score ' + state.score); lastScore = state.score; }
      if (state.coins !== lastCoins) { setText(ui.coins, 'Coins ' + state.coins); lastCoins = state.coins; }
      if (data.best !== shownBest) { setText(ui.best, 'Best ' + data.best); shownBest = data.best; }
    }

    function showOverlay(mode) {
      if (mode === 'ready') {
        setText(ui.title, TITLE);
        setText(ui.text, 'Tap, or press Space to start. Left and Right change lane.');
        setText(ui.main, 'Start');
      } else if (mode === 'paused') {
        setText(ui.title, 'Paused');
        setText(ui.text, 'Press P to go on.');
        setText(ui.main, 'Resume');
      } else if (mode === 'over') {
        setText(ui.title, 'Game over');
        setText(ui.text, 'Score ' + state.score + '. Best ' + data.best + '.');
        setText(ui.main, 'Play again');
      }
      show(ui.overlay, true);
    }

    function hideOverlay() { show(ui.overlay, false); }

    function newRun() {
      state = G3Rules.newState(newSeed());
      G3Rules.start(state);
      overTimer = 0;
      lastScore = -1;
      lastCoins = -1;
      hideOverlay();
      G3Audio.play('start');
      G3Platform.gameplayStart();
    }

    function pauseRun() {
      G3Rules.togglePause(state);
      G3Platform.gameplayStop();
      showOverlay('paused');
    }

    function resumeRun() {
      G3Rules.togglePause(state);
      G3Platform.gameplayStart();
      hideOverlay();
    }

    function onCrash() {
      G3Platform.gameplayStop();
      var before = data.best;
      data = G3Save.withBest(data, state.score);
      data.settings = settings;
      if (data.best > before) G3Platform.happyTime();
      G3Save.save(store, data);
      showOverlay('over');
    }

    function drainEvents() {
      var ev = state.events;
      if (!ev.length) return;
      state.events = [];
      for (var i = 0; i < ev.length; i++) G3Audio.play(ev[i]);
    }

    // One fixed step of game logic.
    function update(dt) {
      var it = carry || {};
      carry = null;

      if (state.status === 'over') {
        overTimer += dt;
        if (overTimer > OVER_WAIT && (it.restart || it.start || it.jump)) newRun();
        return;
      }
      if (it.restart && state.status !== 'ready') { newRun(); return; }
      if (state.status === 'ready' && (it.start || it.jump)) newRun();
      if (state.status === 'running' && it.pause) pauseRun();
      else if (state.status === 'paused' && (it.pause || it.start)) resumeRun();
      if (state.status !== 'running') return;

      G3Rules.step(state, it, dt);
      drainEvents();
      if (state.status === 'over') onCrash();
    }

    // Draws the current state. Runs once per frame.
    function render() {
      art.update(state, settings.reduceMotion);
      rig.update({ x: state.x, y: state.y, z: -state.dist }, G3Loop.STEP, settings.reduceMotion);
      refreshHud();
      renderer.render(scene, camera);
    }

    var input = G3Input.create(ui.canvas, {
      onGesture: function () { G3Audio.unlock(); },
      onJoystick: function (info) {
        show(ui.joy, !!info);
        if (!info || !ui.knob) return;
        ui.joy.style.left = info.ox + 'px';
        ui.joy.style.top = info.oy + 'px';
        ui.knob.style.transform = 'translate(' + (info.x - info.ox) + 'px,' + (info.y - info.oy) + 'px)';
      }
    });

    function frameRaf(fn) {
      return win.requestAnimationFrame(function (t) {
        carry = merge(carry, input.take());
        fn(t);
      });
    }

    loop = G3Loop.create({
      update: update,
      render: render,
      raf: frameRaf,
      caf: function (id) { win.cancelAnimationFrame(id); }
    });

    function onButton(el, fn) {
      if (el) el.addEventListener('click', fn);
    }

    onButton(ui.main, function () {
      if (state.status === 'paused') input.press('pause');
      else if (state.status === 'over') input.press('restart');
      else input.press('start');
    });
    onButton(ui.pause, function () { input.press('pause'); });
    onButton(ui.quality, function () {
      settings.quality = G3Save.nextQuality(settings.quality);
      applySettings();
      persist();
    });
    onButton(ui.sound, function () {
      settings.sound = !settings.sound;
      applySettings();
      persist();
    });
    onButton(ui.motion, function () {
      settings.reduceMotion = !settings.reduceMotion;
      applySettings();
      persist();
    });

    // Pause when the tab is hidden. Sound stops too, and the player resumes by hand.
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) {
        G3Audio.suspend();
        if (state.status === 'running') pauseRun();
      } else {
        G3Audio.resume();
      }
    });
    win.addEventListener('resize', resize);

    applySettings();
    refreshHud();
    showOverlay('ready');
    loop.start();

    return {
      loop: loop,
      getState: function () { return state; },
      getData: function () { return data; },
      press: function (name) { input.press(name); },
      stop: function () { loop.stop(); input.destroy(); }
    };
  }

  return { init: init, supportsWebGL: supportsWebGL, OVER_WAIT: OVER_WAIT };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Game;

// Start by itself in the browser. The smoke test sets G3_NO_AUTOSTART and calls init() by hand.
if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.G3_NO_AUTOSTART) {
  (function () {
    function boot() {
      G3Game.init({ document: document, window: window, THREE: window.THREE, store: G3Save.getStore() });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  })();
}
