// Kontrol kamera dijalankan sungguhan (OrbitControls + PointerLockControls) dengan DOM tiruan.
import { test, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createCameraControls } from '../src/interaction/controls.js';
import { WALK_CONFIG } from '../src/interaction/walk.js';
import { createViews } from '../src/interaction/views.js';
import { buildingBoxes, minCameraHeight, GUARD_CONFIG } from '../src/interaction/cameraGuard.js';
import { createVillage } from '../src/scene/village.js';
import { setCutaway } from '../src/interaction/cutaway.js';
import { computeColliders } from '../src/interaction/collision.js';

const village = createVillage();
const views = createViews(village.buildings);
const view = (id) => views.find((v) => v.id === id);
const boxes = buildingBoxes(village.buildings);

function fakeElement() {
  const doc = new EventTarget();
  const el = new EventTarget();
  const lockTo = (target) => {
    doc.pointerLockElement = target;
    doc.dispatchEvent(new Event('pointerlockchange'));
  };
  doc.pointerLockElement = null;
  doc.exitPointerLock = () => lockTo(null);
  return Object.assign(el, {
    style: {}, ownerDocument: doc, clientWidth: 800, clientHeight: 600,
    getRootNode: () => doc,
    requestPointerLock: () => lockTo(el),
  });
}

function setup() {
  globalThis.window = new EventTarget();
  const camera = new THREE.PerspectiveCamera(50, 4 / 3, 0.1, 2000);
  const onModeChange = vi.fn();
  const onViewChange = vi.fn();
  const controls = createCameraControls(camera, { domElement: fakeElement() }, {
    buildings: village.buildings, views, onModeChange, onViewChange,
  });
  const pressF = () => window.dispatchEvent(Object.assign(new Event('keydown'), { code: 'KeyF', repeat: false }));
  const run = (seconds) => { for (let t = 0; t < seconds; t += 1 / 60) controls.update(1 / 60); };
  return { camera, controls, onModeChange, onViewChange, pressF, run };
}

const near = (vec, arr, digits = 6) => arr.forEach((v, i) => expect(vec.toArray()[i]).toBeCloseTo(v, digits));
const lookingAt = (camera, target) => {
  const want = new THREE.Vector3(...target).sub(camera.position).normalize();
  expect(camera.getWorldDirection(new THREE.Vector3()).dot(want)).toBeCloseTo(1, 6);
};

test('awal: tampilan Desa langsung diterapkan, onViewChange sekali', () => {
  const { camera, controls, onViewChange, run } = setup();
  expect(onViewChange.mock.calls.map(([v]) => v.id)).toEqual(['desa']);
  expect(controls.activeView().id).toBe('desa');
  run(0.5);
  near(camera.position, view('desa').position);
  lookingAt(camera, view('desa').target);
  expect(controls.orbit.minDistance).toBe(view('desa').limits.minDistance);
});

test('pilih tampilan: meluncur, orbit mati selama meluncur, batas diterapkan saat selesai', () => {
  const { camera, controls, onViewChange, run } = setup();
  controls.selectView('baleBonder');
  expect(onViewChange.mock.calls.at(-1)[0].id).toBe('baleBonder');
  expect(controls.activeView().id).toBe('baleBonder');
  near(camera.position, view('desa').position);
  run(0.5);
  expect(controls.orbit.enabled).toBe(false);
  expect(camera.position.distanceTo(new THREE.Vector3(...view('baleBonder').position))).toBeGreaterThan(1);
  run(1);
  expect(controls.orbit.enabled).toBe(true);
  near(camera.position, view('baleBonder').position);
  lookingAt(camera, view('baleBonder').target);
  expect(controls.orbit.minDistance).toBe(view('baleBonder').limits.minDistance);
  expect(controls.orbit.maxDistance).toBe(view('baleBonder').limits.maxDistance);
});

test('pilih ulang di tengah luncuran: tanpa lompatan', () => {
  const { camera, controls, run } = setup();
  controls.selectView('baleTani');
  run(0.5);
  const mid = camera.position.clone();
  controls.selectView('baleBonder');
  controls.update(1 / 60);
  expect(camera.position.distanceTo(mid)).toBeLessThan(0.1);
});

test('id tampilan tak dikenal diabaikan', () => {
  const { controls, onViewChange } = setup();
  controls.selectView('tidakAda');
  expect(controls.activeView().id).toBe('desa');
  expect(onViewChange).toHaveBeenCalledTimes(1);
});

test('mode jalan: pilihan tampilan diabaikan', () => {
  const { controls, onModeChange, onViewChange, pressF } = setup();
  pressF();
  expect(controls.mode()).toBe('walk');
  expect(onModeChange).toHaveBeenLastCalledWith('walk');
  controls.selectView('baleBonder');
  expect(controls.activeView().id).toBe('desa');
  expect(onViewChange).toHaveBeenCalledTimes(1);
});

