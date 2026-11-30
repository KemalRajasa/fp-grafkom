import * as THREE from 'three';
import { computeColliders } from './interaction/collision.js';

function sizeOf(obj) {
  const s = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
  return `${s.x.toFixed(2)} × ${s.y.toFixed(2)} × ${s.z.toFixed(2)} m`;
}

function logTree(obj, depth = 0) {
  if (!obj.isGroup && !obj.isScene && depth > 0) return; // cukup group (bukan setiap mesh)
  console.log(`${'  '.repeat(depth)}${obj.name || obj.type}  [${sizeOf(obj)}]`);
  for (const child of obj.children) logTree(child, depth + 1);
}

/** Mode debug (`?debug` di URL): sumbu, kotak bangunan & tabrakan, pohon scene di konsol. */
export function setupDebug(scene, buildings) {
  if (!new URLSearchParams(window.location.search).has('debug')) return;

  scene.add(new THREE.AxesHelper(2));
  for (const b of buildings) scene.add(new THREE.Box3Helper(new THREE.Box3().setFromObject(b), 0xffff00));
  for (const c of computeColliders(buildings)) {
    const box = new THREE.Box3(new THREE.Vector3(c.minX, 0, c.minZ), new THREE.Vector3(c.maxX, 2, c.maxZ));
    scene.add(new THREE.Box3Helper(box, 0xff3333));
  }
  console.groupCollapsed('Pohon scene (debug)');
  for (const b of buildings) logTree(b);
  console.groupEnd();
}
