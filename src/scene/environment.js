import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { getMaterials } from '../shared/materials.js';
import { timeOfDayValues, sunDirection, DEFAULT_TIME } from './timeOfDay.js';

const SUN_DISTANCE = 60; // jarak lampu matahari dari pusat desa (m)
const SHADOW_EXTENT = 15; // setengah lebar kamera bayangan (m), Tahap 1: satu rumah
const GROUND_SIZE = 400;

/**
 * Langit, matahari (dengan bayangan), cahaya pantul, dan tanah.
 * @returns {{ sun, hemi, sky, ground, setTimeOfDay(t), update(dt) }}
 */
export function createEnvironment(scene, renderer) {
  const sky = new Sky();
  sky.scale.setScalar(1000);
  sky.material.uniforms.mieCoefficient.value = 0.005;
  sky.material.uniforms.mieDirectionalG.value = 0.8;
  scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffffff, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -SHADOW_EXTENT, right: SHADOW_EXTENT, top: SHADOW_EXTENT, bottom: -SHADOW_EXTENT,
    near: 1, far: SUN_DISTANCE * 2,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3; // tepi bayangan lembut (PCFShadowMap r187)
  sun.target.position.set(0, 0, 0);
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(0xbcd7ff, 0x5a5030, 0.9);
  scene.add(hemi);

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
    sun.position.copy(dir).multiplyScalar(SUN_DISTANCE);
    sun.intensity = v.sunIntensity;
    sun.color.setHex(v.sunColor);
    sun.visible = v.sunIntensity > 0;
    hemi.intensity = v.hemiIntensity;
    renderer.toneMappingExposure = v.exposure;
  }

  function update(dt) {
    sky.material.uniforms.time.value += dt; // awan bergerak pelan
  }

  setTimeOfDay(DEFAULT_TIME);
  return { sun, hemi, sky, ground, setTimeOfDay, update };
}
