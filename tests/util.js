'use strict';
// Tiny test helper. No packages are needed. Each test file registers its tests with test(),
// and run-all.js runs them all in one go.
var list = [];

function test(name, fn) {
  list.push({ name: name, fn: fn });
}

function eq(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error((msg ? msg + ': ' : '') + 'expected ' + JSON.stringify(expected) + ' but got ' + JSON.stringify(actual));
  }
}

function ok(value, msg) {
  if (!value) throw new Error(msg || 'expected a true value');
}

function near(actual, expected, eps, msg) {
  if (Math.abs(actual - expected) > eps) {
    throw new Error((msg ? msg + ': ' : '') + actual + ' is not within ' + eps + ' of ' + expected);
  }
}

function runAll(label) {
  var failed = 0;
  list.forEach(function (t) {
    try {
      t.fn();
      console.log('ok   ' + t.name);
    } catch (e) {
      failed++;
      console.log('FAIL ' + t.name + ' - ' + e.message);
    }
  });
  console.log(label + ': ' + (list.length - failed) + ' passed, ' + failed + ' failed');
  return failed;
}

// The rules file reads G3Physics and G3Track as globals (as in the browser), so set them first.
function loadGame() {
  global.G3Config = require('../js/config.js');
  global.G3Physics = require('../js/physics.js');
  global.G3Track = require('../js/track.js');
  global.G3Rules = require('../js/rules.js');
  return global.G3Rules;
}

module.exports = { test: test, eq: eq, ok: ok, near: near, runAll: runAll, loadGame: loadGame };
