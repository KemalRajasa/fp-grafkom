import * as THREE from 'three';
import { namedGroup } from '../shared/parts.js';

// Posisi lampu pelita (koordinat lokal masing-masing bangunan) agar tetap terang hangat di siang & malam.
const INTERIOR_LIGHT_SPECS = {
  baleTani: [
    { local: [0, 2.35, 1.15], color: 0xffb86c, dayIntensity: 1.4, nightIntensity: 5.5, distance: 8.5 }, // sesangkok
    { local: [0.1, 2.65, -0.75], color: 0xffa854, dayIntensity: 1.6, nightIntensity: 6.5, distance: 9.5 }, // bale-dalem
  ],
  baleBonder: [
    { local: [0, 2.95, 0.6], color: 0xffbe74, dayIntensity: 1.8, nightIntensity: 7.5, distance: 12 }, // ruang tengah
    { local: [0, 2.75, -1.9], color: 0xffb262, dayIntensity: 1.6, nightIntensity: 6.5, distance: 11 }, // area instrumen
  ],
  baleLumbung: [
    { local: [0, 3.65, 0.05], color: 0xffbc6e, dayIntensity: 1.5, nightIntensity: 5.8, distance: 7.5 }, // ruang simpan atas
    { local: [0, 1.82, 0], color: 0xffb05c, dayIntensity: 0.6, nightIntensity: 4.5, distance: 7.5 }, // kolong berugaq
  ],
};

/**
 * Pencahayaan interior hangat (pelita / lampu minyak) di dalam semua bangunan desa.
 * Tidak mengubah jumlah light di dalam modul bangunan sendiri (menjaga kontrak tes bangunan).
 * @returns {{ group: THREE.Group, lights: THREE.PointLight[], updateTimeOfDay(sunIntensity: number) }}
 */
export function createInteriorLights(buildings) {
  const group = namedGroup('LampuInterior');
  const entries = [];

  for (const building of buildings) {
    const specs = INTERIOR_LIGHT_SPECS[building.userData?.id];
    if (!specs) continue;
    building.updateWorldMatrix(true, false);
    const scale = building.scale?.x || 1;
    for (const s of specs) {
      const worldPos = building.localToWorld(new THREE.Vector3(...s.local));
      const light = new THREE.PointLight(s.color, s.dayIntensity, s.distance * scale, 1.5);
      light.position.copy(worldPos);
      light.castShadow = false;
      group.add(light);
      entries.push({ light, dayIntensity: s.dayIntensity, nightIntensity: s.nightIntensity });
    }
  }

  return {
    group,
    lights: entries.map((e) => e.light),
    updateTimeOfDay(sunIntensity) {
      const dusk = Math.max(0, Math.min(1, (1.5 - sunIntensity) / 1.5));
      for (const e of entries) {
        e.light.intensity = e.dayIntensity + (e.nightIntensity - e.dayIntensity) * dusk;
      }
    },
  };
}
