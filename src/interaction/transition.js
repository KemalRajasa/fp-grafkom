// Luncuran kamera antar-posisi (fungsi murni).
import { guardCameraY, minCameraHeight, GUARD_CONFIG } from './cameraGuard.js';

export const FLIGHT_CONFIG = {
  duration: 1, // s
  liftTime: 0.4, // s: waktu naik penuh bila luncuran mulai dari bawah batas penjaga (mis. keluar mode jalan)
};

const smoothstep = (t) => t * t * (3 - 2 * t);

/**
 * Luncuran halus dari `from` ke `to`, masing-masing { position, target }.
 * @returns {{ step(dt): { position: number[], target: number[], done: boolean } }}
 */
export function createTransition(from, to, duration = 1) {
  const start = { position: [...from.position], target: [...from.target] };
  const end = { position: [...to.position], target: [...to.target] };
  let elapsed = 0;
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  return {
    step(dt) {
      elapsed = Math.min(duration, elapsed + Math.max(0, dt));
      const done = elapsed >= duration;
      if (done) return { position: [...end.position], target: [...end.target], done };
      const k = smoothstep(elapsed / duration);
      return { position: mix(start.position, end.position, k), target: mix(start.target, end.target, k), done };
    },
  };
}

/**
 * Luncuran yang dijaga: kamera tidak menembus bangunan. Bila titik awal sudah berada di bawah batas penjaga
 * (berdiri di bawah tepi atap), penjaga diterapkan bertahap selama `liftTime` agar tidak ada lompatan.
 * @returns {{ step(dt): { position: number[], target: number[], done: boolean } }}
 */
export function createFlight(from, to, boxes, { duration, liftTime } = FLIGHT_CONFIG, guard = GUARD_CONFIG) {
  const transition = createTransition(from, to, duration);
  const [x0, y0, z0] = from.position;
  const startsBelow = y0 < minCameraHeight(x0, z0, boxes, guard) - 1e-6;
  let elapsed = 0;
  return {
    step(dt) {
      const result = transition.step(dt);
      elapsed += Math.max(0, dt);
      const weight = startsBelow && !result.done ? smoothstep(Math.min(1, elapsed / liftTime)) : 1;
      const [x, y, z] = result.position;
      result.position = [x, guardCameraY({ x, y, z }, boxes, guard, weight), z];
      return result;
    },
  };
}
