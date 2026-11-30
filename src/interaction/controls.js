import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const ORBIT_TARGET = [0, 2, 0];

/**
 * Kamera orbit: damping, target di tengah rumah, tidak bisa masuk atap (jarak min) atau ke bawah tanah.
 * @returns {{ update(dt), orbit }}
 */
export function createCameraControls(camera, renderer) {
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.target.set(...ORBIT_TARGET);
  orbit.minDistance = 7;
  orbit.maxDistance = 40;
  orbit.maxPolarAngle = Math.PI / 2 - 0.05;
  orbit.update();

  return {
    orbit,
    update() {
      orbit.update();
    },
  };
}
