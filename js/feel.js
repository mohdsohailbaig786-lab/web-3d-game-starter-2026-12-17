'use strict';
// Small effects that make the moves easy to read: squash and stretch and tilt of the ball, dust puffs,
// a pop when a coin is taken, a red flash on a crash, and speed lines at high speed.
// Everything is made once in build() and reused (a pool). Nothing is made while the game runs.
var G3Feel = (function () {
  var CFG = typeof G3Config !== 'undefined' ? G3Config : require('./config.js');
  var F = CFG.feel;
  var LINES = 6;
  var FLASH_MAX = 0.45;   // strongest opacity of the hit flash

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  // opts: { ball (mesh), flash (element for the red flash, or null) }
  function build(THREE, scene, opts) {
    var o = opts || {};
    var ball = o.ball;
    var flashEl = o.flash || null;
    var group = new THREE.Group();
    scene.add(group);

    var dustGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    var popGeo = new THREE.OctahedronGeometry(0.22, 0);
    var lineGeo = new THREE.BoxGeometry(0.06, 0.06, 2.4);
    var dustMat = new THREE.MeshBasicMaterial({ color: 0xe9f8ff, transparent: true, opacity: 0.75, depthWrite: false });
    var popMat = new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 1, depthWrite: false });
    var lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });

    var pool = [];
    for (var i = 0; i < F.POOL; i++) {
      var m = new THREE.Mesh(dustGeo, dustMat);
      m.visible = false;
      group.add(m);
      pool.push({ mesh: m, life: 0, max: 1, kind: 0, vx: 0 });
    }
    var lines = [];
    for (var j = 0; j < LINES; j++) {
      var lm = new THREE.Mesh(lineGeo, lineMat);
      lm.visible = false;
      group.add(lm);
      lines.push(lm);
    }

    var squash = 0;        // > 0 stretched (after a jump), < 0 squashed (after a landing)
    var dustTimer = 0;
    var flash = 0;
    var spawnCount = 0;
    var linesOn = false;

    // Takes a free item from the pool. When the pool is full the effect is skipped, never grown.
    function spawn(kind, x, y, z) {
      for (var i = 0; i < pool.length; i++) {
        var it = pool[i];
        if (it.life > 0) continue;
        it.kind = kind;
        it.max = kind === 1 ? F.POP_LIFE : F.DUST_LIFE;
        it.life = it.max;
        it.vx = ((spawnCount++ % 5) - 2) * 0.35;
        it.mesh.geometry = kind === 1 ? popGeo : dustGeo;
        it.mesh.material = kind === 1 ? popMat : dustMat;
        it.mesh.position.set(x, y, z);
        it.mesh.scale.set(0.01, 0.01, 0.01);
        it.mesh.visible = true;
        return it;
      }
      return null;
    }

    // Called once for each game event (jump, land, coin, crash). s is the current state.
    function event(name, s) {
      var z = -s.dist;
      if (name === 'jump') {
        squash = F.SQUASH_JUMP;
      } else if (name === 'land') {
        squash = -F.SQUASH_LAND;
        spawn(0, s.x - 0.3, 0.12, z + 0.4);
        spawn(0, s.x + 0.3, 0.12, z + 0.4);
      } else if (name === 'coin') {
        spawn(1, s.x, s.y, z);
      } else if (name === 'crash') {
        flash = F.FLASH_LIFE;
      }
    }

    // Runs once per frame. active is true while the run is going; speedShare is 0 to 1 (share of top speed).
    function update(view, dt, reduce, active, speedShare) {
      squash *= Math.exp(-F.SQUASH_DECAY * dt);
      if (ball) {
        var sx = 1 - squash * 0.5;
        ball.scale.set(sx, 1 + squash, sx);
        ball.rotation.z = reduce ? 0 : clamp(-view.vx * F.TILT, -F.TILT_MAX, F.TILT_MAX);
      }

      dustTimer += dt;
      if (active && view.grounded && dustTimer >= F.DUST_EVERY) {
        dustTimer = 0;
        spawn(0, view.x, 0.12, -view.dist + 0.8);
      }

      for (var i = 0; i < pool.length; i++) {
        var it = pool[i];
        if (it.life <= 0) continue;
        it.life -= dt;
        if (it.life <= 0) { it.life = 0; it.mesh.visible = false; continue; }
        var t = it.life / it.max;             // 1 at the start, 0 at the end
        var p = it.mesh.position;
        if (it.kind === 1) {
          it.mesh.scale.setScalar(1.8 * Math.sin(Math.PI * t) + 0.01);
          p.y += 2.0 * dt;
        } else {
          it.mesh.scale.setScalar(Math.max(0.01, t));
          p.x += it.vx * dt;
          p.y += 0.6 * dt;
        }
      }

      if (flash > 0) flash = Math.max(0, flash - dt);
      if (flashEl) {
        var op = (flash / F.FLASH_LIFE) * FLASH_MAX;
        flashEl.style.opacity = String(reduce ? op * 0.5 : op);
        if ((op > 0) === flashEl.hidden) flashEl.hidden = op <= 0;
      }

      var on = !reduce && active && speedShare >= F.SPEED_LINES_FROM;
      if (on !== linesOn) {
        linesOn = on;
        for (var k = 0; k < lines.length; k++) lines[k].visible = on;
      }
      if (on) {
        for (var n = 0; n < lines.length; n++) {
          // Each line streams from ahead of the ball back toward the camera (relative z grows), then starts again.
          var rel = ((view.dist + n * 2) % 12) - 8;
          var side = n % 2 === 0 ? -1 : 1;
          lines[n].position.set(side * (2.6 + (n >> 1) * 0.5), 1.0 + (n % 3) * 0.3, -view.dist + rel);
        }
      }
    }

    return { event: event, update: update, spawnCount: function () { return spawnCount; } };
  }

  return { build: build, LINES: LINES };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Feel;
if (typeof window !== 'undefined') window.G3Feel = G3Feel;
