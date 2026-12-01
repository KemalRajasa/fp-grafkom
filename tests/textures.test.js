import { test, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { TEXTURE_SETS, loadTextures, getMaterials } from '../src/shared/materials.js';

function freshMaterials() {
  return Object.fromEntries(Object.entries(getMaterials()).map(([k, m]) => [k, m.clone()]));
}

test('setiap file tekstur ada, path relatif, tercatat di README', () => {
  const readme = readFileSync('reference/README.md', 'utf8');
  const sets = Object.values(TEXTURE_SETS).filter(Boolean);
  expect(sets.length).toBeGreaterThan(0);
  for (const set of sets) {
    expect(set.dir.startsWith('/')).toBe(false);
    expect(set.tileSize).toBeGreaterThan(0);
    for (const m of set.maps) {
      expect(existsSync(`public/${set.dir}/${m}.jpg`)).toBe(true);
      expect(readme).toContain(`${set.dir}/${m}.jpg`);
    }
  }
});

test('loader gagal → material tetap warna polos, tanpa throw', async () => {
  const mats = freshMaterials();
  const before = mats.bamboo.color.getHex();
  const loader = { loadAsync: () => Promise.reject(new Error('404')) };
  await expect(loadTextures(mats, { baseUrl: './', loader })).resolves.toBeUndefined();
  expect(mats.thatch.map).toBeNull();
  expect(mats.bamboo.color.getHex()).toBe(before);
});

test('loader berhasil → peta terpasang dengan benar', async () => {
  const mats = freshMaterials();
  const urls = [];
  const loader = { loadAsync: async (url) => { urls.push(url); return new THREE.Texture(); } };
  await loadTextures(mats, { baseUrl: './', loader });
  expect(urls).toContain('./textures/bamboo/color.jpg');
  const b = mats.bamboo;
  expect(b.map.colorSpace).toBe(THREE.SRGBColorSpace);
  expect(b.normalMap.colorSpace).not.toBe(THREE.SRGBColorSpace);
  expect(b.map.wrapS).toBe(THREE.RepeatWrapping);
  expect(b.map.repeat.x).toBeCloseTo(1 / TEXTURE_SETS.bamboo.tileSize, 9);
  expect(b.color.getHex()).toBe(0xffffff);
  // Varian gelap memakai tekstur yang sama, dengan warna tint (bukan putih).
  expect(mats.thatchUnder.map).toBe(mats.thatch.map);
  expect(mats.thatchUnder.color.getHex()).not.toBe(0xffffff);
  expect(mats.woodDark.map).toBe(mats.wood.map);
  expect(mats.earth.map).toBe(mats.ground.map);
  expect(mats.earth.color.getHex()).toBe(0xb08a66);
});

test('satu peta gagal tidak menggagalkan peta lain', async () => {
  const mats = freshMaterials();
  const loader = {
    loadAsync: async (url) => {
      if (url.includes('normal')) throw new Error('404');
      return new THREE.Texture();
    },
  };
  await loadTextures(mats, { baseUrl: './', loader });
  expect(mats.bamboo.map).not.toBeNull();
  expect(mats.bamboo.normalMap).toBeNull();
});
