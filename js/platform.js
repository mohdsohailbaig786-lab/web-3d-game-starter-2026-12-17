'use strict';
// The only place for portal SDK and ad calls. In this starter every call is a no-op stub.
// No script is loaded and no request is made. When a real SDK is added later, it goes here,
// and the terms and privacy pages (with the owner details filled in) come before any upload.
var G3Platform = (function () {
  function no() {}
  function resolvedFalse() { return Promise.resolve(false); }
  return {
    gameplayStart: no,
    gameplayStop: no,
    happyTime: no,
    interstitialBreak: resolvedFalse,
    rewardedBreak: resolvedFalse
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = G3Platform;
if (typeof window !== 'undefined') window.G3Platform = G3Platform;
