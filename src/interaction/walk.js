import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

/** Mode jalan orang pertama (tinggi pria Indonesia rata-rata 165 cm: mata 1,53 m + ruang kepala 0,12 m). */
export const WALK_CONFIG = {
  eyeHeight: 1.53, // m (tinggi badan ~165 cm)
  walkSpeed: 3.2, // m/s (gerak jalan responsif sesuai skala desa)
  runSpeed: 6.0, // m/s (lari cepat)
  accel: 24, // 1/s: responsif saat mulai dan berhenti
  radius: 0.28, // m: jari-jari badan untuk tabrakan & pintu tradisional
  maxDt: 0.1, // s: lonjakan waktu frame di-clamp (mis. setelah pindah tab)
  bounds: { minX: -40, maxX: 40, minZ: -40, maxZ: 40 },
  maxStep: 0.48, // m: undakan/anak tangga tertinggi yang dinaiki otomatis (termasuk undakan terskala & tangga Bale Bonder)
  kneeOffset: 0.05, // m: sinar badan di atas lantai + maxStep + ini (lebih tinggi dari apa pun yang bisa dinaiki)
  headClear: 0.12, // m: jarak aman mata ke langit-langit (1,53 + 0,12 = 1,65 m)
  minEye: 0.6, // m: mata minimal di atas lantai (menunduk melewati pintu rendah)
  eyeRate: 14, // 1/s: seberapa cepat tinggi mata menuju tinggi targetnya
  sideRay: 0.5, // × radius: sinar badan samping di kiri-kanan arah gerak
};

/**
 * Langit-langit terendah di atas kepala, di pusat dan empat titik sejauh radius badan (untuk tinggi mata saja). Di bawah
 * atap yang miring curam, langit-langit tepat di atas pusat saja membuat bagian depan kepala menembus atap. Sinar dimulai
 * setinggi lantai + minEye agar titik yang jatuh di dalam dinding atau pondasi tidak menghitung dinding itu.
 */
function headCeiling(world, config, x, z, floorY) {
  const r = config.radius, fromY = floorY + config.minEye;
  return Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([ox, oz]) => world.ceilingAt(x + ox, z + oz, fromY)));
}

/**
 * Satu sub-langkah sepanjang satu sumbu. Ditolak (null) bila ada penghalang di depan badan (tiga sinar setinggi
 * lutut), permukaan di bawah titik tujuan atau tepi depan badan tidak boleh diinjak (perabot, daun pintu), atau langit-langit
 * di sana terlalu rendah untuk menunduk sekalipun.
 * @returns {{x:number, z:number, y:number}|null}
 */
function tryStep(world, config, x, z, y, axis, d) {
  const dirX = axis === 'x' ? Math.sign(d) : 0, dirZ = axis === 'z' ? Math.sign(d) : 0;
  const tx = x + (axis === 'x' ? d : 0), tz = z + (axis === 'z' ? d : 0);
  const kneeY = y + config.maxStep + config.kneeOffset;
  const length = config.radius + Math.abs(d);
  const side = config.sideRay * config.radius;
  for (const off of [0, side, -side]) {
    if (world.obstacle(x - dirZ * off, kneeY, z + dirX * off, dirX, dirZ, length)) return null;
  }
  const floor = world.floorAt(tx, tz, y + config.maxStep + 0.01);
  if (!floor.walkable) return null;
  // Tepi depan badan juga tidak boleh menimpa perabot rendah (balai, kasur, tungku) yang lolos dari sinar lutut.
  if (!world.floorAt(tx + dirX * config.radius, tz + dirZ * config.radius, y + config.maxStep + 0.01).walkable) return null;
  if (world.ceilingAt(tx, tz, floor.y + 0.05) - floor.y < config.minEye + config.headClear) return null;
  return { x: tx, z: tz, y: floor.y };
}

/**
 * Satu langkah gerak (fungsi murni). yaw 0 = maju ke −Z; yaw π/2 = maju ke −X.
 * state: x, z (posisi), y (lantai di bawah kaki), eye (tinggi mata absolut), vx, vz.
 * @param {object} world  WalkWorld (lihat walkWorld.js)
 * @returns {{x:number, z:number, y:number, eye:number, vx:number, vz:number}}
 */
