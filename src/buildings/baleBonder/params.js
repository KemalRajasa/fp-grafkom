// Semua ukuran Bale Bonder dalam meter. Estimasi dari reference/bale-bonder/bale-bonder_front-view.png (±15%),
// disetujui tim 2026-11-30 (docs/superpowers/specs/2026-11-30-tahap-2-bale-bonder-desa-design.md §5.1), lalu
// semua ukuran diperbesar 1,2× atas permintaan pengguna 2026-11-30. Jumlah tiang tidak berubah.
export const defaultParams = {
  footprint: { side: 7.2 }, // muka luar tiang
  plinth: { height: 0.96, batter: 0.24 }, // batter: bawah lebih lebar, tiap sisi
  wall: { height: 1.86, thickness: 0.06, recess: 0.06 }, // recess: muka panel di belakang muka tiang
  posts: { perSide: 12, size: 0.18 }, // perSide termasuk sudut, harus genap
  door: { width: 0.6, height: 1.32 }, // lebar bersih di antara kusen
  roof: { eaveHeight: 2.28, eaveHalfWidth: 4.68, topHeight: 4.68, topHalfWidth: 1.2, thickness: 0.24 },
  upperRoof: { gap: 0.3, eaveHalfWidth: 1.8, topHalfWidth: 0.24, apexHeight: 6.0, thickness: 0.144 },
  upperFrame: { halfWidth: 1.08, postsPerSide: 3, size: 0.144 }, // halfWidth: muka luar tiang rangka
  hipRafter: { size: 0.168, extend: 0.3 },
};
