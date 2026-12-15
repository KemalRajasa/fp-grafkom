import { test, expect } from 'vitest';
import * as THREE from 'three';
import { build } from '../src/buildings/baleLumbung/build.js';
import { defaultParams } from '../src/buildings/baleLumbung/params.js';
import { validateParams } from '../src/buildings/baleLumbung/validate.js';
import { computeColliders } from '../src/interaction/collision.js';
import { getBuildingInfo } from '../src/content/konten.js';

const g = build();
g.updateMatrixWorld(true);
const box = (o) => new THREE.Box3().setFromObject(o);

test('identitas dan lima group wajib', () => {
  expect(g.name).toBe('baleLumbung');
  expect(g.userData).toEqual({ id: 'baleLumbung', namaIndonesia: 'Bale Lumbung', namaSasak: 'Alang' });
  for (const n of ['Foundation', 'Structure', 'Walls', 'Roof', 'Interior']) {
    expect(g.children.find((c) => c.name === n)).toBeDefined();
  }
});

test('mesh pickable punya 4 kunci userData dan id bagian tetap', () => {
  const ids = new Set();
  g.traverse((o) => {
    if (o.isMesh && o.userData.id) {
      for (const k of ['id', 'namaIndonesia', 'namaSasak', 'fungsi']) expect(k in o.userData).toBe(true);
      ids.add(o.userData.id);
    }
  });
  expect([...ids].sort()).toEqual([
    'atap', 'bakul-padi', 'berugaq', 'dinding', 'guci-benih', 'ikatan-padi',
    'jelepeng', 'karung-beras', 'lantai-lumbung', 'pintu', 'pondasi', 'rangka',
    'tangga-lumbung', 'tiang',
  ]);
});

test('tangga bambu dan kusen pintu menandai teleportTarget, lantai atas walkable', () => {
  expect(g.getObjectByName('TanggaLumbung').userData.teleportTarget).toBe('baleLumbung');
  expect(g.getObjectByName('KusenPintu').userData.teleportTarget).toBe('baleLumbung');
  expect(g.getObjectByName('LantaiLumbung').userData.walkable).toBe(true);
});

test('4 tiang utama dan 4 jelepeng anti-tikus dalam InstancedMesh', () => {
  const structure = g.getObjectByName('Structure');
  const tiang = structure.getObjectByName('TiangUtama');
  const jelepeng = structure.getObjectByName('Jelepeng');
  expect(tiang.isInstancedMesh).toBe(true);
  expect(tiang.count).toBe(4);
  expect(jelepeng.isInstancedMesh).toBe(true);
  expect(jelepeng.count).toBe(4);
  expect(box(jelepeng).max.y).toBeLessThan(defaultParams.structure.chamberFloorY);
});

test('bukaan pintu di dinding depan benar-benar lubang (sinar tembus dinding depan)', () => {
  const { structure, door, chamber } = defaultParams;
  const doorMidY = structure.chamberFloorY + door.sill + door.height / 2;
  const wallZ = chamber.depth / 2;
  const raycaster = new THREE.Raycaster(new THREE.Vector3(0, doorMidY, wallZ + 1), new THREE.Vector3(0, 0, -1));
  const frontWall = g.getObjectByName('Walls').getObjectByName('DindingDepan');
  expect(raycaster.intersectObject(frontWall, true)).toHaveLength(0);
});

test('bounding box sesuai params dan origin di permukaan tanah', () => {
  const b = box(g);
  expect(b.min.y).toBeCloseTo(0, 3);
  expect(b.max.y).toBeCloseTo(defaultParams.roof.ridgeHeight + defaultParams.roof.ridgeCapRadius * 1.35, 1);
  expect(b.max.x).toBeCloseTo(defaultParams.roof.profile[0][1], 1);
  expect(b.min.x).toBeCloseTo(-defaultParams.roof.profile[0][1], 1);
});

test('ukuran berasal dari params, bukan hard-code', () => {
  const p = structuredClone(defaultParams);
  p.plinth.width = 4.0;
  const wider = build(p);
  wider.updateMatrixWorld(true);
  expect(box(wider.getObjectByName('Foundation')).getSize(new THREE.Vector3()).x).toBeCloseTo(4.0, 2);
});

test('params tidak valid ditolak oleh validateParams', () => {
  const badDoor = structuredClone(defaultParams);
  badDoor.door.width = 3.5;
  expect(() => build(badDoor)).toThrow(/pintu/);

  const badPosts = structuredClone(defaultParams);
  badPosts.structure.postSpanX = 5.0;
  expect(() => validateParams(badPosts)).toThrow(/pondasi/);

  const badNeg = structuredClone(defaultParams);
  badNeg.plinth.height = -0.2;
  expect(() => validateParams(badNeg)).toThrow(/positif/);
});

test('material dibagi dan jumlah mesh hemat', () => {
  const mats = new Set();
  let meshes = 0;
  g.traverse((o) => {
    if (o.isMesh) {
      meshes++;
      if (o.material) mats.add(o.material);
    }
  });
  expect(mats.size).toBeLessThanOrEqual(10);
  expect(meshes).toBeLessThanOrEqual(45);
});

test('computeColliders menghasilkan satu kotak tabrakan untuk Bale Lumbung', () => {
  const cols = computeColliders([g]);
  expect(cols).toHaveLength(1);
  expect(cols[0].maxX - cols[0].minX).toBeGreaterThanOrEqual(defaultParams.plinth.width - 1e-3);
});

test('semua vertex posisi, normal, dan UV valid (tanpa NaN/Infinity)', () => {
  g.traverse((o) => {
    if (!o.isMesh) return;
    for (const attr of ['position', 'normal', 'uv']) {
      const a = o.geometry.attributes[attr];
      if (!a) continue;
      for (let i = 0; i < a.array.length; i++) expect(Number.isFinite(a.array[i])).toBe(true);
    }
  });
});

test('setiap id mesh Bale Lumbung punya baris lengkap di reference/konten.md', () => {
  const info = getBuildingInfo('Bale Lumbung');
  expect(info.deskripsi).toBeTruthy();
  expect(info.fungsi).toBeTruthy();
  const ids = new Set();
  g.traverse((o) => { if (o.isMesh && o.userData.id) ids.add(o.userData.id); });
  for (const id of ids) {
    const row = info.parts.find((r) => r.id === id);
    expect(row, `baris "${id}"`).toBeDefined();
    expect(row.namaIndonesia, `namaIndonesia "${id}"`).toBeTruthy();
    expect(row.fungsi, `fungsi "${id}"`).toBeTruthy();
  }
});
