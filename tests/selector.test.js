import { test, expect } from 'vitest';
import { keyToView } from '../src/ui/selector.js';

const V = [{ id: 'desa' }, { id: 'baleTani' }, { id: 'baleBonder' }];

test('tombol angka sesuai urutan, baris atas dan numpad', () => {
  expect(keyToView({ code: 'Digit1' }, V, 'orbit')).toBe('desa');
  expect(keyToView({ code: 'Digit2' }, V, 'orbit')).toBe('baleTani');
  expect(keyToView({ code: 'Numpad3' }, V, 'orbit')).toBe('baleBonder');
});

test.each([
  { code: 'Digit4' },
  { code: 'Digit0' },
  { code: 'KeyF' },
  { code: 'Digit1', ctrlKey: true },
  { code: 'Digit1', altKey: true },
  { code: 'Digit1', metaKey: true },
  { code: 'Digit1', repeat: true },
])('%o diabaikan', (e) => {
  expect(keyToView(e, V, 'orbit')).toBeNull();
});

test('diabaikan saat mode jalan', () => {
  expect(keyToView({ code: 'Digit1' }, V, 'walk')).toBeNull();
});
