import * as THREE from 'three';

/**
 * Persegi panjang yang menutup dinding [−width/2, width/2] × [0, height] dikurangi bukaan.
 * @param {Array<{x:number, y0:number, w:number, h:number}>} openings  x = pusat bukaan
 * @returns {Array<{x0, x1, y0, y1}>}
 */
export function wallSegments(width, height, openings) {
  const half = width / 2;
  const rects = openings.map((o) => ({
    x0: Math.max(-half, o.x - o.w / 2), x1: Math.min(half, o.x + o.w / 2),
    y0: Math.max(0, o.y0), y1: Math.min(height, o.y0 + o.h),
  }));
  const cuts = [...new Set([-half, half, ...rects.flatMap((r) => [r.x0, r.x1])])]
    .filter((x) => x >= -half && x <= half)
    .sort((a, b) => a - b);

  // Untuk tiap kolom: interval vertikal yang tersisa setelah dikurangi bukaan yang menutup kolom itu.
  const columns = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const xa = cuts[i], xb = cuts[i + 1];
    if (xb - xa <= 1e-12) continue;
    const holes = rects
      .filter((r) => r.x0 < xb - 1e-12 && r.x1 > xa + 1e-12)
      .map((r) => [r.y0, r.y1])
      .sort((a, b) => a[0] - b[0]);
    const spans = [];
    let y = 0;
    for (const [h0, h1] of holes) {
      if (h0 > y + 1e-12) spans.push([y, h0]);
      y = Math.max(y, h1);
    }
    if (height > y + 1e-12) spans.push([y, height]);
    const prev = columns.at(-1);
    if (prev && prev.x1 === xa && JSON.stringify(prev.spans) === JSON.stringify(spans)) prev.x1 = xb;
    else columns.push({ x0: xa, x1: xb, spans });
  }
  return columns.flatMap((c) => c.spans.map(([y0, y1]) => ({ x0: c.x0, x1: c.x1, y0, y1 })));
}

/**
 * BoxGeometry dengan UV dalam meter (pola tekstur berskala sama di panel besar dan kecil).
 * u0/v0 menggeser UV muka depan/belakang agar pola menyambung antar-segmen.
 */
export function boxWithWorldUV(w, h, d, u0 = 0, v0 = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // Urutan muka BoxGeometry: +x, −x, +y, −y, +z, −z; masing-masing 4 vertex.
  const scale = [[d, h, 0, v0], [d, h, 0, v0], [w, d, u0, 0], [w, d, u0, 0], [w, h, u0, v0], [w, h, u0, v0]];
  for (let face = 0; face < 6; face++) {
    const [su, sv, ou, ov] = scale[face];
    for (let k = 0; k < 4; k++) {
      const i = face * 4 + k;
      uv.setXY(i, uv.getX(i) * su + ou, uv.getY(i) * sv + ov);
    }
  }
  return g;
}

/**
 * Panel dinding tipis dengan bukaan sungguhan. Bidang XY, alas di y = 0, muka luar di z = 0, tebal ke −Z.
 * @returns {THREE.Group}
 */
export function createWallPanel({ width, height, thickness, openings, material, userData }) {
  const group = new THREE.Group();
  for (const s of wallSegments(width, height, openings)) {
    const w = s.x1 - s.x0, h = s.y1 - s.y0;
    const mesh = new THREE.Mesh(boxWithWorldUV(w, h, thickness, s.x0, s.y0), material);
    mesh.position.set((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, -thickness / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { ...userData };
    group.add(mesh);
  }
  return group;
}

const FACING_Y = { front: 0, back: Math.PI, right: Math.PI / 2, left: -Math.PI / 2 };

/**
 * Panel dinding yang diputar agar muka luarnya menghadap `facing` ('front' +Z, 'back' −Z, 'right' +X, 'left' −X).
 * center = pusat tepi bawah panel di muka luar (koordinat bangunan).
 */
export function placeWallPanel(facing, center, options) {
  const g = createWallPanel(options);
  g.rotation.y = FACING_Y[facing];
  g.position.set(...center);
  return g;
}