test('F saat meluncur: luncuran dibatalkan, masuk mode jalan', () => {
  const { camera, controls, pressF, run } = setup();
  controls.selectView('baleBonder');
  run(0.3);
  pressF();
  run(1.5);
  expect(controls.mode()).toBe('walk');
  expect(camera.position.y).toBeCloseTo(WALK_CONFIG.eyeHeight, 6);
});

test('keluar mode jalan dari dekat rumah: meluncur kembali ke tampilan aktif tanpa lompatan', () => {
  const { camera, controls, onModeChange, pressF, run } = setup();
  controls.selectView('baleBonder');
  run(1.5);
  camera.position.set(0, 1.6, -4.7); // di bawah tepi atap, tepat di depan Bale Bonder
  pressF();
  run(0.2);
  const walking = camera.position.clone();
  pressF();
  expect(onModeChange).toHaveBeenLastCalledWith('orbit');
  expect(controls.orbit.enabled).toBe(false);
  controls.update(1 / 60);
  expect(camera.position.distanceTo(walking)).toBeLessThan(0.2);
  run(1.5);
  near(camera.position, view('baleBonder').position);
  expect(controls.orbit.enabled).toBe(true);
});

test('penjaga mengangkat kamera di atas tetangga, lalu kamera turun lagi', () => {
  const { camera, controls } = setup();
  const rig = controls.orbit.object;
  expect(rig).not.toBe(camera);
  rig.position.set(0, 3.0, -18); // tepat di belakang Bale Bonder (jarak ≥ minDistance, 3,0 m dalam batas sudut orbit)
  controls.update(1 / 60);
  expect(camera.position.y).toBeGreaterThanOrEqual(minCameraHeight(0, -18, boxes, GUARD_CONFIG) - 1e-9);
  expect(camera.position.y).toBeGreaterThan(4); // jelas terangkat dari 3,0 m
  expect(rig.position.y).toBeCloseTo(3.0, 6);
  lookingAt(camera, view('desa').target);
  rig.position.set(0, 3.0, 14);
  controls.update(1 / 60);
  expect(camera.position.y).toBeCloseTo(3.0, 6);
});

test('geser dibatasi sesuai tampilan aktif; kamera orbit ikut bergeser', () => {
  const { camera, controls } = setup();
  const before = camera.position.clone();
  controls.orbit.target.x += 10;
  controls.orbit.object.position.x += 10;
  controls.update(1 / 60);
  expect(controls.orbit.target.x).toBeCloseTo(view('desa').limits.maxOffset, 6);
  expect(camera.position.x - before.x).toBeCloseTo(view('desa').limits.maxOffset, 6);
});

test('matriks kamera orbit ikut diperbarui (arah geser benar setelah berputar)', () => {
  const { controls, run } = setup();
  controls.selectView('baleTani');
  run(1.5);
  const rig = controls.orbit.object;
  const right = new THREE.Vector3().setFromMatrixColumn(rig.matrix, 0);
  const want = new THREE.Vector3(1, 0, 0).applyQuaternion(rig.quaternion);
  expect(right.distanceTo(want)).toBeLessThan(1e-6);
});

test('sisa gerak damping tidak menggeser tujuan luncuran', () => {
  const { camera, controls, run } = setup();
  controls.orbit._rotateLeft(0.8); // putaran yang belum habis teredam saat tombol ditekan
  controls.selectView('baleBonder');
  run(1.5);
  near(camera.position, view('baleBonder').position);
  run(1);
  near(camera.position, view('baleBonder').position);
});

// --- Masuk mode jalan dari atas rumah (Review Focus 4) ---
const tani = village.buildings.find((b) => b.userData.id === 'baleTani');
const overPetaran = () => tani.localToWorld(new THREE.Vector3(0.1, 4.2, 1.95)); // di atas petaran (melewati atap), di dalam denah

test('F di atas petaran saat atap dipotong: berdiri di lantai itu, posisi xz tetap', () => {
  const { camera, controls, pressF, run } = setup();
  controls.selectView('baleTani');
  run(1.5);
  setCutaway(village.buildings, true);
  try {
    const p = overPetaran();
    camera.position.copy(p);
    pressF();
    expect(controls.mode()).toBe('walk');
    expect(camera.position.y).toBeCloseTo(0.6 * tani.scale.y + WALK_CONFIG.eyeHeight, 1);
    expect(camera.position.x).toBeCloseTo(p.x, 2);
    expect(camera.position.z).toBeCloseTo(p.z, 2);
  } finally {
    setCutaway(village.buildings, false);
  }
});

