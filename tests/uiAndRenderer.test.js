import { test, expect } from 'vitest';
import * as THREE from 'three';
import { uiVisibility, hintText } from '../src/ui/info.js';
import { applyRendererSettings } from '../src/scene/rendererSettings.js';

test('mode jalan: panel info, petunjuk, dan tombol disembunyikan (layar bersih untuk rekaman)', () => {
  expect(uiVisibility('walk', 'Bale Tani')).toEqual({ info: false, hints: false, selector: false, part: false, cutaway: false });
});

test('orbit: panel info hanya tampil di tampilan bangunan', () => {
  expect(uiVisibility('orbit', null)).toEqual({ info: false, hints: true, selector: true, part: false, cutaway: true });
  expect(uiVisibility('orbit', 'Bale Tani')).toEqual({ info: true, hints: true, selector: true, part: true, cutaway: true });
});

test('petunjuk orbit menyebut jumlah tombol tampilan', () => {
  expect(hintText('orbit', 3)).toBe('Seret: putar · Gulir: zoom · WASD/klik kanan: geser · Klik: info bagian · 1–3: tampilan · C: potong atap · F: jalan');
  expect(hintText('orbit', 4)).toContain('1–4: tampilan');
  expect(hintText('walk', 3)).toBe('WASD: jalan · Shift: lari · Mouse: menoleh · C: potong atap · F/Esc: keluar');
});

test('renderer: tidak memakai PCFSoftShadowMap (dihapus di r187 → peringatan konsol)', () => {
  const r = { shadowMap: {}, setPixelRatio() {} };
  applyRendererSettings(r, 1);
  expect(r.shadowMap.enabled).toBe(true);
  expect(r.shadowMap.type).toBe(THREE.PCFShadowMap);
  expect(r.toneMapping).toBe(THREE.ACESFilmicToneMapping);
  expect(r.outputColorSpace).toBe(THREE.SRGBColorSpace);
});

test('renderer: pixel ratio maksimal 2', () => {
  let ratio = null;
  const r = { shadowMap: {}, setPixelRatio(v) { ratio = v; } };
  applyRendererSettings(r, 3);
  expect(ratio).toBe(2);
  applyRendererSettings(r, 1.25);
  expect(ratio).toBe(1.25);
});
