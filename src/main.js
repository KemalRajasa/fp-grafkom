import * as THREE from 'three';
import { createEnvironment } from './scene/environment.js';
import { createCameraControls } from './interaction/controls.js';
import { createVillage } from './scene/village.js';
import { createViews } from './interaction/views.js';
import { createInfoPanel, createHints, uiVisibility } from './ui/info.js';
import { isCutawayKey, setCutaway } from './interaction/cutaway.js';
import { createSelector, keyToView } from './ui/selector.js';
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
const views = createViews(village.buildings);
const infoPanel = createInfoPanel(ui);
const hints = createHints(ui, views.length);
const selector = createSelector(ui, views, (id) => controls.selectView(id));
setupDebug(scene, village.buildings);

let mode = 'orbit';
let cutaway = false; // atap disembunyikan (tombol C)
let activeView = views[0];
function refreshUi() {
  const visible = uiVisibility(mode, activeView.building);
  infoPanel.setVisible(visible.info);
  hints.setVisible(visible.hints);
  selector.setVisible(visible.selector);
}

const controls = createCameraControls(camera, renderer, {
  buildings: village.buildings,
  views,
  onModeChange: (next) => {
    mode = next;
    if (next === 'walk') { cutaway = false; setCutaway(village.buildings, false); } // jalan: atap selalu terlihat
    hints.setMode(mode);
    refreshUi();
  },
  onViewChange: (view) => {
    activeView = view;
    infoPanel.setBuilding(view.building);
    selector.setActive(view.id);
    refreshUi();
  },
});
window.addEventListener('keydown', (e) => {
  const id = keyToView(e, views, controls.mode());
  if (id) controls.selectView(id);
  if (isCutawayKey(e, controls.mode())) {
    cutaway = !cutaway;
    setCutaway(village.buildings, cutaway);
  }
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