test('F di atas atap yang masih terlihat: didorong ke luar bangunan, mata setinggi tanah + 1,6', () => {
  const { camera, controls, pressF, run } = setup();
  controls.selectView('baleTani');
  run(1.5);
  camera.position.copy(overPetaran());
  pressF();
  expect(camera.position.y).toBeCloseTo(WALK_CONFIG.eyeHeight, 6);
  const box = computeColliders([tani])[0];
  const { x, z } = camera.position;
  const inside = x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ;
  expect(inside).toBe(false);
});

// --- WASD menggeser kamera di mode orbit; free roam saat atap dipotong ---
const key = (type, code, extra = {}) => window.dispatchEvent(Object.assign(new Event(type), { code, repeat: false, ...extra }));
const horizontal = (v) => new THREE.Vector3(v.x, 0, v.z);

function taniReady() {
  const s = setup();
  s.controls.selectView('baleTani');
  s.run(1.5);
  return s;
}

test('WASD: tahan W menggeser target searah hadap kamera sampai batas maxOffset; jarak ke kamera tetap', () => {
  const { controls, camera, run } = taniReady();
  const w = view('baleTani');
  const dist = controls.orbit.object.position.distanceTo(controls.orbit.target);
  const facing = horizontal(controls.orbit.target.clone().sub(controls.orbit.object.position)).normalize();
  key('keydown', 'KeyW');
  run(2);
  key('keyup', 'KeyW');
  const moved = horizontal(controls.orbit.target).sub(new THREE.Vector3(w.limits.center[0], 0, w.limits.center[2]));
  expect(moved.length()).toBeCloseTo(w.limits.maxOffset, 6);
  expect(moved.normalize().dot(facing)).toBeGreaterThan(0.99);
  expect(controls.orbit.object.position.distanceTo(controls.orbit.target)).toBeCloseTo(dist, 6);
  expect(camera.position.distanceTo(controls.orbit.target)).toBeGreaterThan(0);
});

test('WASD: A/D menggeser ke kiri/kanan layar, Shift lebih cepat', () => {
  const { controls, run } = taniReady();
  const right = horizontal(controls.orbit.target.clone().sub(controls.orbit.object.position)).normalize().cross(new THREE.Vector3(0, 1, 0));
  const start = controls.orbit.target.clone();
  key('keydown', 'KeyD');
  run(0.1);
  key('keyup', 'KeyD');
  const normal = controls.orbit.target.clone().sub(start);
  expect(normal.normalize().dot(right)).toBeGreaterThan(0.99);
  const slow = controls.orbit.target.distanceTo(start);
  const mid = controls.orbit.target.clone();
  key('keydown', 'ShiftLeft');
  key('keydown', 'KeyA');
  run(0.1);
  key('keyup', 'KeyA');
  key('keyup', 'ShiftLeft');
  expect(controls.orbit.target.distanceTo(mid)).toBeGreaterThan(slow * 1.5);
});

test('setRoam(true): geser sampai roamOffset; setRoam(false): kamera meluncur kembali ke tampilan', () => {
  const { controls, camera, run } = taniReady();
  const w = view('baleTani');
  controls.setRoam(true);
  key('keydown', 'KeyW');
  run(2);
  key('keyup', 'KeyW');
  const center = new THREE.Vector3(w.limits.center[0], controls.orbit.target.y, w.limits.center[2]);
  expect(controls.orbit.target.distanceTo(center)).toBeCloseTo(w.limits.roamOffset, 5);
  controls.setRoam(false);
  expect(controls.orbit.enabled).toBe(false);
  run(3);
  near(controls.orbit.target, w.target, 3);
  near(camera.position, w.position, 3);
  expect(controls.orbit.enabled).toBe(true);
});

test('WASD tidak menggeser kamera orbit di mode jalan, dan tombol tertahan dibersihkan saat masuk mode jalan', () => {
  const { controls, pressF, run } = taniReady();
  key('keydown', 'KeyW'); // tertahan saat F ditekan
  pressF();
  expect(controls.mode()).toBe('walk');
  const target = controls.orbit.target.clone();
  run(0.5);
  expect(controls.orbit.target.distanceTo(target)).toBe(0);
  key('keyup', 'KeyW');
  pressF(); // keluar
  run(2);
  const settled = controls.orbit.target.clone();
  run(1);
  expect(controls.orbit.target.distanceTo(settled)).toBeLessThan(1e-9); // W lama tidak terbawa keluar
});

test('setRoam(false) saat berjalan tidak meluncurkan kamera', () => {
  const { camera, controls, pressF, run } = taniReady();
  controls.setRoam(true);
  pressF();
  const at = camera.position.clone();
  controls.setRoam(false);
  run(0.5);
  expect(camera.position.distanceTo(at)).toBeLessThan(1e-6);
  expect(controls.mode()).toBe('walk');
});
