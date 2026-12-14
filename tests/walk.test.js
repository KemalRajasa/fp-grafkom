import { test, expect } from 'vitest';
import * as THREE from 'three';
import { updateWalkState, WALK_CONFIG, levelCamera } from '../src/interaction/walk.js';
import { boxWorld } from '../src/interaction/walkWorld.js';

const C = WALK_CONFIG;
const S0 = { x: 0, z: 10, y: 0, eye: 1.6, vx: 0, vz: 0 };
const OPEN = boxWorld([]);
const NONE = { forward: false, back: false, left: false, right: false, run: false, yaw: 0 };
const fwd = { ...NONE, forward: true };

test('konfigurasi sesuai spesifikasi', () => {
  expect(C).toMatchObject({
    eyeHeight: 1.53, walkSpeed: 3.2, runSpeed: 6.0, accel: 24, radius: 0.28, maxDt: 0.1,
    maxStep: 0.48, kneeOffset: 0.05, headClear: 0.12, minEye: 0.6, eyeRate: 14, sideRay: 0.5,
  });
});

test('maju ke −Z, bertahap menuju walkSpeed', () => {
  const s = updateWalkState(S0, fwd, 0.05, C, OPEN);
  expect(s.z).toBeLessThan(10);
  expect(Math.abs(s.vz)).toBeLessThan(C.walkSpeed);
  let t = S0;
  for (let i = 0; i < 100; i++) t = updateWalkState(t, fwd, 0.016, C, OPEN);
  expect(Math.abs(t.vz)).toBeCloseTo(C.walkSpeed, 2);
});

test('yaw memutar arah maju (yaw π/2 → maju ke −X)', () => {
  let t = S0;
  for (let i = 0; i < 100; i++) t = updateWalkState(t, { ...fwd, yaw: Math.PI / 2 }, 0.016, C, OPEN);
  expect(t.vx).toBeCloseTo(-C.walkSpeed, 2);
  expect(t.vz).toBeCloseTo(0, 2);
});

test('lepas tombol → berhenti halus', () => {
  let t = { ...S0, vz: -1.4 };
  const one = updateWalkState(t, NONE, 0.016, C, OPEN);
  expect(Math.abs(one.vz)).toBeGreaterThan(0.5);
  for (let i = 0; i < 120; i++) t = updateWalkState(t, NONE, 0.016, C, OPEN);
  expect(Math.abs(t.vz)).toBeLessThan(0.01);
});

test('lonjakan dt di-clamp', () => {
  const s = updateWalkState({ ...S0, vz: -3 }, { ...fwd, run: true }, 5, C, OPEN);
  expect(Math.abs(s.z - 10)).toBeLessThanOrEqual(C.runSpeed * C.maxDt + 1e-9);
});

test('diagonal tidak lebih cepat', () => {
  let t = S0;
  for (let i = 0; i < 200; i++) t = updateWalkState(t, { ...fwd, right: true }, 0.016, C, OPEN);
  expect(Math.hypot(t.vx, t.vz)).toBeCloseTo(C.walkSpeed, 2);
});

test('tertahan dinding, kecepatan sumbu itu nol', () => {
  const box = { minX: -1, maxX: 1, minZ: -1, maxZ: 1 };
  let t = { x: 0, z: 1.35, y: 0, eye: C.eyeHeight, vx: 0, vz: 0 };
  for (let i = 0; i < 30; i++) t = updateWalkState(t, fwd, 0.016, C, boxWorld([box]));
  // Sinar badan: berhenti dalam satu langkah dari jarak radius, tidak pernah menembus.
  expect(t.z).toBeGreaterThanOrEqual(1 + C.radius - 1e-9);
  expect(t.z).toBeLessThan(1 + C.radius + 0.03);
  expect(t.vz).toBe(0);
  expect(t.y).toBe(0);
  expect(t.eye).toBeCloseTo(C.eyeHeight, 6);
});

test('levelCamera: arah hadap dipertahankan saat kamera orbit (urutan XYZ) diratakan', () => {
  for (const pos of [[0, 4, -12], [-8, 4, -11], [8, 4, 11]]) {
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(...pos);
    cam.lookAt(0, 2, 0);
    const before = new THREE.Vector3();
    cam.getWorldDirection(before);
    levelCamera(cam);
    const after = new THREE.Vector3();
    cam.getWorldDirection(after);
    expect(after.y).toBeCloseTo(0, 6);
    const h = new THREE.Vector2(before.x, before.z).normalize();
    expect(after.x).toBeCloseTo(h.x, 6);
    expect(after.z).toBeCloseTo(h.y, 6);
  }
});
