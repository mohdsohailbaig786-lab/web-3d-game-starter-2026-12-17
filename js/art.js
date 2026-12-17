'use strict';
// Procedural low-poly art. Every shape is built from THREE geometry in code, so there are no
// model or texture files. Meshes are created once and reused (a pool), so nothing is allocated
// per frame. The track rows are drawn from a small pool of slots that slide with the ball.
var G3Art = (function () {
  var POOL_ROWS = 20;      // rows drawn at once
  var BEHIND_ROWS = 2;     // rows kept behind the ball
  var TREE_X = 4.6;        // side trees, outside the track

  // Quality presets. Antialias is set when the renderer is made, so it needs a page reload.
  var QUALITY = {
    low: { pixelRatioCap: 1, shadows: false, mapSize: 512 },
    medium: { pixelRatioCap: 1.5, shadows: true, mapSize: 1024 },
    high: { pixelRatioCap: 2, shadows: true, mapSize: 2048 }
  };

  function build(THREE, scene, C) {
    var K = C || G3Rules.C;
    var root = new THREE.Group();
    scene.add(root);

    var hemi = new THREE.HemisphereLight(0xcfeeff, 0x223322, 0.9);
    var sun = new THREE.DirectionalLight(0xffffff, 1.1);
    sun.position.set(-6, 12, 8);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 40;
    sun.castShadow = false;
    scene.add(hemi);
    scene.add(sun);
    scene.add(sun.target);

    var mats = {
      ball: new THREE.MeshStandardMaterial({ color: 0x6fe3ff, roughness: 0.4, metalness: 0.1, flatShading: true }),
      tileA: new THREE.MeshStandardMaterial({ color: 0x2f5d50, roughness: 0.9, flatShading: true }),
      tileB: new THREE.MeshStandardMaterial({ color: 0x3a6e5c, roughness: 0.9, flatShading: true }),
      block: new THREE.MeshStandardMaterial({ color: 0xd9534f, roughness: 0.7, flatShading: true }),
      coin: new THREE.MeshStandardMaterial({ color: 0xffd34d, emissive: 0x553300, roughness: 0.3, metalness: 0.3, flatShading: true }),
      tree: new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.8, flatShading: true })
    };
    var geo = {
      ball: new THREE.IcosahedronGeometry(K.BALL_R, 1),
      tile: new THREE.BoxGeometry(6.4, 0.4, 6),
      block: new THREE.BoxGeometry(1.5, K.BLOCK_H, 1.5),
      coin: new THREE.OctahedronGeometry(0.3, 0),
      tree: new THREE.ConeGeometry(0.6, 1.8, 5)
    };

    var ball = new THREE.Mesh(geo.ball, mats.ball);
    root.add(ball);

    var slots = [];
    var all = [];
    function mesh(g, m) {
      var o = new THREE.Mesh(g, m);
      root.add(o);
      all.push(o);
      return o;
    }
    for (var k = 0; k < POOL_ROWS; k++) {
      var slot = {
        index: -1,
        seed: -1,
        cells: null,
        tile: mesh(geo.tile, mats.tileA),
        blocks: [mesh(geo.block, mats.block), mesh(geo.block, mats.block), mesh(geo.block, mats.block)],
        coins: [mesh(geo.coin, mats.coin), mesh(geo.coin, mats.coin), mesh(geo.coin, mats.coin)],
        trees: [mesh(geo.tree, mats.tree), mesh(geo.tree, mats.tree)]
      };
      slots.push(slot);
    }

    function setShadows(on) {
      ball.castShadow = on;
      all.forEach(function (o) { o.castShadow = on; o.receiveShadow = on; });
    }

    // Sets the drawn state for the chosen quality: shadows on or off, and the map size.
    function applyQuality(name) {
      var q = QUALITY[name] || QUALITY.medium;
      setShadows(q.shadows);
      sun.castShadow = q.shadows;
      if (sun.shadow.mapSize.x !== q.mapSize) {
        sun.shadow.mapSize.set(q.mapSize, q.mapSize);
        if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      }
      return q;
    }

    function setRow(slot, idx, state, reduce) {
      if (slot.index !== idx || slot.seed !== state.seed) {
        slot.index = idx;
        slot.seed = state.seed;
        slot.cells = G3Track.rowAt(state.seed, idx);
        var z = G3Track.rowZ(idx);
        slot.tile.position.set(0, -0.2, z);
        slot.tile.material = idx % 2 === 0 ? mats.tileA : mats.tileB;
        for (var l = 0; l < 3; l++) {
          var x = G3Rules.laneX(l - 1);
          slot.blocks[l].position.set(x, K.BLOCK_H / 2, z);
          slot.coins[l].position.set(x, 0.7, z);
        }
        var side = idx % 2 === 0;
        slot.trees[0].position.set(-TREE_X, 0.9, z);
        slot.trees[1].position.set(TREE_X, 0.9, z);
        slot.trees[0].visible = side && idx >= G3Track.SAFE_ROWS;
        slot.trees[1].visible = side && idx >= G3Track.SAFE_ROWS;
      }
      for (var c = 0; c < 3; c++) {
        slot.blocks[c].visible = slot.cells[c] === 'block';
        var key = slot.index * 3 + c;   // same key as G3Rules: row * 3 + lane + 1, lane = c - 1
        var coin = slot.coins[c];
        coin.visible = slot.cells[c] === 'coin' && !state.collected[key];
        coin.position.y = 0.7 + (reduce ? 0 : Math.sin(state.t * 4 + c) * 0.08);
        coin.rotation.y = reduce ? 0 : state.t * 3;
      }
    }

    // Draws the state. Called once per frame. at is where the ball is drawn ({ x, y, dist }), which can be
    // a blend between two logic steps; the rest (track, coins) comes from state.
    function update(state, reduce, at) {
      var p = at || state;
      ball.position.set(p.x, p.y, -p.dist);
      ball.rotation.x = p.dist / K.BALL_R;   // rolls without slipping
      var base = Math.max(0, Math.round(p.dist / G3Track.ROW_SPACING) - BEHIND_ROWS);
      for (var k = 0; k < slots.length; k++) setRow(slots[k], base + k, state, reduce);
      sun.position.set(-6 + p.x * 0.5, 12, 8 - p.dist);
      sun.target.position.set(p.x, 0, -p.dist);
    }

    function dispose() {
      scene.remove(root);
      scene.remove(hemi);
      scene.remove(sun);
      scene.remove(sun.target);
      geo.ball.dispose(); geo.tile.dispose(); geo.block.dispose(); geo.coin.dispose(); geo.tree.dispose();
      mats.ball.dispose(); mats.tileA.dispose(); mats.tileB.dispose();
      mats.block.dispose(); mats.coin.dispose(); mats.tree.dispose();
    }

    applyQuality('medium');
    return {
      update: update,
      applyQuality: applyQuality,
      dispose: dispose,
      ball: ball,
      meshCount: all.length + 1
    };
  }

  return { QUALITY: QUALITY, POOL_ROWS: POOL_ROWS, build: build };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Art;
if (typeof window !== 'undefined') window.G3Art = G3Art;
