import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { getMaterials } from '../shared/materials.js';
import { timeOfDayValues, sunDirection, DEFAULT_TIME } from './timeOfDay.js';
import { shadowFrame } from './shadowFrame.js';

const SUN_DISTANCE = 60; // jarak lampu matahari dari pusat desa (m)
const GROUND_SIZE = 400;

/**
 * Langit, matahari (dengan bayangan), cahaya pantul, dan tanah.
 * @param {{ bounds: THREE.Box3 }} options  kotak batas desa; area bayangan dihitung darinya
 * @returns {{ sun, hemi, sky, ground, setTimeOfDay(t), update(dt) }}
 */
export function createEnvironment(scene, renderer, { bounds }) {
  const { min, max } = bounds;
  const { center, extent } = shadowFrame({ minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z });
  const sky = new Sky();
  sky.scale.setScalar(1000);
  sky.material.uniforms.mieCoefficient.value = 0.005;
  sky.material.uniforms.mieDirectionalG.value = 0.8;
  scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffffff, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -extent, right: extent, top: extent, bottom: -extent,
    near: 1, far: SUN_DISTANCE * 2,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3; // tepi bayangan lembut (PCFShadowMap r187)
  sun.target.position.set(...center);
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(0xbcd7ff, 0x5a5030, 0.9);
  scene.add(hemi);

  // Cahaya bulan lembut saat senja/malam agar pemukiman dan vegetasi tetap jelas terlihat.
  const moonLight = new THREE.DirectionalLight(0x9bb8e8, 0);
  moonLight.position.set(18, 28, 22);
  scene.add(moonLight);

  const groundGeo = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
  const uv = groundGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * GROUND_SIZE, uv.getY(i) * GROUND_SIZE); // UV dalam meter
  const ground = new THREE.Mesh(groundGeo, getMaterials().ground);
  ground.name = 'Tanah';
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  function setTimeOfDay(t) {
    const v = timeOfDayValues(t);
    const dir = new THREE.Vector3(...sunDirection(v.elevationDeg, v.azimuthDeg));
    sky.material.uniforms.sunPosition.value.copy(dir);
    sky.material.uniforms.turbidity.value = v.turbidity;
    sky.material.uniforms.rayleigh.value = v.rayleigh;
    sun.position.copy(dir).multiplyScalar(SUN_DISTANCE).add(sun.target.position);
    sun.intensity = v.sunIntensity;
    sun.color.setHex(v.sunColor);
    sun.visible = v.sunIntensity > 0;
    const nightFactor = Math.max(0, Math.min(1, (1.2 - v.sunIntensity) / 1.2));
    moonLight.intensity = nightFactor * 0.72;
    hemi.intensity = Math.max(v.hemiIntensity, 0.42);
    renderer.toneMappingExposure = Math.max(v.exposure, 0.50);
  }

  function update(dt) {
    sky.material.uniforms.time.value += dt; // awan bergerak pelan
  }

  setTimeOfDay(DEFAULT_TIME);
  return { sun, hemi, sky, ground, setTimeOfDay, update };
}
