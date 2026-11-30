import * as THREE from 'three';
import { createEnvironment } from './scene/environment.js';
import { createCameraControls } from './interaction/controls.js';
import { createVillage } from './scene/village.js';
import { createInfoPanel, createHints, uiVisibility } from './ui/info.js';
import { setupDebug } from './debug.js';
import './ui/style.css';
import { getMaterials, loadTextures } from './shared/materials.js';
import { applyRendererSettings } from './scene/rendererSettings.js';

const app = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true });
applyRendererSettings(renderer, window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(0, 9, 20);
camera.lookAt(0, 2, 0);

/** Callback per frame: (dt detik) => void. Modul lain mendaftar lewat onUpdate. */
const updaters = [];
export function onUpdate(fn) {
  updaters.push(fn);
}

const village = createVillage();
scene.add(village.group);
const environment = createEnvironment(scene, renderer, { bounds: village.bounds });
// Tekstur dimuat di latar belakang; sampai selesai (atau bila gagal) material tampil dengan warna polos.
loadTextures(getMaterials(), { anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });

const ui = document.getElementById('ui');
const infoPanel = createInfoPanel(ui, 'Bale Tani');
const hints = createHints(ui);
setupDebug(scene, village.buildings);
const controls = createCameraControls(camera, renderer, {
  buildings: village.buildings,
  onModeChange: (mode) => {
    const v = uiVisibility(mode);
    infoPanel.setVisible(v.info);
    hints.setVisible(v.hints);
    hints.setMode(mode);
  },
});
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
