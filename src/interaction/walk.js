import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { resolveMovement } from './collision.js';

/** Mode jalan untuk merekam video demo. Semua angka bisa disetel di sini. */
export const WALK_CONFIG = {
  eyeHeight: 1.6, // m
  walkSpeed: 1.4, // m/s
  runSpeed: 3.0, // m/s
  accel: 8, // 1/s: semakin besar, semakin cepat mencapai kecepatan target
  radius: 0.3, // m: jari-jari badan untuk tabrakan
  maxDt: 0.1, // s: lonjakan waktu frame di-clamp (mis. setelah pindah tab)
  bounds: { minX: -40, maxX: 40, minZ: -40, maxZ: 40 },
};

/**
 * Satu langkah gerak (fungsi murni). yaw 0 = maju ke −Z; yaw π/2 = maju ke −X.
 * @returns {{x:number, z:number, vx:number, vz:number}}
 */
export function updateWalkState(state, input, dt, config, colliders) {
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

  const dx = vx * step, dz = vz * step;
  const p = resolveMovement({ x: state.x, z: state.z }, { x: dx, z: dz }, colliders, config.radius, config.bounds);
  if (Math.abs(p.x - (state.x + dx)) > 1e-9) vx = 0;
  if (Math.abs(p.z - (state.z + dz)) > 1e-9) vz = 0;
  return { x: p.x, z: p.z, vx, vz };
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
 * @returns {{ enter(), exit(), update(dt), isActive(): boolean, onChange(cb: (active:boolean)=>void) }}
 */
export function createWalkController(camera, domElement, { getColliders, config = WALK_CONFIG }) {
  const controls = new PointerLockControls(camera, domElement);
  const input = { forward: false, back: false, left: false, right: false, run: false, yaw: 0 };
  let state = { x: 0, z: 0, vx: 0, vz: 0 };
  let active = false;
  const listeners = [];
  const notify = () => listeners.forEach((cb) => cb(active));

  const clearInput = () => { for (const k of Object.values(KEYS)) input[k] = false; };

  controls.addEventListener('lock', () => {
    const p = resolveMovement(camera.position, { x: 0, z: 0 }, getColliders(), config.radius, config.bounds);
    state = { x: p.x, z: p.z, vx: 0, vz: 0 };
    camera.position.set(p.x, config.eyeHeight, p.z);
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
    update(dt) {
      if (!active) return;
      camera.rotation.reorder('YXZ');
      input.yaw = camera.rotation.y;
      state = updateWalkState(state, input, dt, config, getColliders());
      camera.position.set(state.x, config.eyeHeight, state.z);
    },
  };
}
