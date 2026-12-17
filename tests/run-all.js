'use strict';
// Runs every test file in this folder. Exit code 0 means all tests passed.
var u = require('./util');

require('./physics.test.js');
require('./track.test.js');
require('./rules.test.js');
require('./save.test.js');
require('./loop.test.js');
require('./motion.test.js');
require('./smoke.test.js');

var failed = u.runAll('All tests');
process.exitCode = failed ? 1 : 0;
