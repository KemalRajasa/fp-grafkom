import { test, expect } from 'vitest';
import { defaultParams } from '../src/buildings/baleTani/params.js';
import { validateParams } from '../src/buildings/baleTani/validate.js';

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
  ['footprint.width', -1, /positif/],
  ['door.width', 6, /pintu/],
  ['door.height', 1.6, /pintu/],
  ['window.offsetX', 0.5, /jendela/],
  ['window.offsetX', 2.6, /jendela/],
  ['window.sill', 1.3, /jendela/],
  ['roof.eaveHeight', 3.5, /atap/],
  ['roof.eaveHeight', 1.9, /atap/],
  ['roof.breakHalfWidth', 4.0, /atap/],
  ['roof.ridgeLength', 6.0, /atap/],
  ['roof.gableHeight', 1.9, /atap/],
  ['roof.ridgeOffsetZ', -2.4, /bubungan/],
  ['interior.sesangkokDepth', 4.2, /interior/], // zona melebihi kedalaman denah
  ['interior.stairs.count', 2.5, /interior/], // bukan bilangan bulat
  ['interior.stairs.tread', 0.5, /interior/], // tangga (3 × 0,5 + sekat) tidak muat di sesangkok 1,35
  ['interior.partition.doorHeight', 1.0, /interior/], // 0,45 + 1,0 > 2,10 − 0,75 → pintu menembus sekat
  ['interior.divider.x', 2.8, /interior/], // sekat di luar denah
  ['interior.divider.gap', 3.0, /interior/], // celah ≥ kedalaman bale-dalem
  ['interior.partition.doorWidth', 6, /interior/], // pintu lebih lebar dari denah
])('%s = %s ditolak', (path, value, msg) => {
  expect(() => validateParams(withPatch(path, value))).toThrow(msg);
});
