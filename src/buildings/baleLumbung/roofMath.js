// Matematika atap lengkung & dinding gable melengkung Bale Lumbung (fungsi murni, tanpa three.js).
import { monotoneCubic } from '../../shared/roofMath.js';

const lerp = (a, b, t) => a + (b - a) * t;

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

function pushQuad(part, corners, uvs) {
  const base = part.positions.length / 3;
  for (let i = 0; i < 4; i++) {
    part.positions.push(...corners[i]);
    part.uvs.push(...uvs[i]);
  }
  pushTri(part, base, base + 1, base + 2);
  pushTri(part, base, base + 2, base + 3);
}

/**
 * Kurva profil atap Bale Lumbung dalam koordinat lokal bangunan.
 * - outerX(y): setengah lebar luar (sumbu X) pada ketinggian y ∈ [eaveHeight, ridgeHeight]
 * - outerZ(y): setengah panjang luar (sumbu Z) pada tepi samping tudung/rok
 * - skirtZ(y): setengah panjang rok depan/belakang pada y ∈ [eaveHeight, waistHeight]
 * - innerArch(y): { x, y } titik permukaan dalam badan atap (bergeser sejauh `thickness` ke dalam normal)
 * - innerXAt(y): setengah lebar rongga dalam pada ketinggian y (untuk memotong dinding gable)
 */
