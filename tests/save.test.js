'use strict';
var u = require('./util');
var S = require('../js/save.js');

function memoryStore(initial) {
  var data = {};
  if (initial !== undefined) data[S.KEY] = initial;
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem: function (k, v) { data[k] = String(v); },
    raw: data
  };
}

u.test('defaults are clean', function () {
  var d = S.defaults();
  u.eq(d.best, 0);
  u.eq(d.settings.quality, 'medium');
  u.eq(d.settings.sound, true);
  u.eq(d.settings.reduceMotion, false);
});

u.test('sanitize drops bad values and keeps good ones', function () {
  var d = S.sanitize({ best: -5, settings: { quality: 'ultra', sound: 'yes', reduceMotion: true } });
  u.eq(d.best, 0, 'negative best dropped');
  u.eq(d.settings.quality, 'medium', 'unknown quality dropped');
  u.eq(d.settings.sound, true, 'wrong type dropped');
  u.eq(d.settings.reduceMotion, true, 'good value kept');
  var e = S.sanitize({ best: 120.7 });
  u.eq(e.best, 120, 'floored');
});

u.test('sanitize handles non-object input', function () {
  u.eq(S.sanitize(null).best, 0);
  u.eq(S.sanitize('text').best, 0);
  u.eq(S.sanitize(42).settings.quality, 'medium');
});

u.test('load returns defaults for empty, broken or missing storage', function () {
  u.eq(S.load(memoryStore()).best, 0, 'nothing saved');
  u.eq(S.load(memoryStore('{not json')).best, 0, 'broken json');
  u.eq(S.load(null).best, 0, 'no store');
  var throwing = { getItem: function () { throw new Error('blocked'); } };
  u.eq(S.load(throwing).best, 0, 'storage throws');
});

u.test('save then load gives the same data back', function () {
  var store = memoryStore();
  var data = S.withBest(S.defaults(), 55);
  u.eq(S.save(store, data), true);
  u.eq(S.load(store).best, 55);
  u.ok(store.raw[S.KEY].indexOf('"best":55') >= 0, 'saved under the key');
});

u.test('save returns false when storage throws, and never crashes', function () {
  var throwing = { setItem: function () { throw new Error('full'); } };
  u.eq(S.save(throwing, S.defaults()), false);
  u.eq(S.save(null, S.defaults()), false);
});

u.test('withBest only raises the best score', function () {
  var d = S.withBest(S.defaults(), 30);
  u.eq(d.best, 30);
  d = S.withBest(d, 10);
  u.eq(d.best, 30, 'lower score ignored');
  d = S.withBest(d, NaN);
  u.eq(d.best, 30, 'not a number ignored');
});

u.test('nextQuality cycles low, medium, high', function () {
  u.eq(S.nextQuality('low'), 'medium');
  u.eq(S.nextQuality('medium'), 'high');
  u.eq(S.nextQuality('high'), 'low');
  u.eq(S.nextQuality('weird'), 'low');
});

u.test('getStore does not throw in Node', function () {
  var s = S.getStore();
  u.ok(s === null || typeof s === 'object', 'null or an object');
});
