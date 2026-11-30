import * as THREE from 'three';
import { createEnvironment } from './scene/environment.js';
import { createCameraControls } from './interaction/controls.js';
import { createVillage } from './scene/village.js';

const app = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(8, 4, 11);
camera.lookAt(0, 2, 0);

/** Callback per frame: (dt detik) => void. Modul lain mendaftar lewat onUpdate. */
const updaters = [];
export function onUpdate(fn) {
  updaters.push(fn);
}

const environment = createEnvironment(scene, renderer);
const village = createVillage();
scene.add(village.group);
const controls = createCameraControls(camera, renderer);
onUpdate((dt) => environment.update(dt));
onUpdate((dt) => controls.update(dt));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const timer = new THREE.Timer();
timer.connect(document); // jeda saat tab tersembunyi tidak menghasilkan dt raksasa
renderer.setAnimationLoop((timestamp) => {
  timer.update(timestamp);
  const dt = timer.getDelta();
  for (const fn of updaters) fn(dt);
  renderer.render(scene, camera);
});
