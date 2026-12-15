import { test, expect } from 'vitest';
import * as THREE from 'three';
import { build } from '../src/buildings/baleTani/build.js';
import { defaultParams } from '../src/buildings/baleTani/params.js';
import { computeColliders } from '../src/interaction/collision.js';
import { getMaterials } from '../src/shared/materials.js';
import { getBuildingInfo } from '../src/content/konten.js';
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

test('Interior: lantai bertingkat, tangga, sekat, dapur, kamar gadis, keluquq', () => {
  const i = g.getObjectByName('Interior');
  expect(i.children.map((c) => c.name).sort()).toEqual(
    ['AnakTangga', 'Dapur', 'KamarGadis', 'Keluquq', 'Lantai', 'LantaiBaleDalem', 'LantaiSesangkok', 'SekatBaleDalem', 'SekatKamar'],
  );
  // Puncak sekat = atas dinding (dapur punya tali belanjaq yang lebih tinggi, jadi bukan seluruh Interior).
  expect(box(i.getObjectByName('SekatBaleDalem')).max.y).toBeCloseTo(2.85, 2);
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
  expect(b.max.y).toBeCloseTo(5.95, 1);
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
  expect(mats.size).toBeLessThanOrEqual(12);
});

test('id bagian tetap (salah ketik tertangkap di CI)', () => {
  const ids = new Set();
  g.traverse((o) => { if (o.isMesh && o.userData.id) ids.add(o.userData.id); });
  expect([...ids].sort()).toEqual(['ampera', 'anak-tangga', 'atap', 'bale-dalem', 'belanjaq', 'dinding', 'gable', 'geguluq', 'jangkih', 'jendela', 'kasur', 'keluquq', 'periuk', 'petaran', 'pintu', 'pondasi', 'rangka', 'sekat', 'selau', 'sempare', 'sesangkok', 'wajan']);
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
    ['Ampera', 'ApiTungku', 'Belanjaq', 'Jangkih', 'PeriukTungku', 'Selau', 'Sempare', 'WajanTungku'],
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
  expect(Math.abs(tali.max.y - (defaultParams.plinth.height + defaultParams.wall.height))).toBeLessThan(1e-3);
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
  expect(tiang.count).toBe(4);
  const kayu = dapur.getObjectByName('KayuBakar');
  expect(kayu.isInstancedMesh).toBe(true);
  expect(kayu.count).toBe(8);
});

// --- Kamar gadis dan keluquq (sesi 3) ---
const under = (x, z) => roofHeightAt(makeProfiles(defaultParams.roof, defaultParams.footprint), defaultParams.roof, x, z) - defaultParams.roof.thickness;
const kamar = g.getObjectByName('Interior').getObjectByName('KamarGadis');
const keluquq = g.getObjectByName('Interior').getObjectByName('Keluquq');
const E = 1e-6;

test('KamarGadis: nama child dan id bagian', () => {
  expect(kamar.children.map((c) => c.name).sort()).toEqual(['Bakul', 'Balai', 'Kasur', 'ParaParaGeguluq', 'TiangGeguluq']);
  const idOf = (n) => kamar.getObjectByName(n).userData.id;
  expect(['TiangGeguluq', 'ParaParaGeguluq'].map(idOf)).toEqual(['geguluq', 'geguluq']);
  kamar.getObjectByName('Bakul').children.forEach((c) => expect(c.userData.id).toBe('geguluq'));
  expect(['Balai', 'Kasur'].map(idOf)).toEqual(['kasur', 'kasur']);
  expect(kamar.getObjectByName('Kasur').material).toBe(getMaterials().cloth);
  expect(kamar.getObjectByName('Balai').material).toBe(getMaterials().bamboo);
});

test('Keluquq: nama child dan id bagian', () => {
  expect(keluquq.children.map((c) => c.name).sort()).toEqual(['BalokKeluquq', 'BilahKeluquq', 'TaliKeluquq']);
  keluquq.children.forEach((c) => expect(c.userData.id).toBe('keluquq'));
});

test('Review Focus 3: kamar tidak menembus sekat kamar, sekat depan, dinding, atau lantai', () => {
  const sekat = box(g.getObjectByName('Interior').getObjectByName('SekatKamar')).expandByScalar(-0.001);
  for (const c of kamar.children) {
    const b = box(c);
    expect(b.min.x).toBeGreaterThanOrEqual(0.86 - E);
    expect(b.max.x).toBeLessThanOrEqual(2.7 + E);
    expect(b.max.z).toBeLessThanOrEqual(0.5 + E);
    expect(b.min.z).toBeGreaterThanOrEqual(-2.2 - E);
    expect(b.min.y).toBeGreaterThanOrEqual(1.2 - E);
    expect(b.intersectsBox(sekat)).toBe(false);
  }
});

test('para-para dan bakul di bawah sisi bawah atap', () => {
  for (const name of ['ParaParaGeguluq', 'Bakul']) {
    const b = box(kamar.getObjectByName(name));
    for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) expect(b.max.y).toBeLessThan(under(x, z));
  }
  expect(kamar.getObjectByName('ParaParaGeguluq').count).toBe(10);
  expect(kamar.getObjectByName('Bakul').children).toHaveLength(2);
});

