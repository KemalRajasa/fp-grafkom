// Semua ukuran Bale Bonter dalam meter. Estimasi dari reference/bale-bonter/bale-bonter_front-view.png (±15%),
// disetujui tim 2026-11-30; lihat docs/superpowers/specs/2026-11-30-tahap-2-bale-bonter-desa-design.md §5.1.
export const defaultParams = {
  footprint: { side: 6.0 }, // muka luar tiang
  plinth: { height: 0.8, batter: 0.2 }, // batter: bawah lebih lebar, tiap sisi
  wall: { height: 1.55, thickness: 0.05, recess: 0.05 }, // recess: muka panel di belakang muka tiang
  posts: { perSide: 12, size: 0.15 }, // perSide termasuk sudut, harus genap
  door: { width: 0.5, height: 1.1 }, // lebar bersih di antara kusen
  roof: { eaveHeight: 1.9, eaveHalfWidth: 3.9, topHeight: 3.9, topHalfWidth: 1.0, thickness: 0.2 },
  upperRoof: { gap: 0.25, eaveHalfWidth: 1.5, topHalfWidth: 0.2, apexHeight: 5.0, thickness: 0.12 },
  upperFrame: { halfWidth: 0.9, postsPerSide: 3, size: 0.12 }, // halfWidth: muka luar tiang rangka
  hipRafter: { size: 0.14, extend: 0.25 },
};
