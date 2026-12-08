import { test, expect } from 'vitest';
import * as THREE from 'three';
import {
  formatClock,
  formatPartLabel,
  collectBuildingParts,
  partDetailContent,
  buildingSidebarContent,
  boxForPart,
} from '../src/ui/workspace.js';
import { build as buildBaleTani } from '../src/buildings/baleTani/build.js';
import { build as buildBaleBonder } from '../src/buildings/baleBonder/build.js';
import { getBuildingInfo } from '../src/content/konten.js';

test('formatClock memformat jam desimal ke HH:MM', () => {
  expect(formatClock(0)).toBe('00:00');
  expect(formatClock(16.32)).toBe('16:19');
  expect(formatClock(18.5)).toBe('18:30');
  expect(formatClock(24)).toBe('00:00');
});

test('formatPartLabel merapikan id fallback', () => {
  expect(formatPartLabel('atap-atas')).toBe('Atap atas');
  expect(formatPartLabel('jurai')).toBe('Jurai');
});

test('collectBuildingParts memakai tabel konten.md jika ada, dan membaca mesh jika belum ada tabel', () => {
  const tani = buildBaleTani();
  const taniParts = collectBuildingParts(tani, getBuildingInfo('Bale Tani'));
  expect(taniParts.length).toBeGreaterThanOrEqual(15);
  expect(taniParts.some((p) => p.id === 'selau' && p.namaSasak === 'Selau')).toBe(true);

  const bonder = buildBaleBonder();
  const bonderIds = ['atap', 'atap-atas', 'bale-reyong', 'dinding', 'gantungan-gong', 'gendang-mame', 'gendang-nine', 'gong-beleq', 'jurai', 'kempur', 'kenceng', 'meja-kenceng', 'pemantok', 'pemantok-gong', 'penyangga-gendang', 'petuk', 'pondasi', 'reyong', 'rincik', 'tabuh-reyong', 'tiang'];
  const bonderParts = collectBuildingParts(bonder, getBuildingInfo('Bale Bonder'));
  expect(bonderParts.map((p) => p.id).sort()).toEqual(bonderIds);
  expect(bonderParts.find((p) => p.id === 'gendang-mame').namaSasak).toBe('Gendang mame (lanang)');

  // Tanpa tabel: daftar dibaca dari mesh.
  const fromMesh = collectBuildingParts(bonder, { parts: [] });
  expect(fromMesh.map((p) => p.id).sort()).toEqual(bonderIds);
  expect(fromMesh.find((p) => p.id === 'atap-atas').namaIndonesia).toBe('Atap atas');
});

test('partDetailContent mendukung bahasa ID dan Sasak', () => {
  const info = getBuildingInfo('Bale Tani');
  const selau = info.parts.find((p) => p.id === 'selau');
  expect(partDetailContent(selau, info, 'id')).toMatchObject({
    category: 'ISTILAH SASAK · Selau',
    title: 'Tempayan air',
  });
  expect(partDetailContent(selau, info, 'sas')).toMatchObject({
    category: 'ARAN SASAK · Selau',
    title: 'Selau',
  });
});

test('buildingSidebarContent menghasilkan ringkasan untuk tampilan Desa dan bangunan', () => {
  const desaId = buildingSidebarContent(null, null, 'id');
  const desaSas = buildingSidebarContent(null, null, 'sas');
  expect(desaId.titlePrefix + desaId.titleAccent).toBe('Desa Sasak 3D');
  expect(desaSas.partsHeading).toBe('Bale Adat Sasak');

  const lumbung = buildingSidebarContent('Bale Lumbung', getBuildingInfo('Bale Lumbung'), 'id');
  expect(lumbung.titlePrefix).toBe('Bale ');
  expect(lumbung.titleAccent).toBe('Lumbung');
  expect(lumbung.introCopy).toContain('Alang');
});

test('boxForPart menggabungkan bounding box hanya untuk mesh terlihat dengan id yang sesuai', () => {
  const g = new THREE.Group();
  const m1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  m1.userData = { id: 'tiang' };
  const m2 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  m2.position.set(2, 0, 0);
  m2.userData = { id: 'tiang' };
  const hidden = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  hidden.position.set(10, 0, 0);
  hidden.visible = false;
  hidden.userData = { id: 'tiang' };
  g.add(m1, m2, hidden);
  g.updateMatrixWorld(true);

  const b = boxForPart(g, 'tiang', (o) => o.visible);
  expect(b.min.x).toBeCloseTo(-0.5, 5);
  expect(b.max.x).toBeCloseTo(2.5, 5);
});
