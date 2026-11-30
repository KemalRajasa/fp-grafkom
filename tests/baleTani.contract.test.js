import { test, expect } from 'vitest';
import * as THREE from 'three';
import { build } from '../src/buildings/baleTani/build.js';
import { defaultParams } from '../src/buildings/baleTani/params.js';
import { getMaterials } from '../src/shared/materials.js';
import { getBuildingInfo } from '../src/content/konten.js';

const g = build();
g.updateMatrixWorld(true);
const box = (o) => new THREE.Box3().setFromObject(o);

test('identitas dan group wajib', () => {
  expect(g.name).toBe('baleTani');
  expect(g.userData).toMatchObject({ id: 'baleTani', namaIndonesia: 'Bale Tani' });
  expect('namaSasak' in g.userData).toBe(true);
  for (const n of ['Foundation', 'Structure', 'Walls', 'Roof', 'Interior']) {
    expect(g.children.find((c) => c.name === n)).toBeDefined();
  }
});

test('Interior hanya lantai di ketinggian pondasi', () => {
  const i = g.getObjectByName('Interior');
  expect(i.children.length).toBe(1);
  expect(i.children[0].name).toBe('Lantai');
  expect(i.children[0].userData.id).toBeUndefined();
  expect(box(i).min.y).toBeCloseTo(0.6, 2);
});

test('mesh pickable punya 4 kunci userData', () => {
  const ids = new Set();
  g.traverse((o) => {
    if (o.isMesh && o.userData.id) {
      for (const k of ['id', 'namaIndonesia', 'namaSasak', 'fungsi']) expect(k in o.userData).toBe(true);
      ids.add(o.userData.id);
    }
  });
  expect([...ids]).toEqual(
    expect.arrayContaining(['pondasi', 'dinding', 'pintu', 'jendela', 'rangka', 'atap', 'gable']),
  );
});

test('dinding seragam: semua panel dinding bambu, tidak ada plester', () => {
  const bamboo = getMaterials().bamboo;
  let panels = 0;
  g.traverse((o) => {
    expect(o.userData.id).not.toBe('dinding-plester');
    if (o.isMesh && o.userData.id === 'dinding') {
      panels++;
      expect(o.material).toBe(bamboo);
    }
  });
  expect(panels).toBeGreaterThan(0);
  expect(defaultParams.back).toBeUndefined();
});

test('bounding box ≈ params', () => {
  const b = box(g);
  expect(b.min.y).toBeCloseTo(0, 2);
  expect(b.max.y).toBeCloseTo(5.2, 1);
  expect(b.min.x).toBeCloseTo(-3.9, 1);
  expect(b.max.x).toBeCloseTo(3.9, 1);
  expect(b.max.z).toBeCloseTo(2.75, 1);
  expect(b.min.z).toBeCloseTo(-2.75, 1);
});

test('bukaan pintu dan jendela benar-benar lubang', () => {
  const pts = [[0, 1.2, 2.25 - 0.025], [-1.6, 1.5, 2.25 - 0.025], [1.6, 1.5, 2.25 - 0.025]].map((p) => new THREE.Vector3(...p));
  let checked = 0;
  g.getObjectByName('Walls').traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && o.userData.id === 'dinding') {
      checked++;
      for (const p of pts) expect(box(o).containsPoint(p)).toBe(false);
    }
  });
  expect(checked).toBeGreaterThan(0);
});

test('ukuran dari params, bukan hard-code', () => {
  const p = structuredClone(defaultParams);
  p.footprint.width = 6;
  p.roof.eaveHalfWidth = 4.2;
  p.roof.breakHalfWidth = 3.0;
  const w = box(build(p).getObjectByName('Walls'));
  expect(w.max.x).toBeCloseTo(3.0, 1);
});

test('params tidak valid ditolak', () => {
  const p = structuredClone(defaultParams);
  p.door.width = 9;
  expect(() => build(p)).toThrow(/pintu/);
});

test('material dibagi', () => {
  const mats = new Set();
  g.traverse((o) => o.material && mats.add(o.material));
  expect(mats.size).toBeLessThanOrEqual(8);
});

test('setiap id bagian punya baris di konten.md (salah ketik tertangkap di CI)', () => {
  const known = new Set(getBuildingInfo('Bale Tani').parts.map((p) => p.id));
  g.traverse((o) => { if (o.isMesh && o.userData.id) expect(known.has(o.userData.id)).toBe(true); });
});

test('rangka kusen mengisi pita di tepi bukaan (tanpa muka dinding sebidang → tanpa kedip)', () => {
  const { door, window: win, wall, plinth, footprint } = defaultParams;
  const f = wall.frame, z = footprint.depth / 2 - wall.thickness / 2, y0 = plinth.height;
  const pts = [
    [door.width / 2 + f / 2, y0 + 0.6, z], // pita kusen samping pintu
    [0, y0 + door.height + f / 2, z], // pita kusen atas pintu
    [win.offsetX + win.width / 2 + f / 2, y0 + win.sill + win.height / 2, z], // samping jendela
    [win.offsetX, y0 + win.sill - f / 2, z], // ambang jendela
    [win.offsetX, y0 + win.sill + win.height + f / 2, z], // kepala jendela
  ].map((p) => new THREE.Vector3(...p));
  g.getObjectByName('Walls').traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && o.userData.id === 'dinding') {
      for (const p of pts) expect(box(o).containsPoint(p)).toBe(false);
    }
  });
});

test('muka belakang undakan tidak sebidang dengan muka belakang pondasi', () => {
  const [plinthBox, stepBox] = g.getObjectByName('Foundation').children.map(box);
  expect(stepBox.min.z).toBeGreaterThan(plinthBox.min.z + 1e-4);
});
