import { test, expect } from 'vitest';
import * as THREE from 'three';
import { wallSegments, boxWithWorldUV, createWallPanel } from '../src/shared/wallPanel.js';
import { createInstancedBoxes } from '../src/shared/post.js';
import { createRoofMesh } from '../src/shared/thatch.js';
import { getMaterials } from '../src/shared/materials.js';
import { buildRoofData } from '../src/shared/roofMath.js';
import { defaultParams } from '../src/buildings/baleTani/params.js';

const OPEN = [
  { x: 0, y0: 0, w: 0.9, h: 1.2 },
  { x: -1.6, y0: 0.7, w: 1.1, h: 0.4 },
  { x: 1.6, y0: 0.7, w: 1.1, h: 0.4 },
];
const area = (r) => (r.x1 - r.x0) * (r.y1 - r.y0);
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const overlap = (a, b) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const rectOf = (o) => ({ x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: o.y0, y1: o.y0 + o.h });

test('wallSegments: luas = dinding − bukaan', () => {
  const s = wallSegments(5.5, 1.5, OPEN);
  expect(sum(s.map(area))).toBeCloseTo(5.5 * 1.5 - 0.9 * 1.2 - 2 * 1.1 * 0.4, 9);
});

test('wallSegments: tidak menutup bukaan, tidak saling tumpuk, dalam batas', () => {
  const s = wallSegments(5.5, 1.5, OPEN);
  for (const a of s) {
    for (const o of OPEN) expect(overlap(a, rectOf(o))).toBeLessThan(1e-12);
    expect(a.x0).toBeGreaterThanOrEqual(-2.75 - 1e-12);
    expect(a.x1).toBeLessThanOrEqual(2.75 + 1e-12);
    expect(a.y0).toBeGreaterThanOrEqual(-1e-12);
    expect(a.y1).toBeLessThanOrEqual(1.5 + 1e-12);
  }
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) expect(overlap(s[i], s[j])).toBeLessThan(1e-12);
});

test('wallSegments tanpa bukaan → satu segmen', () => {
  expect(wallSegments(2, 1, [])).toEqual([{ x0: -1, x1: 1, y0: 0, y1: 1 }]);
});

test('boxWithWorldUV: UV dalam meter', () => {
  const uv = boxWithWorldUV(2, 1, 0.05).attributes.uv.array;
  expect(Math.max(...uv)).toBeCloseTo(2, 6);
});

test('createWallPanel: satu mesh per segmen, muka luar di z = 0, userData diteruskan', () => {
  const g = createWallPanel({ width: 5.5, height: 1.5, thickness: 0.05, openings: OPEN, material: getMaterials().bamboo, userData: { id: 'dinding' } });
  expect(g.children.length).toBe(wallSegments(5.5, 1.5, OPEN).length);
  for (const m of g.children) {
    expect(m.userData.id).toBe('dinding');
    m.geometry.computeBoundingBox();
    expect(m.position.z + m.geometry.boundingBox.max.z).toBeCloseTo(0, 9);
    expect(m.castShadow && m.receiveShadow).toBe(true);
  }
});

test('createInstancedBoxes', () => {
  const m = createInstancedBoxes(
    [{ position: [0, 0, 0], size: [1, 2, 1] }, { position: [1, 0, 0], size: [1, 1, 1] }],
    getMaterials().wood, { id: 'rangka' },
  );
  expect(m.isInstancedMesh).toBe(true);
  expect(m.count).toBe(2);
  expect(m.userData.id).toBe('rangka');
});

test('getMaterials singleton dengan semua slot', () => {
  const m = getMaterials();
  expect(getMaterials()).toBe(m);
  expect(Object.keys(m).sort()).toEqual(['bamboo', 'bronze', 'clay', 'cloth', 'earth', 'ember', 'ground', 'iron', 'leather', 'plaster', 'skin', 'sootClay', 'stone', 'thatch', 'thatchUnder', 'wood', 'woodDark']);
  // benda putar terbuka (periuk, tempayan, bakul bambu) harus terlihat dari dalam
  expect(m.bamboo.side).toBe(THREE.DoubleSide);
  expect(m.clay.side).toBe(THREE.DoubleSide);
  expect(m.sootClay.side).toBe(THREE.DoubleSide);
  expect(m.iron.side).toBe(THREE.DoubleSide);
  expect(m.bronze.side).toBe(THREE.DoubleSide);
  expect(m.wood.side).toBe(THREE.FrontSide);
  expect(m.cloth.side).toBe(THREE.FrontSide);
  expect(m.ember.emissive.getHex()).toBe(0xff5a14); // bara menyala sendiri, terlihat siang hari
});

test('createRoofMesh', () => {
  const g = createRoofMesh(buildRoofData(defaultParams.roof, defaultParams.footprint), getMaterials(), { id: 'atap' }, { id: 'gable' });
  expect(g.children.map((c) => c.name).sort()).toEqual(['band', 'bottom', 'gable', 'top']);
  expect(g.getObjectByName('top').geometry.attributes.normal).toBeDefined();
  expect(g.getObjectByName('top').userData.id).toBe('atap');
  expect(g.getObjectByName('gable').userData.id).toBe('gable');
});
