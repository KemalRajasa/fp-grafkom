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
])('%s = %s ditolak', (path, value, msg) => {
  expect(() => validateParams(withPatch(path, value))).toThrow(msg);
});
