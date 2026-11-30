import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWalkController } from './walk.js';
import { computeColliders } from './collision.js';
import { clampOrbitTarget } from './orbitLimits.js';
import { buildingBoxes, guardCameraY } from './cameraGuard.js';
import { createFlight } from './transition.js';

const WALK_EXIT_LOOK = 5; // m: titik pandang awal di depan kamera saat meluncur keluar dari mode jalan

/**
 * Kamera: orbit per tampilan (Desa atau satu bangunan), luncuran antar-tampilan, dan mode jalan (tombol F).
 *
 * OrbitControls menggerakkan kamera bayangan (`orbit.object`), bukan kamera yang dirender. Tinggi tambahan dari
 * penjaga kamera hanya dipakai saat merender, jadi kamera turun lagi setelah melewati atap bangunan.
 *
 * @param {{ buildings?: THREE.Object3D[], views: object[], onModeChange?: (mode: 'orbit'|'walk') => void,
 *   onViewChange?: (view: object) => void }} options  views = hasil createViews; yang pertama dipakai di awal
 * @returns {{ update(dt), selectView(id), activeView(), orbit, walk, mode: () => 'orbit'|'walk' }}
 */
export function createCameraControls(
  camera,
  renderer,
  { buildings = [], views, onModeChange = () => {}, onViewChange = () => {} },
) {
  const rig = camera.clone();
  const orbit = new OrbitControls(rig, renderer.domElement);
  orbit.enableDamping = true;
  orbit.maxPolarAngle = Math.PI / 2 - 0.05;

  const boxes = buildingBoxes(buildings); // bangunan statis
  const colliders = computeColliders(buildings);
  const walk = createWalkController(camera, renderer.domElement, { getColliders: () => colliders });

  let view = views[0];
  let flight = null;

  /** Taruh kamera orbit di posisi awal tampilan aktif, dengan batas tampilan itu. */
  function settle() {
    // Buang sisa gerak teredam (putar/geser) agar tidak menggeser posisi awal tampilan.
    orbit.enableDamping = false;
    orbit.update();
    orbit.enableDamping = true;
    rig.position.set(...view.position);
    orbit.target.set(...view.target);
    orbit.minDistance = view.limits.minDistance;
    orbit.maxDistance = view.limits.maxDistance;
    orbit.update();
    rig.updateMatrix();
  }

  /** Gambar dari posisi orbit, dinaikkan bila perlu agar tidak menembus bangunan. */
  function renderOrbit() {
    rig.updateMatrix(); // dipakai OrbitControls untuk arah geser
    camera.position.copy(rig.position);
    camera.position.y = guardCameraY(camera.position, boxes);
    camera.lookAt(orbit.target);
  }

  /** Meluncur dari posisi saat ini ke posisi awal tampilan aktif. */
  function flyToView(target) {
    orbit.enabled = false;
    orbit.target.copy(target);
    flight = createFlight({ position: camera.position.toArray(), target: target.toArray() }, view, boxes);
  }

  walk.onChange((active) => {
    if (active) {
      flight = null;
      orbit.enabled = false;
    } else {
      const ahead = camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(WALK_EXIT_LOOK);
      flyToView(ahead.add(camera.position));
    }
    onModeChange(active ? 'walk' : 'orbit');
  });

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || e.repeat) return;
    if (walk.isActive()) walk.exit();
    else walk.enter();
  });

  settle();
  renderOrbit();
  onViewChange(view);

  return {
    orbit,
    walk,
    mode: () => (walk.isActive() ? 'walk' : 'orbit'),
    activeView: () => view,
    /** Diabaikan saat mode jalan atau bila id tidak dikenal. */
    selectView(id) {
      const next = views.find((v) => v.id === id);
      if (walk.isActive() || !next) return;
      view = next;
      onViewChange(view);
      flyToView(orbit.target.clone());
    },
    update(dt) {
      if (walk.isActive()) {
        walk.update(dt);
      } else if (flight) {
        const step = flight.step(dt);
        orbit.target.set(...step.target);
        camera.position.set(...step.position);
        camera.lookAt(orbit.target);
        if (step.done) {
          flight = null;
          settle();
          orbit.enabled = true;
        }
      } else {
        orbit.update();
        // Geser dibatasi: target dan kamera orbit dipindah bersama agar jaraknya tetap.
        const c = clampOrbitTarget(orbit.target, view.limits);
        const delta = new THREE.Vector3(c.x, c.y, c.z).sub(orbit.target);
        orbit.target.add(delta);
        rig.position.add(delta);
        if (delta.lengthSq()) rig.lookAt(orbit.target);
        renderOrbit();
      }
    },
  };
}
