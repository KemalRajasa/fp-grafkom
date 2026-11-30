import { test, expect } from 'vitest';
import * as THREE from 'three';
import { uiVisibility } from '../src/ui/info.js';
import { applyRendererSettings } from '../src/scene/rendererSettings.js';

test('mode jalan: panel info dan petunjuk disembunyikan (spec §5.8); orbit: tampil', () => {
  expect(uiVisibility('walk')).toEqual({ info: false, hints: false });
  expect(uiVisibility('orbit')).toEqual({ info: true, hints: true });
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
