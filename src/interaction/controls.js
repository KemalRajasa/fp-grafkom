import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWalkController, WALK_CONFIG } from './walk.js';
import { computeColliders, resolveMovement } from './collision.js';
import { createWalkWorld } from './walkWorld.js';
import { clampOrbitTarget } from './orbitLimits.js';
import { buildingBoxes, guardCameraY } from './cameraGuard.js';
import { createFlight } from './transition.js';

/** Geser kamera orbit dengan WASD/panah (m/s); Shift = cepat. */
export const ORBIT_PAN = { speed: 4, fastSpeed: 8 };

const PAN_KEYS = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'fast', ShiftRight: 'fast',
};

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
  const world = createWalkWorld(buildings);
  /**
   * Tempat mulai berjalan. Tepat di atas lantai yang boleh diinjak di dalam bangunan (mis. habis menjelajah di atas
   * rumah yang atapnya dipotong) dan langit-langitnya cukup: berdiri di lantai itu. Selain itu didorong keluar dari
   * kotak bangunan dan berdiri di tanah.
   */
  const walkStart = (pos) => {
    const { radius, bounds, eyeHeight, minEye, headClear } = WALK_CONFIG;
    const floor = world.floorAt(pos.x, pos.z, pos.y);
    if (floor.walkable && floor.y > 1e-3) {
      const ceiling = world.ceilingAt(pos.x, pos.z, floor.y + 0.05);
      if (ceiling - floor.y >= minEye + headClear) {
        return { x: pos.x, z: pos.z, y: floor.y, eye: Math.min(floor.y + eyeHeight, ceiling - headClear) };
      }
    }
    const p = resolveMovement(pos, { x: 0, z: 0 }, colliders, radius, bounds);
    return { x: p.x, z: p.z, y: 0, eye: eyeHeight };
  };
  const walk = createWalkController(camera, renderer.domElement, { getWorld: () => world, getStart: walkStart });

  let view = views[0];
  let flight = null;
  let roam = false; // jelajah bebas: batas geser memakai roamOffset (potong atap aktif)
  const pan = { forward: false, back: false, left: false, right: false, fast: false };
  const clearPan = () => { for (const k of Object.keys(pan)) pan[k] = false; };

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
      clearPan();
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

  window.addEventListener('keydown', (e) => {
    const action = PAN_KEYS[e.code];
    if (!action || e.ctrlKey || e.altKey || e.metaKey || walk.isActive()) return;
    pan[action] = true;
  });
  window.addEventListener('keyup', (e) => { if (PAN_KEYS[e.code]) pan[PAN_KEYS[e.code]] = false; });
  window.addEventListener('blur', clearPan);

  /** Geser target dan kamera orbit bersama (jarak tetap) sejauh `dt` detik menurut tombol yang ditahan. */
  function applyPan(dt) {
    const f = (pan.forward ? 1 : 0) - (pan.back ? 1 : 0);
    const s = (pan.right ? 1 : 0) - (pan.left ? 1 : 0);
    if (!f && !s) return;
    const ahead = new THREE.Vector3().subVectors(orbit.target, rig.position).setY(0);
    if (ahead.lengthSq() < 1e-12) return;
    ahead.normalize();
    const right = new THREE.Vector3().crossVectors(ahead, new THREE.Vector3(0, 1, 0));
    const move = ahead.multiplyScalar(f).addScaledVector(right, s).normalize()
      .multiplyScalar((pan.fast ? ORBIT_PAN.fastSpeed : ORBIT_PAN.speed) * Math.min(dt, 0.1));
    orbit.target.add(move);
    rig.position.add(move);
  }

  settle();
  renderOrbit();
  onViewChange(view);

  return {
    orbit,
    walk,
    mode: () => (walk.isActive() ? 'walk' : 'orbit'),
    /** Jelajah bebas: geser WASD sampai roamOffset. Dimatikan di orbit → kamera meluncur kembali ke tampilan. */
    setRoam(on) {
      const was = roam;
      roam = on;
      if (was && !on && !walk.isActive()) flyToView(orbit.target.clone());
    },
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
        applyPan(dt);
        orbit.update();
        // Geser dibatasi: target dan kamera orbit dipindah bersama agar jaraknya tetap.
        const c = clampOrbitTarget(orbit.target, { ...view.limits, maxOffset: roam ? view.limits.roamOffset : view.limits.maxOffset });
        const delta = new THREE.Vector3(c.x, c.y, c.z).sub(orbit.target);
        orbit.target.add(delta);
        rig.position.add(delta);
        if (delta.lengthSq()) rig.lookAt(orbit.target);
        renderOrbit();
      }
    },
  };
}
