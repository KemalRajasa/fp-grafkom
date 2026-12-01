import { test, expect } from 'vitest';
import { isCutawayKey, setCutaway } from '../src/interaction/cutaway.js';
import { build } from '../src/buildings/baleTani/build.js';
import * as THREE from 'three';

test('isCutawayKey: hanya C tanpa modifier dan bukan repeat; di mode jalan juga bekerja', () => {
  expect(isCutawayKey({ code: 'KeyC' }, 'orbit')).toBe(true);
  expect(isCutawayKey({ code: 'KeyF' }, 'orbit')).toBe(false);
  expect(isCutawayKey({ code: 'KeyC', repeat: true }, 'orbit')).toBe(false);
  for (const m of ['ctrlKey', 'altKey', 'metaKey']) expect(isCutawayKey({ code: 'KeyC', [m]: true }, 'orbit')).toBe(false);
  expect(isCutawayKey({ code: 'KeyC' }, 'walk')).toBe(true);
  expect(isCutawayKey({ code: 'KeyC', repeat: true }, 'walk')).toBe(false);
  expect(isCutawayKey({ code: 'KeyC', ctrlKey: true }, 'walk')).toBe(false);
});

test('setCutaway menyembunyikan dan memunculkan atap saja', () => {
  const b = build();
  setCutaway([b], true);
  expect(b.getObjectByName('Roof').visible).toBe(false);
  expect(b.getObjectByName('Walls').visible).toBe(true);
  setCutaway([b], false);
  expect(b.getObjectByName('Roof').visible).toBe(true);
});

test('bangunan tanpa Roof dilewati tanpa error', () => {
  expect(() => setCutaway([new THREE.Group()], true)).not.toThrow();
});
