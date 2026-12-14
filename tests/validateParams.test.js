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
  ['door.height', 2.2, /pintu/],
  ['window.offsetX', 0.5, /jendela/],
  ['window.offsetX', 2.6, /jendela/],
  ['window.sill', 1.7, /jendela/],
  ['roof.eaveHeight', 4.3, /atap/],
  ['roof.eaveHeight', 2.6, /atap/],
  ['roof.breakHalfWidth', 4.0, /atap/],
  ['roof.ridgeLength', 6.0, /atap/],
  ['roof.gableHeight', 1.9, /atap/],
  ['roof.ridgeOffsetZ', -2.4, /bubungan/],
  ['interior.sesangkokDepth', 4.2, /interior/], // zona melebihi kedalaman denah
  ['interior.stairs.count', 2.5, /interior/], // bukan bilangan bulat
  ['interior.stairs.tread', 0.5, /interior/], // tangga (3 × 0,5 + sekat) tidak muat di sesangkok 1,35
  ['interior.partition.doorHeight', 1.7, /interior/], // 0,45 + 1,7 > 2,85 − 0,75 → pintu menembus sekat
  ['interior.divider.x', 2.8, /interior/], // sekat di luar denah
  ['interior.divider.gap', 3.0, /interior/], // celah ≥ kedalaman bale-dalem
  ['interior.partition.doorWidth', 6, /interior/], // pintu lebih lebar dari denah
  ['interior.kitchen.sempare.shelfHeights', [0.4, 0.9], /dapur/], // rak bawah 0,40 < jangkih+periuk 0,43 dan selau 0,50
  ['interior.kitchen.sempare.length', 3.0, /dapur/], // lebih panjang dari bale-dalem 2,70
  ['interior.kitchen.jangkih.z', [-0.72, 0.45], /dapur/], // tungku keluar dari zona bale-dalem (z ≤ 0,50)
  ['interior.kitchen.belanjaq.bottom', 1.5, /dapur/], // puncak 3,0 > balok atas 2,85
  ['interior.kitchen.ampera.x', 0.6, /dapur/], // peti menembus sekat kamar (0,6+0,375 > 0,81)
  ['interior.kitchen.fire.ember', [0.2, 0.15, 0.1], /dapur/], // bara lebih tinggi dari lubang api 0,13
  ['interior.kitchen.sempare.height', 2.1, /dapur/], // puncak 3,30 > atap ±3,14 di sudut kiri belakang
  ['interior.bedroom.geguluq.zFront', -0.5, /kamar/], // ujung belakang −2,30 < dinding belakang −2,20
  ['interior.bedroom.geguluq.width', 2.0, /kamar/], // x mulai 0,70 < sekat kamar 0,86
  ['interior.bedroom.geguluq.zFront', 0.6, /kamar/], // menembus sekat depan bale-dalem (z > 0,50)
  ['interior.bedroom.kasur.height', 1.3, /kamar/], // balai + kasur ≥ dasar para-para
  ['interior.keluquq.top', 2.4, /keluquq/], // puncak 3,15 > atap 3,05 di z 1,85
  ['interior.keluquq.top', 1.4, /keluquq/], // dasar balok 2,06 < kusen atas pintu 2,20
  ['interior.keluquq.bearerX', [-2.75, 0, 2.6], /keluquq/], // balok menembus dinding kiri / balok keliling
])('%s = %s ditolak', (path, value, msg) => {
  expect(() => validateParams(withPatch(path, value))).toThrow(msg);
});
