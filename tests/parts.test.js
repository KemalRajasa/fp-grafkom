import { test, expect } from 'vitest';
import * as THREE from 'three';
import { createRoofMesh } from '../src/shared/thatch.js';
import { createInstancedBoxes, createInstancedCylinders } from '../src/shared/post.js';
import { createVessel } from '../src/shared/vessel.js';
import { placeWallPanel } from '../src/shared/wallPanel.js';
import { namedGroup, box, meshFromPart } from '../src/shared/parts.js';
import { getMaterials } from '../src/shared/materials.js';
import { buildPyramidRoofData } from '../src/shared/roofMath.js';

const PYRAMID = { eaveHalf: 3.9, topHalf: 1, eaveY: 1.9, topY: 3.9, thickness: 0.2 };

test('createRoofMesh limas: cap ada, tanpa gable', () => {
  const g = createRoofMesh(buildPyramidRoofData(PYRAMID), getMaterials(), { id: 'atap' });
  expect(g.children.map((c) => c.name)).toEqual(['top', 'cap', 'bottom', 'band']);
  expect(g.getObjectByName('cap').material).toBe(getMaterials().thatch);
  expect(g.getObjectByName('cap').userData.id).toBe('atap');
});

test('namedGroup dan box', () => {
  expect(namedGroup('Walls').name).toBe('Walls');
  const m = box(2, 1, 0.5, getMaterials().wood, [1, 2, 3], { id: 'tiang' });
  expect(m.position.toArray()).toEqual([1, 2, 3]);
  expect(m.castShadow && m.receiveShadow).toBe(true);
  expect(m.userData.id).toBe('tiang');
  expect(Math.max(...m.geometry.attributes.uv.array)).toBeCloseTo(2, 6);
});

test('meshFromPart: normal dihitung, bayangan, userData disalin', () => {
  const ud = { id: 'pondasi' };
  const m = meshFromPart(buildPyramidRoofData(PYRAMID).top, getMaterials().wood, ud);
  expect(m.geometry.attributes.normal).toBeDefined();
  expect(m.castShadow && m.receiveShadow).toBe(true);
  expect(m.userData).toEqual(ud);
  expect(m.userData).not.toBe(ud);
});

test('balok ber-arah: sumbu panjang mengikuti direction, tidak terpuntir', () => {
  const m = createInstancedBoxes([{ position: [0, 0, 0], size: [0.1, 0.2, 2], direction: [1, 0, 0] }], getMaterials().wood);
  const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
  expect(s.x).toBeCloseTo(2, 6);
  expect(s.y).toBeCloseTo(0.2, 6);
  expect(s.z).toBeCloseTo(0.1, 6);
  const t = createInstancedBoxes([{ position: [0, 0, 0], size: [1, 1, 1], direction: [0.48, 0.6, 0.64] }], getMaterials().wood);
  const mat = new THREE.Matrix4();
  t.getMatrixAt(0, mat);
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
  mat.extractBasis(x, y, z);
  expect(z.dot(new THREE.Vector3(0.48, 0.6, 0.64))).toBeCloseTo(1, 6);
  expect(x.y).toBeCloseTo(0, 6);
  expect(y.y).toBeGreaterThan(0);
});

test('item tanpa direction tetap tegak setelah item ber-arah', () => {
  const m = createInstancedBoxes(
    [
      { position: [0, 0, 0], size: [1, 1, 1], direction: [1, 0, 0] },
      { position: [0, 0, 0], size: [1, 2, 3] },
    ],
    getMaterials().wood,
  );
  const mat = new THREE.Matrix4();
  m.getMatrixAt(1, mat);
  expect(mat.elements).toEqual(new THREE.Matrix4().makeScale(1, 2, 3).elements);
});

test('placeWallPanel: muka luar di center, menghadap facing', () => {
  const g = placeWallPanel('right', [3, 0, 0], { width: 2, height: 1, thickness: 0.05, openings: [], material: getMaterials().bamboo, userData: {} });
  const b = new THREE.Box3().setFromObject(g);
  expect(b.max.x).toBeCloseTo(3, 6);
  expect(b.min.x).toBeCloseTo(2.95, 6);
  expect(b.max.z).toBeCloseTo(1, 6);
});

test('createInstancedCylinders: sumbu mengikuti direction, default tegak', () => {
  const m = createInstancedCylinders(
    [{ position: [1, 2, 3], radius: 0.1, length: 2, direction: [1, 0, 0] }], getMaterials().wood, { id: 'x' },
  );
  expect(m.isInstancedMesh).toBe(true);
  expect(m.count).toBe(1);
  expect(m.userData.id).toBe('x');
  expect(m.castShadow).toBe(true);
  const b = new THREE.Box3().setFromObject(m);
  [0, 1.9, 2.9].forEach((v, i) => expect(b.min.getComponent(i)).toBeCloseTo(v, 3));
  [2, 2.1, 3.1].forEach((v, i) => expect(b.max.getComponent(i)).toBeCloseTo(v, 3));
  const up = createInstancedCylinders([{ position: [0, 1, 0], radius: 0.1, length: 2 }], getMaterials().wood);
  const bu = new THREE.Box3().setFromObject(up);
  expect(bu.max.y - bu.min.y).toBeCloseTo(2, 3);
});

test('createVessel: benda putar dari dasar y = 0 ke bibir', () => {
  const v = createVessel([[0, 0], [0.2, 0.1], [0.15, 0.3]], getMaterials().clay, { id: 'periuk' });
  expect(v.isMesh).toBe(true);
  expect(v.castShadow).toBe(true);
  expect(v.userData.id).toBe('periuk');
  const b = new THREE.Box3().setFromObject(v);
  expect(b.min.y).toBeCloseTo(0, 2);
  expect(b.max.y).toBeCloseTo(0.3, 2);
  expect(b.max.x).toBeCloseTo(0.2, 2);
});

test('createVessel: normal di garis sambungan menyatu (tanpa garis gelap)', () => {
  const profile = [[0.36, 0], [0.36, 0.14], [0.075, 0.14], [0.06, 0.175], [0, 0.19]]; // profil gong beleq
  const geo = createVessel(profile, getMaterials().iron).geometry;
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const n = profile.length;
  const last = pos.count / n - 1; // kolom terakhir = kolom pertama (sudut 2π)
  for (let j = 0; j < n; j++) {
    const a = j;
    const b = last * n + j;
    for (const k of ['getX', 'getY', 'getZ']) {
      expect(pos[k](b)).toBeCloseTo(pos[k](a), 6);
      expect(nrm[k](b)).toBeCloseTo(nrm[k](a), 6);
    }
  }
});