test('Review Focus 2: keluquq di bawah atap, di atas kusen pintu, di dalam balok keliling', () => {
  const bilah = box(keluquq.getObjectByName('BilahKeluquq'));
  expect(bilah.max.y).toBeLessThan(under(0, bilah.max.z));
  const balok = box(keluquq.getObjectByName('BalokKeluquq'));
  expect(balok.min.y).toBeGreaterThan(2.2);
  for (const b of [bilah, balok]) {
    expect(b.min.x).toBeGreaterThanOrEqual(-2.7 - E);
    expect(b.max.x).toBeLessThanOrEqual(2.7 + E);
  }
  expect(box(keluquq.getObjectByName('TaliKeluquq')).max.y).toBeCloseTo(defaultParams.plinth.height + defaultParams.wall.height, 2);
  expect(keluquq.getObjectByName('BilahKeluquq').count).toBe(8);
});

// --- Konten bagian (sesi 3, Review Focus 4) ---
test('setiap id mesh model punya baris di tabel bagian konten.md', () => {
  const parts = getBuildingInfo('Bale Tani').parts;
  const ids = new Set();
  g.traverse((o) => { if (o.isMesh && o.userData.id) ids.add(o.userData.id); });
  expect(ids.size).toBeGreaterThan(0);
  for (const id of ids) {
    const row = parts.find((r) => r.id === id);
    expect(row, `baris "${id}"`).toBeDefined();
    expect(row.namaIndonesia, `namaIndonesia "${id}"`).not.toBeNull();
  }
});

test('id interior punya fungsi, dan mesh Selau membawa nama Sasak', () => {
  const parts = getBuildingInfo('Bale Tani').parts;
  for (const id of ['petaran', 'sesangkok', 'anak-tangga', 'bale-dalem', 'sekat', 'sempare', 'selau', 'jangkih', 'periuk', 'wajan', 'belanjaq', 'ampera', 'geguluq', 'kasur', 'keluquq']) {
    expect(parts.find((r) => r.id === id)?.fungsi, `fungsi "${id}"`).toBeTruthy();
  }
  expect(g.getObjectByName('Selau').userData.namaSasak).toBe('Selau');
});

test('Api tungku: bara emissive dan tepat 1 lampu tanpa bayangan di seluruh bangunan', () => {
  const api = g.getObjectByName('Dapur').getObjectByName('ApiTungku');
  expect(api.getObjectByName('Bara').material).toBe(getMaterials().ember);
  expect(api.getObjectByName('Bara').isInstancedMesh).toBe(true);
  const own = [];
  api.traverse((o) => { if (o.isLight) own.push(o); });
  expect(own).toHaveLength(1);
  expect(own[0].isPointLight).toBe(true);
  expect(own[0].castShadow).toBe(false);
  const all = [];
  g.traverse((o) => { if (o.isLight) all.push(o); });
  expect(all).toHaveLength(1);
});

test('jumlah mesh Bale Tani tetap hemat', () => {
  let n = 0;
  g.traverse((o) => { if (o.isMesh) n++; });
  expect(n).toBeLessThanOrEqual(60);
});

// --- Mode jalan: permukaan yang boleh diinjak ---
test('walkable: pondasi, lantai, anak tangga, dan ambang pintu sekat saja; id bagian tidak berubah', () => {
  const found = [];
  g.traverse((o) => { if (o.userData.walkable === true) found.push(o); });
  expect(found.every((o) => o.isMesh)).toBe(true);
  const label = (o) => (o.parent.name === 'Foundation' ? 'Foundation' : o.parent.name === 'SekatBaleDalem' ? 'AmbangSekat' : o.name);
  expect(found.map(label).sort()).toEqual(
    ['AmbangSekat', 'AnakTangga', 'Foundation', 'Foundation', 'Lantai', 'LantaiBaleDalem', 'LantaiSesangkok'],
  );
  const idOf = Object.fromEntries(found.map((o) => [label(o), o.userData.id]));
  expect(idOf).toMatchObject({
    Foundation: 'pondasi', Lantai: 'petaran', LantaiSesangkok: 'sesangkok', LantaiBaleDalem: 'bale-dalem',
    AnakTangga: 'anak-tangga', AmbangSekat: 'sekat',
  });
  // Ambang = puncak segmen bawah panel di bawah pintu: setinggi lantai bale-dalem, selebar pintu.
  const sill = found.find((o) => label(o) === 'AmbangSekat');
  const sb = box(sill);
  expect(sb.max.y).toBeCloseTo(1.2, 3);
  expect(sb.max.x - sb.min.x).toBeCloseTo(0.85, 3);
});

test('daun pintu depan bisa dilewati di mode jalan (passable), tetap bisa diklik sebagai pintu', () => {
  const passable = [];
  g.traverse((o) => { if (o.isMesh && o.userData.passable) passable.push(o.userData.id); });
  expect(passable).toEqual(['pintu']);
});
