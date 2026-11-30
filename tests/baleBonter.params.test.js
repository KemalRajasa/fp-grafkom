import { test, expect } from 'vitest';
import { defaultParams } from '../src/buildings/baleBonter/params.js';
import { validateParams } from '../src/buildings/baleBonter/validate.js';

function withPatch(path, value) {
  const p = structuredClone(defaultParams);
  const keys = path.split('.');
  let o = p;
  for (const k of keys.slice(0, -1)) o = o[k];
  o[keys.at(-1)] = value;
  return p;
}

test('params default valid dan dikembalikan', () => {
  expect(validateParams(defaultParams)).toBe(defaultParams);
});

test.each([
  ['footprint.side', -1, /positif/],
  ['posts.perSide', 11, /genap/],
  ['posts.perSide', 2, /tiang/],
  ['door.width', 1.3, /pintu/],
  ['door.height', 1.45, /pintu/],
  ['roof.topHeight', 1.8, /atap/],
  ['roof.topHalfWidth', 4.0, /atap/],
  ['roof.eaveHalfWidth', 3.0, /jorokan/],
  ['wall.height', 1.8, /atap/],
  ['upperRoof.topHalfWidth', 1.6, /atap atas/],
  ['upperRoof.apexHeight', 4.2, /atap atas/],
  ['upperFrame.halfWidth', 1.2, /rangka/],
  ['upperFrame.postsPerSide', 1, /rangka/],
])('%s = %s ditolak', (path, value, msg) => {
  expect(() => validateParams(withPatch(path, value))).toThrow(msg);
});

test('pesan diawali nama bangunan', () => {
  expect(() => validateParams(withPatch('footprint.side', -1))).toThrow(/^Params Bale Bonter tidak valid:/);
});
