import { test, expect } from 'vitest';
import * as THREE from 'three';
import { build } from '../src/buildings/baleTani/build.js';
import { defaultParams } from '../src/buildings/baleTani/params.js';
import { computeColliders } from '../src/interaction/collision.js';
import { getMaterials } from '../src/shared/materials.js';
import { makeProfiles, roofHeightAt } from '../src/shared/roofMath.js';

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

test('Interior: lantai bertingkat, tangga, sekat, dapur', () => {
  const i = g.getObjectByName('Interior');
  expect(i.children.map((c) => c.name).sort()).toEqual(
    ['AnakTangga', 'Dapur', 'Lantai', 'LantaiBaleDalem', 'LantaiSesangkok', 'SekatBaleDalem', 'SekatKamar'],
  );
  // Puncak sekat = atas dinding (dapur punya tali belanjaq yang lebih tinggi, jadi bukan seluruh Interior).
  expect(box(i.getObjectByName('SekatBaleDalem')).max.y).toBeCloseTo(2.1, 2);
  expect(box(i.getObjectByName('LantaiBaleDalem')).max.y).toBeCloseTo(1.2, 2);
});

test('lantai petaran tidak masuk ke bawah slab; ambang pintu sekat bebas dari mesh', () => {
  const i = g.getObjectByName('Interior');
  const lantai = box(i.getObjectByName('Lantai'));
  expect(lantai.min.z).toBeCloseTo(1.85, 3);
  expect(lantai.max.z).toBeCloseTo(2.2, 3);
  const pt = new THREE.Vector3(0, 1.25, 0.525); // tengah ambang pintu sekat
  for (const n of ['SekatBaleDalem', 'SekatKamar']) {
    i.getObjectByName(n).traverse((o) => { if (o.isMesh) expect(box(o).containsPoint(pt)).toBe(false); });
  }
});

test('tabrakan mode jalan tidak berubah oleh interior', () => {
  const union = new THREE.Box3();
  for (const n of ['Foundation', 'Walls']) union.union(box(g.getObjectByName(n)));
  expect(computeColliders([g])).toEqual([{ minX: union.min.x, maxX: union.max.x, minZ: union.min.z, maxZ: union.max.z }]);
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
  expect(mats.size).toBeLessThanOrEqual(10);
});

test('id bagian tetap (salah ketik tertangkap di CI)', () => {
  const ids = new Set();
  g.traverse((o) => { if (o.isMesh && o.userData.id) ids.add(o.userData.id); });
  expect([...ids].sort()).toEqual(['ampera', 'anak-tangga', 'atap', 'bale-dalem', 'belanjaq', 'dinding', 'gable', 'jangkih', 'jendela', 'periuk', 'petaran', 'pintu', 'pondasi', 'rangka', 'sekat', 'selau', 'sempare', 'sesangkok', 'wajan']);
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

// ---- Dapur (sesi 2) ----
const dapur = g.getObjectByName('Dapur');
const roofP = makeProfiles(defaultParams.roof, defaultParams.footprint);
const undersideAt = (x, z) => roofHeightAt(roofP, defaultParams.roof, x, z) - defaultParams.roof.thickness;
const topCorners = (b) => [b.min.x, b.max.x].flatMap((x) => [b.min.z, b.max.z].map((z) => [x, b.max.y, z]));

test('Dapur: child dan penamaan', () => {
  expect(dapur.parent.name).toBe('Interior');
  expect(dapur.children.map((c) => c.name).sort()).toEqual(
    ['Ampera', 'Belanjaq', 'Jangkih', 'PeriukTungku', 'Selau', 'Sempare', 'WajanTungku'],
  );
  expect(dapur.getObjectByName('Sempare').children.map((c) => c.name).sort()).toEqual(['PapanSempare', 'PeriukRak', 'TiangSempare']);
  expect(dapur.getObjectByName('Belanjaq').children.map((c) => c.name).sort()).toEqual(['KeranjangBelanjaq', 'TaliBelanjaq']);
  expect(dapur.getObjectByName('Ampera').children.map((c) => c.name).sort()).toEqual(['KayuBakar', 'PetiAmpera']);
});

test('Dapur: benda putar memakai material tanah liat dua sisi (bagian dalam terlihat)', () => {
  const m = getMaterials();
  expect(dapur.getObjectByName('Selau').material).toBe(m.clay);
  expect(dapur.getObjectByName('Jangkih').material).toBe(m.clay);
  for (const n of ['PeriukTungku', 'WajanTungku']) expect(dapur.getObjectByName(n).material).toBe(m.sootClay);
  dapur.getObjectByName('PeriukRak').children.forEach((c) => expect(c.material).toBe(m.sootClay));
});

test('Dapur: semua puncak benda di bawah sisi bawah atap', () => {
  const parts = dapur.children.map((c) => (c.name === 'Belanjaq' ? c.getObjectByName('KeranjangBelanjaq') : c));
  for (const o of parts) {
    for (const [x, y, z] of topCorners(box(o))) expect(y, `${o.name} di (${x.toFixed(2)}, ${z.toFixed(2)})`).toBeLessThan(undersideAt(x, z));
  }
  const tali = box(dapur.getObjectByName('TaliBelanjaq'));
  expect(Math.abs(tali.max.y - undersideAt(-1.3, -1.74))).toBeLessThan(1e-3);
});

test('Dapur: benda tidak saling tumpang tindih dan tetap di bale-dalem kiri', () => {
  const names = ['Selau', 'Jangkih', 'PeriukTungku', 'WajanTungku', 'Belanjaq', 'Ampera'];
  const boxes = names.map((n) => box(dapur.getObjectByName(n)).expandByScalar(-0.001));
  for (let a = 0; a < boxes.length; a++) {
    for (let b = a + 1; b < boxes.length; b++) expect(boxes[a].intersectsBox(boxes[b]), `${names[a]} × ${names[b]}`).toBe(false);
  }
  for (const c of dapur.children) {
    const b = box(c), e = 1e-6;
    expect(b.min.x, c.name).toBeGreaterThanOrEqual(-2.7 - e);
    expect(b.max.x, c.name).toBeLessThanOrEqual(0.81 + e);
    expect(b.min.z, c.name).toBeGreaterThanOrEqual(-2.2 - e);
    expect(b.max.z, c.name).toBeLessThanOrEqual(0.5 + e);
    expect(b.min.y, c.name).toBeGreaterThanOrEqual(1.2 - e);
  }
});

test('Dapur: draw call hemat (tiang dan kayu bakar masing-masing satu InstancedMesh)', () => {
  const tiang = dapur.getObjectByName('TiangSempare');
  expect(tiang.isInstancedMesh).toBe(true);
  expect(tiang.count).toBe(6);
  const kayu = dapur.getObjectByName('KayuBakar');
  expect(kayu.isInstancedMesh).toBe(true);
  expect(kayu.count).toBe(8);
});
