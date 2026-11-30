import * as THREE from 'three';

/**
 * Pengaturan renderer bersama. PCFSoftShadowMap dihapus di three r187 (memicu peringatan konsol), jadi dipakai
 * PCFShadowMap; kelembutan bayangan diatur lewat sun.shadow.radius di environment.js.
 */
export function applyRendererSettings(renderer, devicePixelRatio) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
}
