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
  ['interior.kitchen.sempare.shelfHeights', [0.4, 0.9], /dapur/], // rak bawah 0,40 < jangkih+periuk 0,43 dan selau 0,50
  ['interior.kitchen.sempare.length', 3.0, /dapur/], // lebih panjang dari bale-dalem 2,70
  ['interior.kitchen.jangkih.z', [-0.85, 0.1], /dapur/], // tungku keluar dari lajur sempare (z ≤ −0,20)
  ['interior.kitchen.belanjaq.bottom', 1.5, /dapur/], // puncak 3,0 > atap 2,80 di titik itu
  ['interior.kitchen.ampera.x', 0.6, /dapur/], // peti menembus sekat kamar (0,6+0,375 > 0,81)
  ['interior.kitchen.fire.ember', [0.2, 0.15, 0.1], /dapur/], // bara lebih tinggi dari lubang api 0,12
  ['interior.kitchen.sempare.height', 1.3, /dapur/], // puncak 2,50 > atap ±2,39 di sudut kiri belakang
  ['interior.bedroom.geguluq.zFront', -0.4, /kamar/], // ujung belakang −2,20: para-para 2,52 > atap 2,389
  ['interior.bedroom.geguluq.width', 2.0, /kamar/], // x mulai 0,70 < sekat kamar 0,86
  ['interior.bedroom.geguluq.zFront', 0.6, /kamar/], // menembus sekat depan bale-dalem (z > 0,50)
  ['interior.bedroom.kasur.height', 1.3, /kamar/], // balai + kasur ≥ dasar para-para
  ['interior.keluquq.top', 1.6, /keluquq/], // puncak 2,35 > atap 2,295 di z 1,85
  ['interior.keluquq.top', 1.0, /keluquq/], // dasar balok 1,66 < kusen atas pintu 1,90
  ['interior.keluquq.bearerX', [-2.75, 0, 2.6], /keluquq/], // balok menembus dinding kiri / balok keliling
])('%s = %s ditolak', (path, value, msg) => {
  expect(() => validateParams(withPatch(path, value))).toThrow(msg);
});
