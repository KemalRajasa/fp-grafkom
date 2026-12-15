// Semua ukuran Bale Lumbung (Alang) dalam meter.
// Sumber proporsi: foto acuan reference/bale-lumbung/bale-lumbung-ref-1..5 (skala orang di ref-2 & ref-3,
// perbandingan tinggi terhadap Bale Tani di ref-4) dan literatur arsitektur Sasak (tinggi kolong 1,5–2 m,
// 4 tiang silinder Ø 15–25 cm, jelepeng anti-tikus Ø 30–45 cm, denah ~2–3 m).
// Semua angka bisa disetel ulang di sini; builder tidak mengandung angka ukuran hard-code.
export const defaultParams = {
  // Pondasi batu/bata persegi panjang (batur) + umpak (batu sendi) di bawah 4 tiang.
  plinth: {
    width: 3.4, // X (lebar depan)
    depth: 3.8, // Z (kedalaman depan-belakang)
    height: 0.3, // tinggi batur dari tanah
    stepWidth: 0.8, // undakan kecil di depan (+Z)
    stepDepth: 0.3,
    stepHeight: 0.15,
    umpakBottomHalf: 0.21, // setengah sisi bawah umpak
    umpakTopHalf: 0.14, // setengah sisi atas umpak
    umpakHeight: 0.22, // tinggi umpak di atas batur
  },
  // 4 tiang utama kayu silindris (saka) + piringan anti-tikus (jelepeng) + balok penopang lantai lumbung.
  structure: {
    postSpanX: 1.9, // jarak pusat-ke-pusat tiang kiri-kanan
    postSpanZ: 2.2, // jarak pusat-ke-pusat tiang depan-belakang
    postRadius: 0.105, // jari-jari tiang (Ø 21 cm)
    chamberFloorY: 2.12, // tinggi permukaan atas lantai ruang simpan padi dari tanah
    beamSize: 0.12, // penampang balok atas & balok bawah
    joistCount: 5, // jumlah gelagar lantai ruang simpan
    joistWidth: 0.08,
    joistHeight: 0.1,
    jelepengRadius: 0.23, // jari-jari piringan anti-tikus (Ø 46 cm)
    jelepengThickness: 0.06,
    jelepengDrop: 0.04, // jarak bawah balok atas ke puncak jelepeng
  },
  // Balai duduk di kolong (berugaq / bale-bale) di antara 4 tiang.
  berugaq: {
    height: 0.92, // puncak geladak dari tanah (~0,62 m di atas batur)
    width: 2.24, // lebar X (sedikit menjorok melewati pusat tiang)
    depth: 2.54, // kedalaman Z
    beamHeight: 0.11,
    beamWidth: 0.09,
    slatCount: 18, // jumlah bilah bambu geladak
    slatRadius: 0.024,
    railRadius: 0.048, // bambu pengapit tepi depan & belakang (terlihat jelas di ref-2, ref-3, ref-4)
  },
  // Ruang penyimpanan padi (dinding depan & belakang melengkung di dalam tudung atap).
  chamber: {
    depth: 2.9, // Z bersih antar muka luar dinding depan & belakang (z = ±1,45)
    wallThickness: 0.08,
    floorThickness: 0.06,
    innerWallHeight: 1.15, // dinding bilik bambu bagian dalam di sisi kiri & kanan
    innerWallThickness: 0.04,
    poleRadius: 0.032, // jari-jari bambu penjepit horizontal di muka dinding depan & belakang
    frontPoleHeights: [2.36, 3.74, 4.58], // tinggi 3 bambu penjepit di fasad depan (bawah, atas pintu, puncak)
    backPoleHeights: [2.36, 3.3, 4.35], // tinggi 3 bambu penjepit di fasad belakang
  },
  // Pintu kecil tinggi di dinding depan (+Z) untuk memasukkan/mengambil padi.
  door: {
    width: 0.62,
    height: 0.96,
    sill: 0.54, // ambang bawah pintu di atas lantai ruang simpan (y = 2,66 m)
    frameSize: 0.055, // ukuran kusen kayu/bambu
    thickness: 0.035,
    braceSize: 0.035, // palang silang (X) di daun pintu bambu (ref-3, ref-5)
    openAngleDeg: 65, // terbuka ke dalam (ref-1, ref-2) agar interior lumbung terlihat dan bisa dimasuki
  },
  // Tangga bambu sandar di sisi depan (+Z) melewati tepi rok atap menuju pintu atas lumbung (klik / E untuk naik-turun).
  ladder: {
    width: 0.54, // jarak antar dua batang sisi tangga
    footZ: 3.68, // ujung bawah tangga di halaman depan (+Z), miring bersih melewati bibir rok atap tanpa tembus
    topZ: 1.52, // ujung atas bersandar tepat di bingkai bawah pintu atas
    topOverhang: 0.14, // perpanjangan ujung batang sisi tangga sedikit di atas ambang pintu
    railRadius: 0.03,
    rungRadius: 0.02,
    rungCount: 11,
  },
  // Isi ruang penyimpanan padi di dalam Bale Lumbung (tumpukan ikatan padi, karung beras, bakul, guci).
  storage: {
    sheafRadius: 0.11,
    sheafLength: 0.72,
    sackRadius: 0.23,
    sackHeight: 0.52,
    basketProfile: [[0, 0], [0.17, 0.01], [0.22, 0.18], [0.23, 0.34], [0.212, 0.34], [0.202, 0.18], [0.155, 0.025], [0, 0.025]],
    jarProfile: [[0, 0], [0.13, 0.01], [0.2, 0.2], [0.17, 0.38], [0.11, 0.44], [0.132, 0.48], [0.114, 0.482], [0.096, 0.44], [0.15, 0.36], [0.175, 0.2], [0.11, 0.03], [0, 0.03]],
    trayRadius: 0.27,
  },
  // Atap alang-alang ikonik berbentuk topi/lengkung lancip dengan tepi bawah mengembang (flare) 360°.
  roof: {
    eaveHeight: 1.88, // ujung paling bawah tepi atap
    waistHeight: 2.36, // titik tekuk antara rok mengembang dan lengkung badan atap
    ridgeHeight: 5.55, // puncak bubungan
    // Profil setengah-lebar X terhadap ketinggian Y (dari ujung tepi bawah ke puncak).
    // Nilai y naik monoton; x mengembang keluar di bawah pinggang lalu melengkung lancip ke puncak.
    profile: [
      [1.88, 2.24], // ujung tepi atap mengembang
      [2.05, 1.84], // lengkung cekung rok bawah
      [2.36, 1.56], // pinggang (batas bawah badan atap)
      [2.95, 1.54], // sisi badan bawah hampir tegak
      [3.65, 1.41], // bahu tengah
      [4.35, 1.12], // lengkung atas
      [4.98, 0.66], // mendekati puncak
      [5.55, 0.0], // puncak bubungan lancip
    ],
    hoodOverhangBase: 0.34, // jorokan tudung atap di depan/belakang dinding pada tinggi pinggang
    hoodOverhangPeak: 0.52, // jorokan tudung di puncak (efek sedikit menjorok di puncak seperti ref-2/ref-4)
    skirtOutZ: 0.72, // jorokan rok depan & belakang dari dinding (z = 1,45 → 2,17)
    thickness: 0.18, // ketebalan lapisan alang-alang
    ribRadius: 0.032, // rangka bambu lengkung di balik bibir tudung (ref-1, ref-3, ref-4)
    purlinRadius: 0.024, // ujung gording bambu di bawah tudung
    purlinCount: 6, // jumlah pasang gording per sisi lengkung
    ridgeCapRadius: 0.055, // balok/ikatan bubungan di puncak
    segmentsArch: 24, // segmen sepanjang lengkung badan atap
    segmentsFlare: 8, // segmen sepanjang rok mengembang
    segmentsLength: 10, // segmen sepanjang bubungan (Z)
    segmentsSkirtWidth: 10, // segmen lebar rok depan/belakang (X)
  },
};
