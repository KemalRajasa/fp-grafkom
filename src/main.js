import * as THREE from 'three';
import { createEnvironment } from './scene/environment.js';
import { createCameraControls } from './interaction/controls.js';
import { createVillage } from './scene/village.js';
import { createViews } from './interaction/views.js';
import { createInfoPanel, createHints, uiVisibility } from './ui/info.js';
import { isCutawayKey, setCutaway } from './interaction/cutaway.js';
import { isClick, isShown, pickPart } from './interaction/pick.js';
import { createSelector, keyToView } from './ui/selector.js';
import { createPartCard } from './ui/partCard.js';
import { createCutawayButton } from './ui/cutawayButton.js';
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
const partCard = createPartCard(ui, { onClose: () => clearPick() });
const cutawayButton = createCutawayButton(ui, () => setCutawayState(!cutaway));
// Kotak sorot bagian yang diklik: satu helper dipakai ulang.
const highlight = new THREE.Box3Helper(new THREE.Box3(), 0xffd27a);
highlight.visible = false;
scene.add(highlight);
let picked = null; // mesh bagian yang sedang terpilih
setupDebug(scene, village.buildings);

let mode = 'orbit';
let cutaway = false; // atap disembunyikan (tombol C)
let activeView = views[0];
function refreshUi() {
  const visible = uiVisibility(mode, activeView.building);
  infoPanel.setVisible(visible.info);
  hints.setVisible(visible.hints);
  selector.setVisible(visible.selector);
  partCard.setVisible(visible.part);
  cutawayButton.setVisible(visible.cutaway);
}

/** Tutup kartu bagian dan sorotannya. */
function clearPick() {
  picked = null;
  partCard.hide();
  highlight.visible = false;
}

/** Satu-satunya jalan mengubah potong atap (tombol C, tombol layar, mode jalan), agar tombol selalu sinkron. */
function setCutawayState(on) {
  cutaway = on;
  setCutaway(village.buildings, cutaway);
  cutawayButton.setActive(cutaway);
  controls.setRoam(on); // atap terpotong: kamera orbit boleh menjelajah (WASD) di atas rumah
  if (picked && !isShown(picked)) clearPick(); // mis. atap terpilih lalu dipotong
}

const controls = createCameraControls(camera, renderer, {
  buildings: village.buildings,
  views,
  onModeChange: (next) => {
    mode = next;
    if (next === 'walk') clearPick(); // jalan: layar bersih; potong atap tetap sesuai keadaan terakhir
    hints.setMode(mode);
    refreshUi();
  },
  onViewChange: (view) => {
    activeView = view;
    clearPick();
    infoPanel.setBuilding(view.building);
    selector.setActive(view.id);
    refreshUi();
  },
});
window.addEventListener('keydown', (e) => {
  const id = keyToView(e, views, controls.mode());
  if (id) controls.selectView(id);
  if (isCutawayKey(e)) setCutawayState(!cutaway);
});

// Klik (bukan seret) pada bangunan aktif di mode orbit: kartu info bagian + kotak sorot.
const raycaster = new THREE.Raycaster();
let pointerDown = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button === 0) pointerDown = { x: e.clientX, y: e.clientY };
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (e.button !== 0 || !pointerDown) return;
  const down = pointerDown;
  pointerDown = null;
  if (!isClick(down, { x: e.clientX, y: e.clientY }) || controls.mode() === 'walk' || activeView.building == null) return;
  const rect = renderer.domElement.getBoundingClientRect();
  raycaster.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), camera);
  const building = village.buildings.find((b) => b.userData.namaIndonesia === activeView.building);
  const hit = building ? pickPart(raycaster.intersectObject(building, true)) : null;
  if (!hit) { clearPick(); return; }
  picked = hit.object;
  partCard.show(hit.part);
  highlight.box.setFromObject(hit.object);
  highlight.visible = true;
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
