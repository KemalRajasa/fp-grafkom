// Tata letak bagian Bale Bonder (fungsi murni, tanpa three.js). Koordinat lokal, pintu di sisi +Z.

/** `count` koordinat berjarak sama dari −half ke +half. */
function spread(half, count) {
  return Array.from({ length: count }, (_, i) => -half + (i * 2 * half) / (count - 1));
}

/** Titik keliling persegi: `count` per sisi pada garis ±half, sudut hanya sekali. Sisi depan lebih dulu. */
function squareRing(half, count) {
  const along = spread(half, count);
  const inner = along.slice(1, -1);
  return [
    ...along.map((x) => [x, half]),
    ...along.map((x) => [x, -half]),
    ...inner.map((z) => [half, z]),
    ...inner.map((z) => [-half, z]),
  ];
}

/** Pusat tiang dinding. Dua tiang tengah sisi depan menjadi kusen, mengapit bukaan pintu. */
export function wallPostPositions({ footprint, posts, door }) {
  const ring = squareRing((footprint.side - posts.size) / 2, posts.perSide);
  const jamb = door.width / 2 + posts.size / 2;
  const left = posts.perSide / 2 - 1; // indeks di sisi depan (ring[0 .. perSide−1])
  ring[left] = [-jamb, ring[left][1]];
  ring[left + 1] = [jamb, ring[left + 1][1]];
  return ring;
}

/** Pusat tiang pendek yang menyangga atap atas. */
export function upperFramePositions({ upperFrame }) {
  return squareRing(upperFrame.halfWidth - upperFrame.size / 2, upperFrame.postsPerSide);
}

/** Balok kaki rangka atap atas, dipasang di antara tiang bersebelahan: {x, z, length, axis}. */
export function upperFrameBeams({ upperFrame }) {
  const { size, postsPerSide } = upperFrame;
  const half = upperFrame.halfWidth - size / 2;
  const along = spread(half, postsPerSide);
  const beams = [];
  for (let i = 0; i < postsPerSide - 1; i++) {
    const mid = (along[i] + along[i + 1]) / 2;
    const length = along[i + 1] - along[i] - size;
    for (const side of [half, -half]) {
      beams.push({ x: mid, z: side, length, axis: 'x' }, { x: side, z: mid, length, axis: 'z' });
    }
  }
  return beams;
}

/** Tinggi tepi atap atas (permukaan atas). */
export function upperEaveHeight({ roof, upperRoof }) {
  return roof.topHeight + upperRoof.gap + upperRoof.thickness;
}
