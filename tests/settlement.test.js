import { test, expect } from 'vitest';
import * as THREE from 'three';
import { buildSettlementDecorations } from '../src/scene/settlement.js';
import { createEnvironment } from '../src/scene/environment.js';
import { createInteriorLights } from '../src/scene/interiorLights.js';
import { createVillage } from '../src/scene/village.js';

test('dekorasi lingkungan desa berisi jalan setapak, elemen pemukiman, flora NTB, dan bukit', () => {
  const { group } = buildSettlementDecorations();
  expect(group.name).toBe('LingkunganDesa');
  expect(group.children.map((c) => c.name)).toEqual([
    'JalanSetapak',
    'ElemenPemukiman',
    'PepohonanNTB',
    'SemakDanRumput',
    'PerbukitanLombok',
  ]);
});

test('semua geometri dekorasi valid (tanpa NaN/Infinity)', () => {
  const { group } = buildSettlementDecorations();
  let meshes = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.array.length; i++) expect(Number.isFinite(pos.array[i])).toBe(true);
  });
  expect(meshes).toBeGreaterThan(20);
});

test('obor bambu menyala saat senja/malam dan redup di siang hari', () => {
  const { group, updateTimeOfDay } = buildSettlementDecorations();
  const lights = [];
  group.traverse((o) => { if (o.isPointLight) lights.push(o); });
  expect(lights).toHaveLength(6);

  updateTimeOfDay(2.5);
  expect(lights.every((l) => l.intensity === 0)).toBe(true);

  updateTimeOfDay(0);
  expect(lights.every((l) => l.intensity > 8)).toBe(true);
});

test('environment menyalakan cahaya bulan dan menjaga cahaya malam tetap terlihat', () => {
  const scene = new THREE.Scene();
  const renderer = { toneMappingExposure: 1 };
  const bounds = new THREE.Box3(new THREE.Vector3(-12, 0, -14), new THREE.Vector3(12, 6, 4));
  const env = createEnvironment(scene, renderer, { bounds });

  env.setTimeOfDay(0); // tengah malam
  expect(env.sun.intensity).toBe(0);
  expect(env.hemi.intensity).toBeGreaterThanOrEqual(0.42);
  expect(renderer.toneMappingExposure).toBeGreaterThanOrEqual(0.5);

  const dirLights = scene.children.filter((c) => c.isDirectionalLight);
  expect(dirLights).toHaveLength(2); // matahari + bulan
  const moon = dirLights.find((l) => l !== env.sun);
  expect(moon.intensity).toBeGreaterThan(0.5);
});

test('interiorLights menerangi ketiga bangunan dan makin terang saat malam', () => {
  const v = createVillage();
  const interior = createInteriorLights(v.buildings);
  expect(interior.lights).toHaveLength(6);

  interior.updateTimeOfDay(2.5);
  const daySum = interior.lights.reduce((s, l) => s + l.intensity, 0);
  interior.updateTimeOfDay(0);
  const nightSum = interior.lights.reduce((s, l) => s + l.intensity, 0);
  expect(daySum).toBeGreaterThan(5);
  expect(nightSum).toBeGreaterThan(daySum * 2.5);
});
