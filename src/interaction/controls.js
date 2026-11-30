import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWalkController } from './walk.js';
import { computeColliders } from './collision.js';
import { ORBIT_LIMITS, clampOrbitTarget } from './orbitLimits.js';

export const ORBIT_TARGET = ORBIT_LIMITS.center;

/**
 * Kamera orbit (default) + mode jalan (tombol F). Orbit: damping, target di tengah rumah, tidak bisa masuk atap
 * (jarak min) atau ke bawah tanah.
 * @param {{ buildings?: THREE.Object3D[], onModeChange?: (mode: 'orbit'|'walk') => void }} [options]
 * @returns {{ update(dt), orbit, walk, mode: () => 'orbit'|'walk' }}
 */
export function createCameraControls(camera, renderer, { buildings = [], onModeChange = () => {} } = {}) {
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.target.set(...ORBIT_TARGET);
  orbit.minDistance = ORBIT_LIMITS.minDistance;
  orbit.maxDistance = ORBIT_LIMITS.maxDistance;
  orbit.maxPolarAngle = Math.PI / 2 - 0.05;
  orbit.update();

  const colliders = computeColliders(buildings); // bangunan statis di Tahap 1
  const walk = createWalkController(camera, renderer.domElement, { getColliders: () => colliders });

  walk.onChange((active) => {
    orbit.enabled = !active;
    if (!active) {
      // Posisi kamera dipertahankan; target kembali ke tengah rumah (jarak minimum orbit berlaku lagi).
      orbit.target.set(...ORBIT_TARGET);
      orbit.update();
    }
    onModeChange(active ? 'walk' : 'orbit');
  });

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || e.repeat) return;
    if (walk.isActive()) walk.exit();
    else walk.enter();
  });

  return {
    orbit,
    walk,
    mode: () => (walk.isActive() ? 'walk' : 'orbit'),
    update(dt) {
      if (walk.isActive()) walk.update(dt);
      else {
        orbit.update();
        // Geser dibatasi: target dan kamera dipindah bersama agar kamera tetap di luar bangunan.
        const c = clampOrbitTarget(orbit.target);
        const dx = c.x - orbit.target.x, dy = c.y - orbit.target.y, dz = c.z - orbit.target.z;
        if (dx || dy || dz) {
          orbit.target.set(c.x, c.y, c.z);
          camera.position.x += dx;
          camera.position.y += dy;
          camera.position.z += dz;
        }
      }
    },
  };
}
