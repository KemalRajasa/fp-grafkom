// Waktu (t ∈ [0, 1] = 00:00–24:00) → posisi matahari dan nilai cahaya. Fungsi murni.

export const DEFAULT_TIME = 0.68; // ≈ 16:20, sore cerah, elevasi ≈ 38°

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function lerpColor(a, b, t) {
  const ch = (c, s) => (c >> s) & 0xff;
  const mix = (s) => Math.round(lerp(ch(a, s), ch(b, s), t));
  return (mix(16) << 16) | (mix(8) << 8) | mix(0);
}

/**
 * @param {number} t 0 = tengah malam, 0,25 = terbit, 0,5 = siang, 0,75 = terbenam (di-clamp ke [0, 1])
 */
export function timeOfDayValues(t) {
  const tc = clamp01(t);
  const elevationDeg = 90 * Math.sin(2 * Math.PI * (tc - 0.25));
  // Lintasan: terbit di depan-kiri (−67,5°), siang di depan, terbenam di depan-kanan (+67,5°).
  const azimuthDeg = (tc - 0.5) * 270;
  const day = smooth(elevationDeg / 30); // 0 saat matahari di/bawah horizon
  const twilight = smooth((elevationDeg + 10) / 40);
  return {
    elevationDeg,
    azimuthDeg,
    sunIntensity: 2.5 * day,
    sunColor: lerpColor(0xffa860, 0xfff4e5, smooth(elevationDeg / 40)),
    hemiIntensity: 0.08 + 0.9 * twilight,
    turbidity: lerp(8, 3, smooth(elevationDeg / 40)),
    rayleigh: lerp(3, 1.5, smooth(elevationDeg / 40)),
    exposure: lerp(0.3, 0.55, twilight),
  };
}

/** Vektor satuan ke arah matahari. Azimut 0 = +Z (depan), positif ke +X. */
export function sunDirection(elevationDeg, azimuthDeg) {
  const el = (elevationDeg * Math.PI) / 180, az = (azimuthDeg * Math.PI) / 180;
  return [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
}