export function makeArchProfile(roof, chamberDepth) {
  const wallHalfZ = chamberDepth / 2;
  const xOfY = monotoneCubic(roof.profile);
  const yEave = roof.eaveHeight;
  const yWaist = roof.waistHeight;
  const yRidge = roof.ridgeHeight;
  const zHoodBase = wallHalfZ + roof.hoodOverhangBase;
  const zHoodPeak = wallHalfZ + roof.hoodOverhangPeak;
  const zSkirtTip = wallHalfZ + roof.skirtOutZ;

  // Faktor lengkung cekung pada rok bawah (0 di pinggang → 1 di tepi bawah).
  const flareCurve = (s) => Math.pow(Math.max(0, Math.min(1, s)), 1.35);

  const outerX = (y) => Math.max(0, xOfY(y));

  // Setengah panjang Z sisi samping atap: di atas pinggang sedikit menjorok ke puncak; di bawah pinggang
  // mengembang halus ke ujung rok agar bertemu tepat di 4 sudut tepi bawah.
  const outerZ = (y) => {
    if (y >= yWaist) {
      const t = (y - yWaist) / (yRidge - yWaist);
      return lerp(zHoodBase, zHoodPeak, Math.pow(Math.max(0, Math.min(1, t)), 1.2));
    }
    const s = (yWaist - y) / (yWaist - yEave);
    return lerp(zHoodBase, zSkirtTip, flareCurve(s));
  };

  // Setengah panjang Z rok depan/belakang: dari muka dinding (y = waist) mengembang sampai ujung rok (y = eave).
  const skirtZ = (y) => {
    const s = (yWaist - y) / (yWaist - yEave);
    return lerp(wallHalfZ, zSkirtTip, flareCurve(s));
  };

  // Sampel titik permukaan luar dan dalam (digeser ke dalam sepanjang normal 2D di bidang XY).
  function sampleCurve(ys) {
    const outer = ys.map((y) => [outerX(y), y]);
    const inner = [];
    const t = roof.thickness;
    for (let i = 0; i < outer.length; i++) {
      const prev = outer[Math.max(0, i - 1)];
      const next = outer[Math.min(outer.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dy = next[1] - prev[1];
      const len = Math.hypot(dx, dy) || 1;
      // Tangen naik (dx, dy) → normal ke dalam (menuju -X / -Y) adalah (-dy/len, dx/len).
      const nx = -dy / len;
      const ny = dx / len;
      let ix = outer[i][0] + nx * t;
      let iy = outer[i][1] + ny * t;
      if (i === outer.length - 1) {
        // Di puncak (x = 0): geser vertikal turun mengikuti sudut puncak agar kedua sisi bertemu di x = 0.
        ix = 0;
        const slopeCos = Math.max(0.35, -nx);
        iy = outer[i][1] - t / slopeCos;
      } else {
        ix = Math.max(0, ix);
      }
      inner.push([ix, iy]);
    }
    return { outer, inner };
  }

  // Sampel badan atap (pinggang → puncak) untuk menghitung innerXAt(y) secara akurat.
  const denseN = 48;
  const bodyYs = Array.from({ length: denseN + 1 }, (_, i) => lerp(yWaist, yRidge, i / denseN));
  const body = sampleCurve(bodyYs);
  const innerRidgeY = body.inner.at(-1)[1];
  const innerWaistY = body.inner[0][1];
  // Bangun tabel [y, x] naik monoton untuk innerXAt.
  const innerPts = body.inner.map(([x, y]) => [y, x]);

  const innerXAt = (y) => {
    if (y >= innerRidgeY) return 0;
    if (y <= innerPts[0][0]) return innerPts[0][1];
    for (let i = 1; i < innerPts.length; i++) {
      if (y <= innerPts[i][0]) {
        const span = innerPts[i][0] - innerPts[i - 1][0];
        if (span <= 1e-12) return innerPts[i][1];
        return lerp(innerPts[i - 1][1], innerPts[i][1], (y - innerPts[i - 1][0]) / span);
      }
    }
    return 0;
  };

  return {
    outerX, outerZ, skirtZ, sampleCurve, innerXAt,
    yEave, yWaist, yRidge, innerRidgeY, innerWaistY, wallHalfZ, zHoodBase, zHoodPeak, zSkirtTip,
  };
}

/**
 * Data mesh atap Bale Lumbung:
 * - top: kulit luar lengkung utama (+X dan -X, puncak tajam) + rok depan & belakang
 * - bottom: kulit dalam (bergeser tebal ke dalam, winding terbalik)
 * - band: bibir tebal lengkung depan/belakang + pita tepi bawah 4 sisi
 * - hoodRibs: daftar silinder bambu lengkung di balik bibir tudung depan & belakang
 * - purlins: daftar silinder gording bambu di bawah tudung depan & belakang
 * - ridgePole: silinder bubungan di puncak
 */
export function buildLumbungRoofData(roof, chamberDepth) {
  const P = makeArchProfile(roof, chamberDepth);
  const { segmentsFlare: nF, segmentsArch: nA, segmentsLength: nL, segmentsSkirtWidth: nW } = roof;

  // Baris ketinggian dari tepi bawah → pinggang → puncak.
  const ys = [];
  for (let i = 0; i < nF; i++) ys.push(lerp(P.yEave, P.yWaist, i / nF));
  for (let i = 0; i <= nA; i++) ys.push(lerp(P.yWaist, P.yRidge, i / nA));
  const { outer, inner } = P.sampleCurve(ys);
  const rows = ys.length;

  // Jarak lengkung kumulatif (meter) untuk koordinat V tekstur alang-alang.
  const arcV = [0];
  for (let i = 1; i < rows; i++) {
    arcV.push(arcV[i - 1] + Math.hypot(outer[i][0] - outer[i - 1][0], outer[i][1] - outer[i - 1][1]));
  }

  const top = makePart();
  const bottom = makePart();
  const band = makePart();

  // 1. Dua sisi lengkung utama: kanan (+1) dan kiri (-1). Vertex terpisah agar puncak bubungan tajam.
  for (const sx of [1, -1]) {
    const outerBase = top.positions.length / 3;
    const innerBase = bottom.positions.length / 3;

    for (let r = 0; r < rows; r++) {
      const [ox, oy] = outer[r];
      const [ix, iy] = inner[r];
      const zMax = P.outerZ(oy);
      const v = arcV[r];
      for (let c = 0; c <= nL; c++) {
        // Arah sepanjang Z dipilih supaya (arah kolom) × (naik ke puncak) mengarah keluar:
        // sisi kanan (+X): z dari +zMax → -zMax; sisi kiri (-X): z dari -zMax → +zMax.
        const frac = c / nL;
        const z = sx > 0 ? lerp(zMax, -zMax, frac) : lerp(-zMax, zMax, frac);
        const u = sx > 0 ? -z : z;
        top.positions.push(sx * ox, oy, z);
        top.uvs.push(u, v);
        bottom.positions.push(sx * ix, iy, z);
        bottom.uvs.push(u, v);
      }
    }

    const cols = nL + 1;
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < nL; c++) {
        const a = outerBase + r * cols + c;
        const b = a + 1;
        const d = a + cols + 1;
        const e = a + cols;
        pushTri(top, a, b, d);
        pushTri(top, a, d, e);

        const ai = innerBase + r * cols + c;
        const bi = ai + 1;
        const di = ai + cols + 1;
        const ei = ai + cols;
        pushTri(bottom, ai, di, bi);
        pushTri(bottom, ai, ei, di);
      }
    }

    // Bibir tebal di ujung depan (+Z) dan belakang (-Z) lengkung atap.
    for (const sz of [1, -1]) {
      const rimBase = band.positions.length / 3;
      for (let r = 0; r < rows; r++) {
        const [ox, oy] = outer[r];
        const [ix, iy] = inner[r];
        const z = sz * P.outerZ(oy);
        const v = arcV[r];
        band.positions.push(sx * ox, oy, z, sx * ix, iy, z);
        band.uvs.push(0, v, roof.thickness, v);
      }
      for (let r = 0; r < rows - 1; r++) {
        const o0 = rimBase + 2 * r;
        const i0 = o0 + 1;
        const o1 = o0 + 2;
        const i1 = o0 + 3;
        // Arah normal menghadap +Z (sz > 0) atau -Z (sz < 0).
        if (sx * sz > 0) {
          pushTri(band, o0, o1, i1);
          pushTri(band, o0, i1, i0);
        } else {
          pushTri(band, o0, i1, o1);
          pushTri(band, o0, i0, i1);
        }
      }
    }

    // Pita tepi bawah di sepanjang sisi kiri/kanan (r = 0).
    const zE = P.outerZ(outer[0][1]);
    const [ox0, oy0] = outer[0];
    const [ix0, iy0] = inner[0];
    const pA = [sx * ox0, oy0, sx > 0 ? zE : -zE];
    const pB = [sx * ox0, oy0, sx > 0 ? -zE : zE];
    const pC = [sx * ix0, iy0, sx > 0 ? -zE : zE];
    const pD = [sx * ix0, iy0, sx > 0 ? zE : -zE];
    pushQuad(band, [pA, pD, pC, pB], [[-zE, 0], [-zE, roof.thickness], [zE, roof.thickness], [zE, 0]]);
  }

  // 2. Rok mengembang depan (+Z) dan belakang (-Z): menyambung rapat dari dasar dinding (y = waist)
  // sampai ujung tepi bawah (y = eave), dengan tepi samping menempel tepat pada bidang lengkung samping.
  const skirtYs = [];
  for (let i = 0; i <= nF; i++) skirtYs.push(lerp(P.yEave, P.yWaist, i / nF));
  const skirtThick = roof.thickness * 0.85;
  const skirtArc = [0];
  for (let i = 1; i < skirtYs.length; i++) {
    skirtArc.push(skirtArc[i - 1] + Math.hypot(P.skirtZ(skirtYs[i]) - P.skirtZ(skirtYs[i - 1]), skirtYs[i] - skirtYs[i - 1]));
  }

  for (const sz of [1, -1]) {
    const tBase = top.positions.length / 3;
    const bBase = bottom.positions.length / 3;
    const insetX = 0.01; // geser 1 cm ke dalam agar tidak sebidang dengan kulit samping
    for (let r = 0; r < skirtYs.length; r++) {
      const y = skirtYs[r];
      const hw = Math.max(0.05, P.outerX(y) - insetX);
      const z = sz * P.skirtZ(y);
      const v = skirtArc[r];
      for (let c = 0; c <= nW; c++) {
        const frac = c / nW;
        // Depan (+Z): x dari -hw → +hw; belakang (-Z): x dari +hw → -hw.
        const x = sz > 0 ? lerp(-hw, hw, frac) : lerp(hw, -hw, frac);
        const u = sz > 0 ? x : -x;
        top.positions.push(x, y, z);
        top.uvs.push(u, v);
        bottom.positions.push(x, y - skirtThick, z);
        bottom.uvs.push(u, v);
      }
    }
    const cols = nW + 1;
    for (let r = 0; r < skirtYs.length - 1; r++) {
      for (let c = 0; c < nW; c++) {
        const a = tBase + r * cols + c;
        const b = a + 1;
        const d = a + cols + 1;
        const e = a + cols;
        pushTri(top, a, b, d);
        pushTri(top, a, d, e);

        const ai = bBase + r * cols + c;
        const bi = ai + 1;
        const di = ai + cols + 1;
        const ei = ai + cols;
        pushTri(bottom, ai, di, bi);
        pushTri(bottom, ai, ei, di);
      }
    }

    // Pita tepi depan/belakang di r = 0 (ujung bawah rok).
    const hw0 = P.outerX(skirtYs[0]) - insetX;
    const z0 = sz * P.skirtZ(skirtYs[0]);
    const y0 = skirtYs[0];
    const xL = sz > 0 ? -hw0 : hw0;
    const xR = sz > 0 ? hw0 : -hw0;
    pushQuad(
      band,
      [[xL, y0 - skirtThick, z0], [xR, y0 - skirtThick, z0], [xR, y0, z0], [xL, y0, z0]],
      [[-hw0, 0], [hw0, 0], [hw0, skirtThick], [-hw0, skirtThick]],
    );
  }

  // 3. Rangka bambu lengkung di balik bibir tudung depan & belakang (ciri khas ref-1, ref-3, ref-4).
  const hoodRibs = [];
  const ribStart = nF; // mulai dari pinggang ke puncak
  const ribInsetZ = 0.055;
  for (const sz of [1, -1]) {
    for (const sx of [1, -1]) {
      for (let r = ribStart; r < rows - 1; r++) {
        const p0 = [sx * (inner[r][0] + 0.02), inner[r][1] + 0.01, sz * (P.outerZ(outer[r][1]) - ribInsetZ)];
        const p1 = [sx * (inner[r + 1][0] + 0.02), inner[r + 1][1] + 0.01, sz * (P.outerZ(outer[r + 1][1]) - ribInsetZ)];
        const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
        const length = Math.hypot(dx, dy, dz);
        if (length < 1e-4) continue;
        hoodRibs.push({
          position: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2],
          radius: roof.ribRadius,
          length: length + roof.ribRadius * 0.6,
          direction: [dx, dy, dz],
        });
      }
    }
  }

  // 4. Ujung gording bambu menghubungkan dinding gable ke bibir tudung depan & belakang.
  const purlins = [];
  const pCount = roof.purlinCount;
  for (let k = 1; k <= pCount; k++) {
    const idx = Math.round(lerp(nF + 1, rows - 2, k / (pCount + 1)));
    const ix = inner[idx][0];
    const iy = inner[idx][1];
    const zEnd = P.outerZ(outer[idx][1]) - ribInsetZ;
    const len = zEnd - P.wallHalfZ;
    if (len <= 0.02 || ix <= 0.05) continue;
    const zMid = (P.wallHalfZ + zEnd) / 2;
    for (const sz of [1, -1]) {
      for (const sx of [1, -1]) {
        purlins.push({
          position: [sx * (ix - roof.purlinRadius), iy - roof.purlinRadius * 0.5, sz * zMid],
          radius: roof.purlinRadius,
          length: len,
          direction: [0, 0, 1],
        });
      }
    }
  }

  // 5. Batang bubungan di puncak atap.
  const ridgeZ = P.outerZ(P.yRidge);
  const ridgePole = {
    position: [0, P.yRidge + roof.ridgeCapRadius * 0.35, 0],
    radius: roof.ridgeCapRadius,
    length: 2 * ridgeZ + 0.08,
    direction: [0, 0, 1],
  };

  return {
    top: finishPart(top),
    bottom: finishPart(bottom),
    band: finishPart(band),
    hoodRibs,
    purlins,
    ridgePole,
  };
}