export function updateWalkState(state, input, dt, config, world) {
  const step = Math.min(dt, config.maxDt);
  if (!(step > 0)) return { ...state };

  const f = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
  const s = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw);
  let wx = -sin * f + cos * s;
  let wz = -cos * f - sin * s;
  const len = Math.hypot(wx, wz);
  const speed = input.run ? config.runSpeed : config.walkSpeed;
  if (len > 0) { wx = (wx / len) * speed; wz = (wz / len) * speed; }

  const k = 1 - Math.exp(-config.accel * step);
  let vx = state.vx + (wx - state.vx) * k;
  let vz = state.vz + (wz - state.vz) * k;

  // Sub-langkah ≤ radius/2, sumbu X lalu Z: menyusur dinding dan tidak melompati panel tipis.
  const dx = vx * step, dz = vz * step;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (config.radius / 2)));
  let x = state.x, z = state.z, y = state.y;
  let blockedX = false, blockedZ = false;
  for (let i = 0; i < n; i++) {
    for (const axis of ['x', 'z']) {
      const d = (axis === 'x' ? dx : dz) / n;
      if (d === 0 || (axis === 'x' ? blockedX : blockedZ)) continue;
      const next = tryStep(world, config, x, z, y, axis, d);
      if (next) ({ x, z, y } = next);
      else if (axis === 'x') blockedX = true;
      else blockedZ = true;
    }
  }

  const { bounds, radius } = config;
  x = Math.min(bounds.maxX - radius, Math.max(bounds.minX + radius, x));
  z = Math.min(bounds.maxZ - radius, Math.max(bounds.minZ + radius, z));
  if (Math.abs(x - (state.x + dx)) > 1e-9) vx = 0;
  if (Math.abs(z - (state.z + dz)) > 1e-9) vz = 0;

  // Tinggi mata menuju tinggi berdiri, tetapi tidak pernah di atas langit-langit − headClear (turun seketika).
  const target = Math.min(y + config.eyeHeight, headCeiling(world, config, x, z, y) - config.headClear);
  let eye = state.eye + (target - state.eye) * (1 - Math.exp(-config.eyeRate * step));
  eye = Math.min(Math.max(eye, y + config.minEye), target);
  return { x, z, y, eye, vx, vz };
}

/**
 * Ratakan pandangan kamera (pitch & roll 0) dengan arah hadap dipertahankan. Kamera orbit memakai urutan Euler
 * XYZ; rotation.y baru berarti "yaw" setelah diubah ke urutan YXZ.
 */
export function levelCamera(camera) {
  camera.rotation.reorder('YXZ');
  camera.rotation.set(0, camera.rotation.y, 0, 'YXZ');
}

const KEYS = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run',
};

/**
 * Kontroler mode jalan (pointer lock + WASD). Aktif setelah pointer benar-benar terkunci;
 * lepas kunci (Esc, ganti tab, dsb.) selalu mengakhiri mode jalan.
 * getWorld() → WalkWorld (walkWorld.js). getStart(cameraPosition) → {x, z, y, eye}: tempat mulai berjalan saat mode
 * jalan dimasuki (default: tepat di bawah kamera, di tanah).
 * @returns {{ enter(), exit(), update(dt), isActive(): boolean, onChange(cb: (active:boolean)=>void) }}
 */
export function createWalkController(camera, domElement, { getWorld, getStart, config = WALK_CONFIG }) {
  const controls = new PointerLockControls(camera, domElement);
  const input = { forward: false, back: false, left: false, right: false, run: false, yaw: 0 };
  let state = { x: 0, z: 0, y: 0, eye: config.eyeHeight, vx: 0, vz: 0 };
  let active = false;
  const listeners = [];
  const notify = () => listeners.forEach((cb) => cb(active));

  const clearInput = () => { for (const k of Object.values(KEYS)) input[k] = false; };

  controls.addEventListener('lock', () => {
    const start = getStart
      ? getStart(camera.position)
      : { x: camera.position.x, z: camera.position.z, y: 0, eye: config.eyeHeight };
    state = { ...start, vx: 0, vz: 0 };
    camera.position.set(state.x, state.eye, state.z);
    levelCamera(camera);
    clearInput();
    active = true;
    notify();
  });
  controls.addEventListener('unlock', () => {
    clearInput();
    if (active) { active = false; notify(); }
  });

  const onKey = (down) => (e) => {
    const action = KEYS[e.code];
    if (!active || !action) return;
    input[action] = down;
    e.preventDefault();
  };
  window.addEventListener('keydown', onKey(true));
  window.addEventListener('keyup', onKey(false));
  window.addEventListener('blur', clearInput);

  return {
    enter() { if (!active) controls.lock(); },
    exit() { if (controls.isLocked) controls.unlock(); },
    isActive: () => active,
    onChange: (cb) => listeners.push(cb),
    /** Pindahkan pemain seketika ke posisi lantai tertentu (mis. naik/turun tangga Bale Lumbung). */
    teleport(x, y, z, yaw = null) {
      const world = getWorld();
      const ceil = world.ceilingAt(x, z, y + 0.05);
      const eye = Math.min(y + config.eyeHeight, ceil - config.headClear);
      state = { x, z, y, eye: Math.max(y + config.minEye, eye), vx: 0, vz: 0 };
      camera.position.set(state.x, state.eye, state.z);
      if (yaw != null) {
        camera.rotation.reorder('YXZ');
        camera.rotation.set(0, yaw, 0, 'YXZ');
      }
    },
    update(dt) {
      if (!active) return;
      camera.rotation.reorder('YXZ');
      input.yaw = camera.rotation.y;
      state = updateWalkState(state, input, dt, config, getWorld());
      camera.position.set(state.x, state.eye, state.z);
    },
  };
}
