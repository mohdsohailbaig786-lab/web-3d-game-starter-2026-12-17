Vendored files
==============

three.min.js
  three.js version 0.160.1, the single-file UMD build (it sets a global THREE).
  Copied unchanged from the npm package "three" at version 0.160.1, file build/three.min.js.
  Licence: MIT. The full licence text is in three-LICENSE.txt next to it.

Why a copy is kept here
  The game loads this one file from the same folder, so it works without an
  internet connection and does not depend on a CDN.

Note for the console
  This UMD build prints a deprecation warning in the browser console when it loads.
  That warning is harmless for this starter. The fix would be moving to the ES module
  build, which means changing how the game files are loaded.

To update three.js
  Replace three.min.js with the UMD build from a newer release, check that the game still
  runs, and update the version above and in the README.
