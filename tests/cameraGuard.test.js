import { test, expect } from 'vitest';
import * as THREE from 'three';
import { createVillage } from '../src/scene/village.js';
import { createViews } from '../src/interaction/views.js';
import { buildingBoxes, minCameraHeight, guardCameraY, GUARD_CONFIG } from '../src/interaction/cameraGuard.js';
import { createTransition } from '../src/interaction/transition.js';

const B = { minX: -1, maxX: 1, minZ: -1, maxZ: 1, maxY: 5 };
const v = createVillage();
const boxes = buildingBoxes(v.buildings);

test('di atas kotak', () => expect(minCameraHeight(0, 0, [B], GUARD_CONFIG)).toBeCloseTo(5.3, 9));

test('jauh → tinggi tanah', () => expect(minCameraHeight(10, 0, [B], GUARD_CONFIG)).toBe(0.3));

test('tidak menurunkan kamera', () => expect(guardCameraY({ x: 0, y: 20, z: 0 }, [B], GUARD_CONFIG)).toBe(20));

test('kontinu', () => {
  let prev = minCameraHeight(-6, 0.5, [B], GUARD_CONFIG);
  for (let x = -6; x <= 6; x += 0.01) {
    const h = minCameraHeight(x, 0.5, [B], GUARD_CONFIG);
    expect(Math.abs(h - prev)).toBeLessThan(0.1);
    prev = h;
  }
});

test('hasil tidak pernah di dalam bangunan desa', () => {
  const full = v.buildings.map((b) => new THREE.Box3().setFromObject(b));
  const p = new THREE.Vector3();
  let inside = 0;
  for (let x = -16; x <= 16; x += 0.5) {
    for (let z = -18; z <= 10; z += 0.5) {
      for (let y = 0.5; y <= 7; y += 0.5) {
        p.set(x, guardCameraY({ x, y, z }, boxes, GUARD_CONFIG), z);
        if (full.some((b) => b.containsPoint(p))) inside++;
      }
    }
  }
  expect(inside).toBe(0);
});

test('tidak mengganggu posisi awal tiap tampilan', () => {
  for (const w of createViews(v.buildings)) {
    const [x, y, z] = w.position;
    expect(guardCameraY({ x, y, z }, boxes, GUARD_CONFIG)).toBe(y);
  }
});

const A = { position: [0, 0, 0], target: [0, 0, 0] };
const Z = { position: [10, 2, 0], target: [0, 2, 0] };

test('transisi: ujung tepat dan tengah', () => {
  const t = createTransition(A, Z, 1);
  expect(t.step(0).position).toEqual([0, 0, 0]);
  expect(t.step(0.5).position[0]).toBeCloseTo(5, 9);
  const end = t.step(0.5);
  expect(end.done).toBe(true);
  expect(end.position).toEqual([10, 2, 0]);
});

test('transisi: gerak monoton', () => {
  const t = createTransition(A, Z, 1);
  let prev = 0;
  for (let i = 0; i < 100; i++) {
    const x = t.step(0.013).position[0];
    expect(x).toBeGreaterThanOrEqual(prev);
    prev = x;
  }
  expect(prev).toBe(10);
});

test('frame panjang tidak melewati tujuan', () => {
  expect(createTransition(A, Z, 1).step(30)).toEqual({ position: [10, 2, 0], target: [0, 2, 0], done: true });
});

test('pilih ulang di tengah jalan mulai dari posisi saat itu', () => {
  const mid = createTransition(A, Z, 1).step(0.3);
  expect(createTransition(mid, A, 1).step(0).position).toEqual(mid.position);
});
