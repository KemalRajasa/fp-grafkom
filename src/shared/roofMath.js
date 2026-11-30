// Matematika atap dan limas (fungsi murni, tanpa three.js).
// Atap Bale Tani = tumpukan persegi panjang horizontal (cincin) yang diparameterkan oleh ketinggian y.
// Lihat spec §5.5: docs/superpowers/specs/2026-11-30-tahap-1-bale-tani-design.md

const lerp = (a, b, t) => a + (b - a) * t;

/** Interpolasi linear sepotong-sepotong; xs naik. Di luar rentang di-clamp. */
function piecewiseLinear(xs, ys) {
  return (x) => {
    if (x <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) {
      if (x <= xs[i]) return lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1]));
    }
    return ys.at(-1);
  };
}

/**
 * Interpolasi kubik monoton (Fritsch–Carlson) lewat titik [x, y] dengan x naik.
 * Melewati semua titik dan tidak berosilasi. Di luar rentang di-clamp.
 */
export function monotoneCubic(points) {
  const n = points.length;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const h = [], delta = [];
  for (let i = 0; i < n - 1; i++) {
    h[i] = xs[i + 1] - xs[i];
    delta[i] = (ys[i + 1] - ys[i]) / h[i];
  }
  const m = new Array(n);
  m[0] = delta[0];
  m[n - 1] = delta[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = delta[i - 1] * delta[i] <= 0 ? 0 : (delta[i - 1] + delta[i]) / 2;
  }
  for (let i = 0; i < n - 1; i++) {
    if (delta[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / delta[i], b = m[i + 1] / delta[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * delta[i];
      m[i + 1] = t * b * delta[i];
    }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const t = (x - xs[i]) / h[i];
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i]
      + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
  };
}

/**
 * Fungsi profil atap dalam koordinat lokal bangunan (origin = pusat denah, depan = +Z).
 * @returns {{ xSide(y), zFront(y), zBack(y), zRidge, zEaveFront, zEaveBack, gableBase }}
 */
export function makeProfiles(roof, footprint) {
  const zRidge = roof.ridgeOffsetZ;
  const zEaveFront = footprint.depth / 2 + roof.overhangFront;
  const zEaveBack = -footprint.depth / 2 - roof.overhangBack;
  const gableBase = roof.ridgeHeight - roof.gableHeight;
  const span = roof.ridgeHeight - roof.eaveHeight;
  const norm = (y) => (y - roof.eaveHeight) / span;

  const xSide = piecewiseLinear(
    [roof.eaveHeight, roof.breakHeight, gableBase, roof.ridgeHeight],
    [roof.eaveHalfWidth, roof.breakHalfWidth, roof.ridgeLength / 2, roof.ridgeLength / 2],
  );

  // frontProfile berisi [d, yN]; dibalik menjadi [yN, d] dengan yN naik.
  const dFront = monotoneCubic(roof.frontProfile.map(([d, yN]) => [yN, d]).reverse());
  const zFront = (y) => zRidge + dFront(norm(y)) * (zEaveFront - zRidge);

  const dBack = piecewiseLinear([0, norm(roof.breakHeight), 1], [1, roof.backBreakD, 0]);
  const zBack = (y) => zRidge - dBack(norm(y)) * (zRidge - zEaveBack);

  return { xSide, zFront, zBack, zRidge, zEaveFront, zEaveBack, gableBase };
}

/** y tertinggi permukaan atas atap di (x, z), atau null bila di luar tepi atap. */
export function roofHeightAt(profiles, roof, x, z) {
  const inside = (y) =>
    Math.abs(x) <= profiles.xSide(y) + 1e-12 &&
    z >= profiles.zBack(y) - 1e-12 &&
    z <= profiles.zFront(y) + 1e-12;
  if (!inside(roof.eaveHeight)) return null;
  if (inside(roof.ridgeHeight)) return roof.ridgeHeight;
  let lo = roof.eaveHeight, hi = roof.ridgeHeight;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (inside(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Bagi `total` segmen ke rentang-rentang sebanding panjangnya (minimal 1 per rentang). */
function distribute(lengths, total) {
  const sum = lengths.reduce((a, b) => a + b, 0);
  const raw = lengths.map((l) => (l / sum) * total);
  const out = raw.map((r) => Math.max(1, Math.floor(r)));
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) out[order[k][1]]++;
  return out;
}

/** Ketinggian cincin dari tepi ke bubungan, memuat tepat tepi, patah, dasar gable, dan bubungan. */
function ringHeightsFor(roof, gableBase) {
  const stops = [roof.eaveHeight, roof.breakHeight, gableBase, roof.ridgeHeight];
  const counts = distribute(stops.slice(1).map((s, i) => s - stops[i]), roof.segmentsSlope);
  const hs = [stops[0]];
  counts.forEach((n, i) => {
    for (let k = 1; k <= n; k++) hs.push(k === n ? stops[i + 1] : lerp(stops[i], stops[i + 1], k / n));
  });
  return hs;
}

function makePart() {
  return { positions: [], uvs: [], indices: [] };
}

function finishPart(p) {
  return {
    positions: new Float32Array(p.positions),
    uvs: new Float32Array(p.uvs),
    indices: new Uint32Array(p.indices),
  };
}

const triArea2 = (P, a, b, c) => {
  const ax = P[3 * b] - P[3 * a], ay = P[3 * b + 1] - P[3 * a + 1], az = P[3 * b + 2] - P[3 * a + 2];
  const bx = P[3 * c] - P[3 * a], by = P[3 * c + 1] - P[3 * a + 1], bz = P[3 * c + 2] - P[3 * a + 2];
  return Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
};

function pushTri(part, a, b, c) {
  if (triArea2(part.positions, a, b, c) / 2 > 1e-8) part.indices.push(a, b, c);
}

/**
 * Data mesh atap: permukaan atas (4 sisi, vertex tidak dibagi antar-sisi), bawah (digeser −tebal),
 * pita tepi, dan dua segitiga gable (dua muka). UV dalam meter.
 * @returns {{ ringHeights: number[], top, bottom, band, gable }}
 */
export function buildRoofData(roof, footprint) {
  const P = makeProfiles(roof, footprint);
  const ringHeights = ringHeightsFor(roof, P.gableBase);
  const E = roof.segmentsEdge;
  const t = roof.thickness;

  // Tiap sisi: edgePoint(y, s) memberi titik di cincin y pada parameter s ∈ [0, 1] sepanjang tepi, dengan arah
  // tepi dipilih sehingga (arah tepi) × (naik kemiringan) mengarah ke luar. uOf(p) = koordinat U dalam meter.
  const faces = [
    { // depan: −X → +X di zFront
      rows: ringHeights,
      point: (y, s) => [lerp(-P.xSide(y), P.xSide(y), s), y, P.zFront(y)],
      uOf: (p) => p[0],
    },
    { // belakang: +X → −X di zBack
      rows: ringHeights,
      point: (y, s) => [lerp(P.xSide(y), -P.xSide(y), s), y, P.zBack(y)],
      uOf: (p) => -p[0],
    },
    { // kanan (+X): zFront → zBack, hanya sampai dasar gable
      rows: ringHeights.filter((y) => y <= P.gableBase + 1e-12),
      point: (y, s) => [P.xSide(y), y, lerp(P.zFront(y), P.zBack(y), s)],
      uOf: (p) => -p[2],
    },
    { // kiri (−X): zBack → zFront
      rows: ringHeights.filter((y) => y <= P.gableBase + 1e-12),
      point: (y, s) => [-P.xSide(y), y, lerp(P.zBack(y), P.zFront(y), s)],
      uOf: (p) => p[2],
    },
  ];

  const top = makePart();
  const bottom = makePart();
  const band = makePart();

  for (const face of faces) {
    const base = top.positions.length / 3;
    let v = 0;
    let prevMid = null;
    for (const y of face.rows) {
      const mid = face.point(y, 0.5);
      if (prevMid) v += Math.hypot(mid[0] - prevMid[0], mid[1] - prevMid[1], mid[2] - prevMid[2]);
      prevMid = mid;
      for (let c = 0; c <= E; c++) {
        const p = face.point(y, c / E);
        top.positions.push(...p);
        top.uvs.push(face.uOf(p), v);
      }
    }
    const cols = E + 1;
    for (let r = 0; r < face.rows.length - 1; r++) {
      for (let c = 0; c < E; c++) {
        const a = base + r * cols + c, b = a + 1, d = a + cols + 1, e = a + cols;
        pushTri(top, a, b, d);
        pushTri(top, a, d, e);
      }
    }

    // Pita tepi di baris pertama (cincin tepi), turun sejauh tebal.
    const bandBase = band.positions.length / 3;
    for (let c = 0; c <= E; c++) {
      const p = face.point(face.rows[0], c / E);
      const u = face.uOf(p);
      band.positions.push(...p, p[0], p[1] - t, p[2]);
      band.uvs.push(u, 0, u, t);
    }
    for (let c = 0; c < E; c++) {
      const a = bandBase + 2 * c, aLow = a + 1, b = a + 2, bLow = a + 3;
      pushTri(band, a, aLow, bLow);
      pushTri(band, a, bLow, b);
    }
  }

  // Bawah: salinan atas digeser −tebal, winding dibalik.
  for (let i = 0; i < top.positions.length; i += 3) {
    bottom.positions.push(top.positions[i], top.positions[i + 1] - t, top.positions[i + 2]);
  }
  bottom.uvs.push(...top.uvs);
  for (let i = 0; i < top.indices.length; i += 3) {
    bottom.indices.push(top.indices[i], top.indices[i + 2], top.indices[i + 1]);
  }

  // Gable: segitiga tegak di x = ±ridgeLength/2, dua muka (vertex terpisah agar normal tidak saling meniadakan).
  const gable = makePart();
  const gb = P.gableBase;
  for (const sx of [1, -1]) {
    const x = (sx * roof.ridgeLength) / 2;
    const A = [x, gb, P.zFront(gb)], B = [x, gb, P.zBack(gb)], C = [x, roof.ridgeHeight, P.zRidge];
    const outward = sx > 0 ? [A, B, C] : [A, C, B];
    const inward = sx > 0 ? [A, C, B] : [A, B, C];
    for (const tri of [outward, inward]) {
      const i0 = gable.positions.length / 3;
      for (const p of tri) {
        gable.positions.push(...p);
        gable.uvs.push(p[2], p[1]);
      }
      pushTri(gable, i0, i0 + 1, i0 + 2);
    }
  }

  return {
    ringHeights,
    top: finishPart(top),
    bottom: finishPart(bottom),
    band: finishPart(band),
    gable: finishPart(gable),
  };
}

// ---------------------------------------------------------------------------
// Limas persegi terpancung (pondasi dan atap Bale Bonder), berpusat di sumbu Y.
// "half" = setengah sisi persegi; di dalam atap, half sebuah titik = max(|x|, |z|).

// Putaran kelipatan 90° mengelilingi Y: sisi depan (+Z) → kanan (+X) → belakang → kiri.
const QUARTER_TURNS = [
  (x, z) => [x, z],
  (x, z) => [z, -x],
  (x, z) => [-x, -z],
  (x, z) => [-z, x],
];

/** Tambah segi empat A (bawah-kiri) → B (bawah-kanan) → C (atas-kanan) → D (atas-kiri), CCW dari luar. */
function pushQuad(part, corners, uvs) {
  const base = part.positions.length / 3;
  corners.forEach((p, i) => {
    part.positions.push(...p);
    part.uvs.push(...uvs[i]);
  });
  pushTri(part, base, base + 1, base + 2);
  pushTri(part, base, base + 2, base + 3);
}

/**
 * Limas persegi terpancung: empat sisi dengan vertex sendiri (jurai tajam) dan tutup datar opsional.
 * UV meter: u sepanjang tepi (0 di tengah), v jarak kemiringan dari bawah.
 * @returns {{ sides, cap }} cap = null bila tidak diminta.
 */
export function buildFrustumData({ bottomHalf, topHalf, bottomY, topY, cap = true }) {
  const b = bottomHalf, t = topHalf;
  const slant = Math.hypot(b - t, topY - bottomY);
  const sides = makePart();
  for (const turn of QUARTER_TURNS) {
    const at = (x, y, z) => {
      const [rx, rz] = turn(x, z);
      return [rx, y, rz];
    };
    pushQuad(
      sides,
      [at(-b, bottomY, b), at(b, bottomY, b), at(t, topY, t), at(-t, topY, t)],
      [[-b, 0], [b, 0], [t, slant], [-t, slant]],
    );
  }
  let lid = null;
  if (cap) {
    lid = makePart();
    pushQuad(
      lid,
      [[-t, topY, t], [t, topY, t], [t, topY, -t], [-t, topY, -t]],
      [[-t, -t], [t, -t], [t, t], [-t, t]],
    );
  }
  return { sides: finishPart(sides), cap: lid && finishPart(lid) };
}

/** Gabungan beberapa bagian, digeser `dy` di sumbu Y, dengan winding dibalik (menghadap sisi sebaliknya). */
function flippedCopy(parts, dy) {
  const out = makePart();
  for (const p of parts) {
    const base = out.positions.length / 3;
    for (let i = 0; i < p.positions.length; i += 3) {
      out.positions.push(p.positions[i], p.positions[i + 1] + dy, p.positions[i + 2]);
    }
    out.uvs.push(...p.uvs);
    for (let i = 0; i < p.indices.length; i += 3) {
      out.indices.push(base + p.indices[i], base + p.indices[i + 2], base + p.indices[i + 1]);
    }
  }
  return finishPart(out);
}

/**
 * Atap limas terpancung bertebal: permukaan atas, tutup datar, bawah (digeser −tebal), dan pita tepi.
 * @returns {{ top, cap, bottom, band }}
 */
export function buildPyramidRoofData({ eaveHalf, topHalf, eaveY, topY, thickness }) {
  const { sides: top, cap } = buildFrustumData({ bottomHalf: eaveHalf, topHalf, bottomY: eaveY, topY });
  const band = makePart();
  const e = eaveHalf, low = eaveY - thickness;
  for (const turn of QUARTER_TURNS) {
    const at = (x, y) => {
      const [rx, rz] = turn(x, e);
      return [rx, y, rz];
    };
    pushQuad(
      band,
      [at(-e, low), at(e, low), at(e, eaveY), at(-e, eaveY)],
      [[-e, 0], [e, 0], [e, thickness], [-e, thickness]],
    );
  }
  return { top, cap, bottom: flippedCopy([top, cap], -thickness), band: finishPart(band) };
}

/** Tinggi permukaan atas atap limas pada setengah-lebar `half`, atau null bila di luar tepi atap. */
export function pyramidHeightAt({ eaveHalf, topHalf, eaveY, topY }, half) {
  if (half > eaveHalf) return null;
  if (half <= topHalf) return topY;
  return lerp(eaveY, topY, (eaveHalf - half) / (eaveHalf - topHalf));
}

/**
 * Empat balok jurai: sumbunya dari sudut tepi (dijulurkan `extend`) ke sudut atas, diangkat setengah
 * penampang agar duduk di atas alang-alang.
 * @returns {Array<{ position: number[], size: number[], direction: number[] }>} sumbu panjang = +Z lokal.
 */
export function hipRafterTransforms({ eaveHalf, topHalf, eaveY, topY, size, extend }) {
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([sx, sz]) => {
    const low = [sx * eaveHalf, eaveY, sz * eaveHalf];
    const high = [sx * topHalf, topY, sz * topHalf];
    const delta = high.map((c, k) => c - low[k]);
    const run = Math.hypot(...delta);
    const direction = delta.map((c) => c / run);
    const length = run + extend;
    const [dx, dy, dz] = direction;
    const upRaw = [-dy * dx, 1 - dy * dy, -dy * dz];
    const upLen = Math.hypot(...upRaw);
    const position = high.map((c, k) => c - (direction[k] * length) / 2 + (upRaw[k] / upLen) * (size / 2));
    return { position, size: [size, size, length], direction };
  });
}
