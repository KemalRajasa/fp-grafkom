import { test, expect } from 'vitest';
import { timeOfDayValues, sunDirection, DEFAULT_TIME } from '../src/scene/timeOfDay.js';

test('puncak siang paling tinggi', () => {
  expect(timeOfDayValues(0.5).elevationDeg).toBeGreaterThan(timeOfDayValues(0.3).elevationDeg);
  expect(timeOfDayValues(0.5).elevationDeg).toBeGreaterThan(timeOfDayValues(0.7).elevationDeg);
});

test('malam: matahari di bawah horizon, intensitas 0', () => {
  for (const t of [0, 0.1, 0.9, 1]) {
    expect(timeOfDayValues(t).elevationDeg).toBeLessThan(0);
    expect(timeOfDayValues(t).sunIntensity).toBe(0);
  }
});

test('default sore: tinggi 25–45°, dari depan-kanan', () => {
  expect(DEFAULT_TIME).toBe(0.68);
  const v = timeOfDayValues(DEFAULT_TIME);
  expect(v.elevationDeg).toBeGreaterThan(25);
  expect(v.elevationDeg).toBeLessThan(45);
  const [x, y, z] = sunDirection(v.elevationDeg, v.azimuthDeg);
  expect(z).toBeGreaterThan(0.3);
  expect(x).toBeGreaterThan(0);
  expect(Math.hypot(x, y, z)).toBeCloseTo(1, 9);
});

test('clamp dan kontinu', () => {
  expect(timeOfDayValues(-1)).toEqual(timeOfDayValues(0));
  expect(timeOfDayValues(2)).toEqual(timeOfDayValues(1));
  for (let i = 0; i < 1000; i++) {
    const a = timeOfDayValues(i / 1000), b = timeOfDayValues((i + 1) / 1000);
    expect(Math.abs(a.elevationDeg - b.elevationDeg)).toBeLessThan(1);
    expect(Math.abs(a.sunIntensity - b.sunIntensity)).toBeLessThan(0.1);
    expect(Math.abs(a.hemiIntensity - b.hemiIntensity)).toBeLessThan(0.1);
    expect(Math.abs(a.exposure - b.exposure)).toBeLessThan(0.05);
  }
});

test('semua nilai berupa angka hingga', () => {
  for (let i = 0; i <= 20; i++) {
    for (const v of Object.values(timeOfDayValues(i / 20))) expect(Number.isFinite(v)).toBe(true);
  }
});
