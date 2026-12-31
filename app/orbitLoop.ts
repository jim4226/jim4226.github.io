import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// Both viewers are still by default. Schedule a frame for changes to the
// model, size or camera. OrbitControls emits changes while damping settles.
export function orbitLoop(controls: OrbitControls, guidedMotion: boolean, draw: () => void) {
  const allowMotion = guidedMotion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0;
  let rotationUntil = 0;
  function requestRender() {
    if (!frame) frame = window.requestAnimationFrame(render);
  }
  function render(now: number) {
    frame = 0;
    controls.autoRotate = now < rotationUntil;
    controls.update();
    draw();
    if (controls.autoRotate) requestRender();
  }
  function stopRotation() {
    rotationUntil = 0;
    controls.autoRotate = false;
  }
  function kickRotation() {
    if (!allowMotion) return;
    rotationUntil = performance.now() + 4500;
    requestRender();
  }
  controls.addEventListener("change", requestRender);
  controls.addEventListener("start", stopRotation);
  return {
    requestRender, kickRotation, stopRotation,
    dispose() {
      window.cancelAnimationFrame(frame);
      controls.removeEventListener("start", stopRotation);
      controls.removeEventListener("change", requestRender);
    },
  };
}
