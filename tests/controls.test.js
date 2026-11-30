// Kontrol kamera dijalankan sungguhan (OrbitControls + PointerLockControls) dengan DOM tiruan.
import { test, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createCameraControls } from '../src/interaction/controls.js';
import { createViews } from '../src/interaction/views.js';
import { buildingBoxes, minCameraHeight, GUARD_CONFIG } from '../src/interaction/cameraGuard.js';
import { createVillage } from '../src/scene/village.js';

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
  controls.selectView('baleBonter');
  expect(onViewChange.mock.calls.at(-1)[0].id).toBe('baleBonter');
  expect(controls.activeView().id).toBe('baleBonter');
  near(camera.position, view('desa').position);
  run(0.5);
  expect(controls.orbit.enabled).toBe(false);
  expect(camera.position.distanceTo(new THREE.Vector3(...view('baleBonter').position))).toBeGreaterThan(1);
  run(1);
  expect(controls.orbit.enabled).toBe(true);
  near(camera.position, view('baleBonter').position);
  lookingAt(camera, view('baleBonter').target);
  expect(controls.orbit.minDistance).toBe(view('baleBonter').limits.minDistance);
  expect(controls.orbit.maxDistance).toBe(view('baleBonter').limits.maxDistance);
});

test('pilih ulang di tengah luncuran: tanpa lompatan', () => {
  const { camera, controls, run } = setup();
  controls.selectView('baleTani');
  run(0.5);
  const mid = camera.position.clone();
  controls.selectView('baleBonter');
  controls.update(1 / 60);
  expect(camera.position.distanceTo(mid)).toBeLessThan(0.1);
});

test('id tampilan tak dikenal diabaikan', () => {
  const { controls, onViewChange } = setup();
  controls.selectView('baleLumbung');
  expect(controls.activeView().id).toBe('desa');
  expect(onViewChange).toHaveBeenCalledTimes(1);
});

test('mode jalan: pilihan tampilan diabaikan', () => {
  const { controls, onModeChange, onViewChange, pressF } = setup();
  pressF();
  expect(controls.mode()).toBe('walk');
  expect(onModeChange).toHaveBeenLastCalledWith('walk');
  controls.selectView('baleBonter');
  expect(controls.activeView().id).toBe('desa');
  expect(onViewChange).toHaveBeenCalledTimes(1);
});

test('F saat meluncur: luncuran dibatalkan, masuk mode jalan', () => {
  const { camera, controls, pressF, run } = setup();
  controls.selectView('baleBonter');
  run(0.3);
  pressF();
  run(1.5);
  expect(controls.mode()).toBe('walk');
  expect(camera.position.y).toBeCloseTo(1.6, 6);
});

test('keluar mode jalan dari dekat rumah: meluncur kembali ke tampilan aktif tanpa lompatan', () => {
  const { camera, controls, onModeChange, pressF, run } = setup();
  controls.selectView('baleBonter');
  run(1.5);
  camera.position.set(0, 1.6, -4.7); // di bawah tepi atap, tepat di depan Bale Bonter
  pressF();
  run(0.2);
  const walking = camera.position.clone();
  pressF();
  expect(onModeChange).toHaveBeenLastCalledWith('orbit');
  expect(controls.orbit.enabled).toBe(false);
  controls.update(1 / 60);
  expect(camera.position.distanceTo(walking)).toBeLessThan(0.2);
  run(1.5);
  near(camera.position, view('baleBonter').position);
  expect(controls.orbit.enabled).toBe(true);
});

test('penjaga mengangkat kamera di atas tetangga, lalu kamera turun lagi', () => {
  const { camera, controls } = setup();
  const rig = controls.orbit.object;
  expect(rig).not.toBe(camera);
  rig.position.set(0, 2.5, -15); // tepat di belakang Bale Bonter (2,5 m masih dalam batas sudut orbit)
  controls.update(1 / 60);
  expect(camera.position.y).toBeGreaterThanOrEqual(minCameraHeight(0, -15, boxes, GUARD_CONFIG) - 1e-9);
  expect(camera.position.y).toBeGreaterThan(3); // jelas terangkat dari 2,5 m
  expect(rig.position.y).toBeCloseTo(2.5, 6);
  lookingAt(camera, view('desa').target);
  rig.position.set(0, 2.5, 12);
  controls.update(1 / 60);
  expect(camera.position.y).toBeCloseTo(2.5, 6);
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
  controls.selectView('baleBonter');
  run(1.5);
  near(camera.position, view('baleBonter').position);
  run(1);
  near(camera.position, view('baleBonter').position);
});
