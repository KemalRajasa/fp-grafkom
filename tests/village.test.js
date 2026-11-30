import { test, expect } from 'vitest';
import * as THREE from 'three';
import { createVillage, VILLAGE_LAYOUT } from '../src/scene/village.js';
import { shadowFrame } from '../src/scene/shadowFrame.js';
import { computeColliders } from '../src/interaction/collision.js';

const v = createVillage();
const cols = computeColliders(v.buildings);

test('dua bangunan, Lumbung hanya penanda', () => {
  expect(v.buildings.map((b) => b.name)).toEqual(['baleTani', 'baleBonder']);
  const slot = v.group.getObjectByName('slotBaleLumbung');
  expect(slot).toBeDefined();
  expect(slot.children.length).toBeGreaterThan(0);
  slot.traverse((o) => expect(o.userData.id).toBeUndefined());
  expect(v.bounds.containsPoint(new THREE.Vector3(9, 0, 0))).toBe(true);
  const b = new THREE.Box3().setFromObject(slot);
  expect(b.getSize(new THREE.Vector3()).x).toBeCloseTo(4, 6);
  expect(b.getSize(new THREE.Vector3()).z).toBeCloseTo(4, 6);
});

test('bounds memuat semua bangunan', () => {
  for (const building of v.buildings) {
    expect(v.bounds.containsBox(new THREE.Box3().setFromObject(building))).toBe(true);
  }
});

test('rotasi kelipatan 90°', () => {
  for (const e of VILLAGE_LAYOUT) {
    const quarters = e.rotationY / (Math.PI / 2);
    expect(Math.abs(quarters - Math.round(quarters))).toBeLessThan(1e-9);
  }
});

test('fasad menghadap halaman', () => {
  for (const b of v.buildings) {
    const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(b.quaternion);
    const toYard = b.position.clone().negate().normalize();
    expect(facing.dot(toYard)).toBeGreaterThan(0.9);
  }
});

test('jalur ≥ 1 m antar kotak tabrakan; atap tidak bersentuhan', () => {
  expect(cols).toHaveLength(v.buildings.length);
  for (let i = 0; i < cols.length; i++) {
    for (let j = i + 1; j < cols.length; j++) {
      const a = cols[i], b = cols[j];
      const gapX = Math.max(a.minX - b.maxX, b.minX - a.maxX);
      const gapZ = Math.max(a.minZ - b.maxZ, b.minZ - a.maxZ);
      expect(Math.max(gapX, gapZ)).toBeGreaterThanOrEqual(1);
      const full = [v.buildings[i], v.buildings[j]].map((o) => new THREE.Box3().setFromObject(o));
      expect(full[0].intersectsBox(full[1])).toBe(false);
    }
  }
});

test('shadowFrame', () => {
  expect(shadowFrame({ minX: -12, maxX: 12, minZ: -13, maxZ: 4 })).toEqual({ center: [0, 0, -4.5], extent: 15 });
});

test('area bayangan menjangkau semua sudut bangunan desa', () => {
  const { min, max } = v.bounds;
  const { center, extent } = shadowFrame({ minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z });
  for (const building of v.buildings) {
    const b = new THREE.Box3().setFromObject(building);
    for (const x of [b.min.x, b.max.x]) {
      for (const z of [b.min.z, b.max.z]) expect(Math.hypot(x - center[0], z - center[2])).toBeLessThanOrEqual(extent);
    }
  }
});

test('bangunan panggung tanpa Foundation/Walls tetap bertabrakan lewat Structure', () => {
  const b = new THREE.Group();
  for (const n of ['Foundation', 'Structure', 'Walls', 'Roof', 'Interior']) {
    const g = new THREE.Group();
    g.name = n;
    b.add(g);
  }
  const m = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2));
  m.position.y = 0.5;
  b.getObjectByName('Structure').add(m);
  expect(computeColliders([b])).toEqual([{ minX: -1, maxX: 1, minZ: -1, maxZ: 1 }]);
  m.removeFromParent();
  expect(computeColliders([b])).toEqual([]);
});
