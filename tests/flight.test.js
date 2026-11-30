import { test, expect } from 'vitest';
import { createFlight } from '../src/interaction/transition.js';
import { minCameraHeight, GUARD_CONFIG } from '../src/interaction/cameraGuard.js';

const BOXES = [{ minX: -1, maxX: 1, minZ: -1, maxZ: 1, maxY: 5 }];
const floor = ([x, , z]) => minCameraHeight(x, z, BOXES, GUARD_CONFIG);
const DEST = { position: [0, 8, 12], target: [0, 2, 0] };

function frames(flight, dt = 1 / 60) {
  const out = [];
  for (let i = 0; i < 200; i++) {
    const s = flight.step(dt);
    out.push(s);
    if (s.done) return out;
  }
  throw new Error('luncuran tidak selesai');
}

test('mulai dari bawah atap: tidak melompat, lalu dijaga, dan berakhir tepat di tujuan', () => {
  const from = { position: [1.5, 1.6, 0], target: [1.5, 1.6, -5] };
  expect(floor(from.position)).toBeGreaterThan(4); // memang di bawah batas penjaga
  const f = frames(createFlight(from, DEST, BOXES));
  let y = from.position[1];
  for (const s of f) {
    expect(Math.abs(s.position[1] - y)).toBeLessThan(0.5); // lompatan = beberapa meter dalam satu frame
    y = s.position[1];
  }
  expect(f[0].position[1] - from.position[1]).toBeLessThan(0.2);
  for (const s of f.slice(30)) expect(s.position[1]).toBeGreaterThanOrEqual(floor(s.position) - 1e-9); // setelah 0,5 s
  expect(f.at(-1).position).toEqual(DEST.position);
  expect(f.at(-1).target).toEqual(DEST.target);
});

test('mulai dari atas batas: setiap frame di atas penjaga, walau lintasannya menembus bangunan', () => {
  const from = { position: [-6, 1, 0], target: [0, 1, 0] };
  const to = { position: [6, 1, 0], target: [0, 1, 0] };
  const f = frames(createFlight(from, to, BOXES));
  for (const s of f) expect(s.position[1]).toBeGreaterThanOrEqual(floor(s.position) - 1e-9);
  expect(Math.max(...f.map((s) => s.position[1]))).toBeGreaterThan(5);
});

test('frame panjang: langsung tiba di tujuan', () => {
  const s = createFlight({ position: [1.5, 1.6, 0], target: [0, 1, 0] }, DEST, BOXES).step(30);
  expect(s).toEqual({ position: DEST.position, target: DEST.target, done: true });
});
