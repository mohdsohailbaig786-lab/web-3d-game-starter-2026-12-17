'use strict';
// Settings and best score in localStorage. Every read and write is guarded: a blocked or
// broken storage never stops the game, and bad data falls back to clean defaults.
var G3Save = (function () {
  var CFG = typeof G3Config !== 'undefined' ? G3Config : require('./config.js');
  var KEY = 'g3-starter-v1';
  var QUALITY = ['low', 'medium', 'high'];
  var SENSITIVITY = CFG.input.SENSITIVITY_ORDER;

  function defaults() {
    return {
      v: 1,
      best: 0,
      settings: { quality: 'medium', sound: true, reduceMotion: false, sensitivity: CFG.input.DEFAULT_SENSITIVITY }
    };
  }

  // Keeps only known fields with valid values. Anything else is dropped.
  function sanitize(d) {
    var out = defaults();
    if (!d || typeof d !== 'object') return out;
    if (typeof d.best === 'number' && isFinite(d.best) && d.best >= 0 && d.best <= 1e9) {
      out.best = Math.floor(d.best);
    }
    var s = d.settings;
    if (s && typeof s === 'object') {
      if (QUALITY.indexOf(s.quality) >= 0) out.settings.quality = s.quality;
      if (typeof s.sound === 'boolean') out.settings.sound = s.sound;
      if (typeof s.reduceMotion === 'boolean') out.settings.reduceMotion = s.reduceMotion;
      if (SENSITIVITY.indexOf(s.sensitivity) >= 0) out.settings.sensitivity = s.sensitivity;
    }
    return out;
  }

  // store is anything with getItem and setItem (localStorage or a stand-in for tests).
  function load(store) {
    try {
      if (!store) return defaults();
      var raw = store.getItem(KEY);
      if (!raw) return defaults();
      return sanitize(JSON.parse(raw));
    } catch (e) {
      return defaults();
    }
  }

  function save(store, data) {
    try {
      if (!store) return false;
      store.setItem(KEY, JSON.stringify(sanitize(data)));
      return true;
    } catch (e) {
      return false;
    }
  }

  // Returns the browser's localStorage, or null when the browser blocks it.
  function getStore() {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (e) {
      return null;
    }
  }

  function nextQuality(current) {
    var i = QUALITY.indexOf(current);
    return QUALITY[(i + 1) % QUALITY.length];
  }

  // One level lower, for the automatic drop on slow devices. Low stays low.
  function lowerQuality(current) {
    var i = QUALITY.indexOf(current);
    return QUALITY[Math.max(0, i - 1)];
  }

  // Touch sensitivity goes relaxed, normal, sensitive, then back to relaxed.
  function nextSensitivity(current) {
    var i = SENSITIVITY.indexOf(current);
    return SENSITIVITY[(i + 1) % SENSITIVITY.length];
  }

  // Returns a copy with the best score raised when the new score is higher.
  function withBest(data, score) {
    var out = sanitize(data);
    if (typeof score === 'number' && isFinite(score) && score > out.best) {
      out.best = Math.min(1e9, Math.floor(score));
    }
    return out;
  }

  return {
    KEY: KEY,
    QUALITY: QUALITY,
    defaults: defaults,
    sanitize: sanitize,
    load: load,
    save: save,
    getStore: getStore,
    nextQuality: nextQuality,
    lowerQuality: lowerQuality,
    nextSensitivity: nextSensitivity,
    withBest: withBest
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Save;
if (typeof window !== 'undefined') window.G3Save = G3Save;
