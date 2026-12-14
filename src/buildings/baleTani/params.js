// Semua ukuran Bale Tani dalam meter. Sumber: reference/README.md §A; nilai bertanda (usul) adalah keputusan
// desain di docs/superpowers/specs/2026-11-30-tahap-1-bale-tani-design.md §5.3.
export const defaultParams = {
  footprint: { width: 5.5, depth: 4.5 }, // X (dinding depan) × Z
  plinth: { height: 0.6, stepHeight: 0.25, stepOut: 0.3 }, // undakan (usul)
  wall: { height: 2.25, thickness: 0.05, frame: 0.1 }, // tebal & rangka (usul); cukup tinggi bagi manusia 165 cm di bale-dalem
  door: { width: 0.95, height: 1.5, thickness: 0.04, openAngleDeg: 70 }, // daun pintu (usul)
  window: { width: 1.1, height: 0.55, sill: 0.95, offsetX: 1.6, bars: 5, barSize: 0.04 },
  // Interior: lantai tiga tingkat, tangga, sekat. Sumber: reference/README.md §C; nilai (usul).
  interior: {
    petaranDepth: 0.35, // kedalaman zona petaran (z, dari dinding depan)
    sesangkokDepth: 1.35,
    sesangkokRise: 0.15, // lantai sesangkok di atas lantai petaran
    dalemRise: 0.45, // lantai bale-dalem di atas lantai sesangkok
    stairs: { count: 3, tread: 0.25, width: 0.85 },
    partition: { thickness: 0.05, doorWidth: 0.85, doorHeight: 1.35 }, // sekat depan bale-dalem
    divider: { x: 0.86, thickness: 0.05, gap: 0.85 }, // sekat dapur/kamar gadis
    // Dapur (sisi kiri bale-dalem). Sumber: reference/README.md §C, Saputra dkk. 2024 gbr 6; nilai (usul).
    kitchen: {
      sempare: { depth: 0.45, length: 1.15, height: 1.15, shelfHeights: [0.62, 1.02], shelfThickness: 0.03, postRadius: 0.025, postsPerSide: 2 }, // rak bambu di belakang kiri
      selau: { z: -1.625, profile: [[0, 0], [0.14, 0.01], [0.225, 0.2], [0.2, 0.4], [0.14, 0.47], [0.15, 0.5]] }, // tempayan di bawah rak sempare [radius, y]
      jangkih: { z: [-0.72, -0.28], sizeX: 0.32, sizeZ: 0.34, height: 0.28, mouthWidth: 0.14, mouthHeight: 0.13 }, // 2 tungku tanah liat di depan rak (bebas dari papan rak)
      // Api tungku: bara (ember = ukuran x, y, z di dasar lubang api) + 1 PointLight; lightOffset = jarak lampu di depan muka tungku (+X).
      fire: { ember: [0.2, 0.03, 0.1], color: 0xff8a3c, intensity: 3, distance: 2.5, decay: 2, lightOffset: 0.15 },
      periuk: { profile: [[0, 0], [0.08, 0.005], [0.13, 0.07], [0.12, 0.14], [0.09, 0.17], [0.095, 0.18]] },
      wajan: { profile: [[0, 0], [0.08, 0.01], [0.14, 0.035], [0.17, 0.06]] },
      shelfPots: 2, // periuk di atas rak sempare
      belanjaq: { x: -1.35, z: -1.62, bottom: 1.15, ropeRadius: 0.01, profile: [[0, 0], [0.16, 0.01], [0.2, 0.15], [0.2, 0.3]] }, // keranjang gantung dari balok belandar
      ampera: { x: 0.33, width: 0.75, depth: 0.35, height: 0.5, board: 0.03, logRadius: 0.04, logLength: 0.65, logCount: 8 }, // peti kayu bakar
    },
    // Kamar anak gadis (sisi kanan bale-dalem). Sumber: reference/README.md §C, Saputra dkk. 2024 gbr 6–7; nilai (usul).
    bedroom: {
      // Geguluq (para-para simpan barang): menempel dinding kanan; height = dasar bilah di atas lantai bale-dalem.
      geguluq: { width: 0.95, length: 1.8, zFront: 0.45, postRadius: 0.03, height: 1.28, slatRadius: 0.02, slatCount: 10,
        baskets: 2, basketProfile: [[0, 0], [0.12, 0.01], [0.15, 0.12], [0.15, 0.22]] }, // bakul [radius, y]
      kasur: { height: 0.32, board: 0.05, mattress: 0.1, inset: 0.03 }, // height = puncak papan balai di atas lantai
    },
    // Keluquq (rak gantung) di sesangkok, menempel garis petaran; top = puncak bilah di atas lantai sesangkok.
    keluquq: { depth: 0.4, top: 1.82, slatRadius: 0.02, slatCount: 8, bearerRadius: 0.025, bearerX: [-2.6, 0, 2.6], ropeRadius: 0.01 },
  },
  roof: {
    ridgeHeight: 5.95,
    ridgeLength: 3.5,
    ridgeOffsetZ: -0.5, // (usul) bubungan bergeser ke belakang
    breakHeight: 4.15,
    breakHalfWidth: 2.8,
    eaveHeight: 2.85,
    eaveHalfWidth: 3.9,
    overhangFront: 0.5, // diputuskan pengguna 2026-11-30 (semula 1,75, lalu 1,0)
    overhangBack: 0.5,
    frontProfile: [[0, 1], [0.19, 0.64], [0.43, 0.33], [0.70, 0.14], [1, 0]], // [d, y] README
    backBreakD: 0.35, // (usul)
    thickness: 0.2, // (usul)
    gableHeight: 0.6, // (usul)
    segmentsSlope: 16,
    segmentsEdge: 12,
  },
};