/**
 * Data mesh dinding gable melengkung (depan +Z dengan lubang pintu sungguhan; belakang -Z utuh).
 * Mengembalikan { outer, inner, reveal } agar sisi luar berlapis alang-alang dan sisi dalam anyaman bambu.
 */
export function buildGableWallData(roof, chamber, door, floorY, facing) {
  const P = makeArchProfile(roof, chamber.depth);
  const sz = facing === 'front' ? 1 : -1;
  const zOut = sz * P.wallHalfZ;
  const zIn = sz * (P.wallHalfZ - chamber.wallThickness);
  const yTop = P.innerRidgeY;
  const hasDoor = facing === 'front' && door != null;
  const doorY0 = floorY + (door?.sill ?? 0);
  const doorY1 = doorY0 + (door?.height ?? 0);
  const doorHalfW = (door?.width ?? 0) / 2;

  // Tambah strip horizontal ber-tebal untuk satu rentang vertikal [ya, yb] dengan batas x [xL(y), xR(y)].
  const outer = makePart();
  const inner = makePart();
  const reveal = makePart();

  function addBand(ya, yb, steps, leftFn, rightFn) {
    if (yb - ya <= 1e-6) return;
    const ys = Array.from({ length: steps + 1 }, (_, i) => lerp(ya, yb, i / steps));
    for (let i = 0; i < ys.length - 1; i++) {
      const y0 = ys[i], y1 = ys[i + 1];
      const xl0 = leftFn(y0), xr0 = rightFn(y0);
      const xl1 = leftFn(y1), xr1 = rightFn(y1);
      if (xr0 - xl0 <= 1e-5 && xr1 - xl1 <= 1e-5) continue;

      if (sz > 0) {
        // Depan (+Z): outer menghadap +Z, inner menghadap -Z.
        pushQuad(outer, [[xl0, y0, zOut], [xr0, y0, zOut], [xr1, y1, zOut], [xl1, y1, zOut]], [[xl0, y0], [xr0, y0], [xr1, y1], [xl1, y1]]);
        pushQuad(inner, [[xr0, y0, zIn], [xl0, y0, zIn], [xl1, y1, zIn], [xr1, y1, zIn]], [[-xr0, y0], [-xl0, y0], [-xl1, y1], [-xr1, y1]]);
      } else {
        // Belakang (-Z): outer menghadap -Z, inner menghadap +Z.
        pushQuad(outer, [[xr0, y0, zOut], [xl0, y0, zOut], [xl1, y1, zOut], [xr1, y1, zOut]], [[-xr0, y0], [-xl0, y0], [-xl1, y1], [-xr1, y1]]);
        pushQuad(inner, [[xl0, y0, zIn], [xr0, y0, zIn], [xr1, y1, zIn], [xl1, y1, zIn]], [[xl0, y0], [xr0, y0], [xr1, y1], [xl1, y1]]);
      }
    }
  }

  // Sedikit melebar (+0.02) agar pinggir dinding tertanam rapat ke dalam kulit atap (tanpa celah cahaya).
  const halfAt = (y) => (y >= yTop - 1e-4 ? 0 : P.innerXAt(y) + 0.02);

  if (!hasDoor) {
    addBand(floorY, yTop, 16, (y) => -halfAt(y), (y) => halfAt(y));
  } else {
    // 1. Bawah pintu
    addBand(floorY, doorY0, 4, (y) => -halfAt(y), (y) => halfAt(y));
    // 2. Kiri dan kanan bukaan pintu (lubang sungguhan di tengah)
    addBand(doorY0, doorY1, 6, (y) => -halfAt(y), () => -doorHalfW);
    addBand(doorY0, doorY1, 6, () => doorHalfW, (y) => halfAt(y));
    // 3. Atas pintu sampai puncak rongga atap
    addBand(doorY1, yTop, 10, (y) => -halfAt(y), (y) => halfAt(y));

    // Bidang tebal tepi lubang pintu (ambang bawah, ambang atas, kusen kiri, kusen kanan).
    const t = chamber.wallThickness;
    // Bawah bukaan (normal +Y)
    pushQuad(reveal, [[-doorHalfW, doorY0, zOut], [doorHalfW, doorY0, zOut], [doorHalfW, doorY0, zIn], [-doorHalfW, doorY0, zIn]], [[0, 0], [door.width, 0], [door.width, t], [0, t]]);
    // Atas bukaan (normal -Y)
    pushQuad(reveal, [[-doorHalfW, doorY1, zIn], [doorHalfW, doorY1, zIn], [doorHalfW, doorY1, zOut], [-doorHalfW, doorY1, zOut]], [[0, 0], [door.width, 0], [door.width, t], [0, t]]);
    // Kiri bukaan (normal +X)
    pushQuad(reveal, [[-doorHalfW, doorY0, zIn], [-doorHalfW, doorY0, zOut], [-doorHalfW, doorY1, zOut], [-doorHalfW, doorY1, zIn]], [[0, 0], [t, 0], [t, door.height], [0, door.height]]);
    // Kanan bukaan (normal -X)
    pushQuad(reveal, [[doorHalfW, doorY0, zOut], [doorHalfW, doorY0, zIn], [doorHalfW, doorY1, zIn], [doorHalfW, doorY1, zOut]], [[0, 0], [t, 0], [t, door.height], [0, door.height]]);
  }

  return {
    outer: finishPart(outer),
    inner: finishPart(inner),
    reveal: hasDoor ? finishPart(reveal) : null,
  };
}
