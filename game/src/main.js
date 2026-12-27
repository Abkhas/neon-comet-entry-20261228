import { HeadbuttComet60 } from './game60.js';

const params = new URLSearchParams(location.search);
const game = new HeadbuttComet60(
  document.getElementById('gl'),
  document.getElementById('hud'),
  { shot: params.get('shot'), seed: Number(params.get('seed') || 11) },
);
window.__headbuttComet = game; // playtest hook: inspect state, drive frames

if (params.get('shot')) {
  game.frame(0); // one deterministic staged frame for screenshots
} else {
  let last = performance.now();
  const loop = now => {
    game.frame((now - last) / 1000);
    last = now;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
