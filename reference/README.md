# Referensi Bangunan

> Claude: baca file ini sebelum memodelkan atau mengubah bentuk bagian mana pun.
> Angka di file ini lebih diutamakan daripada kesan dari gambar. Jika bertentangan, tanyakan dulu.
> Gambar di folder ini adalah **render 3D buatan orang lain**, dipakai hanya untuk memahami bentuk.

---

## A. Bale Tani

### Gambar
| File | Sudut pandang | Yang perlu diperhatikan |
|---|---|---|
| `bale-tani/bale-tani_front-view.png` | Depan | Siluet atap (bagian atas curam, bagian bawah lebih landai), pintu di tengah, tinggi pondasi |
| `bale-tani/bale-tani_side-front-view.png` | Samping-depan | Atap menjorok lebih rendah di bagian depan, ujung gable kecil di puncak, panjang bangunan |
| `bale-tani/bale-tani_back-view.png` | Belakang | Pondasi tinggi dan masif, bentuk atap dari belakang |

| `bale-tani/bale-tani_front-view_ukuran.png` | Depan, beranotasi | **Ukuran hasil estimasi** (lihat tabel di bawah) |

Catatan:
- Gambar berasal dari [isi sumber: judul video/situs + URL]. Abaikan banner judul, logo, tombol panah, dan pohon low-poly.
- **Jendela: YA.** Dua jendela kecil berjeruji di dinding depan, kiri dan kanan pintu (keputusan tim).
- Di tampak belakang, bagian bawah terlihat sebagai dinding/pondasi masif setinggi hampir sampai atap (tanpa jendela).

### Ukuran (meter)
Cara: skala diambil dari denah **4,5 m × 5,5 m** (jurnal, lihat sumber), dengan dinding depan = sisi 5,5 m
(bubungan sejajar dinding depan). Semua ukuran lain diukur dalam piksel pada `bale-tani_front-view.png`
(rumah tengah, hampir ortografis) lalu dikalikan skala. **Ini estimasi ±10%**; bisa disetel ulang lewat GUI.

| Ukuran | Nilai | Sumber |
|---|---|---|
| Panjang denah (dinding depan, kiri–kanan) | 5,5 | Jurnal |
| Lebar denah (depan–belakang) | 4,5 | Jurnal |
| Tinggi pondasi | 0,6 | Estimasi tampak depan |
| Tinggi dinding (atas pondasi → bawah tepi atap) | 1,5 | Estimasi tampak depan |
| Tinggi tepi atap (eave) dari tanah | 2,1 | Estimasi tampak depan |
| Tinggi titik patah kemiringan atap dari tanah | 3,4 | Estimasi tampak depan |
| Tinggi puncak (bubungan) dari tanah | 5,2 | Estimasi tampak depan |
| Panjang bubungan (sejajar dinding depan) | 3,5 | Estimasi tampak depan |
| Lebar atap di tepi (kiri–kanan) | 7,8 (jorokan samping ±1,15 per sisi) | Estimasi tampak depan |
| Lebar atap di titik patah (kiri–kanan) | 5,6 | Estimasi tampak depan |
| Jorokan atap depan / belakang | depan **0,5** · belakang ±0,5 | Depan: diputuskan tim setelah cek visual (2026-11-30; estimasi awal ±1,5–2,0 terlalu panjang). Atur via GUI |
| Pintu (l × t), di tengah dinding depan | 0,9 × 1,2 (dari atas pondasi) | Estimasi tampak depan |
| Jendela (l × t), ×2 | 1,1 × 0,4; ambang bawah 0,7 di atas pondasi; pusat ±1,6 dari tengah | Estimasi tampak depan |
| Jumlah jeruji per jendela | 6 lubang (5 jeruji) | Estimasi tampak depan |

### Profil atap
**Tampak depan (kiri–kanan), setengah lebar dari sumbu tengah:**

| Titik | jarak dari tengah (m) | tinggi dari tanah (m) | Keterangan |
|---|---|---|---|
| Ujung bubungan | 1,75 | 5,2 | |
| Titik patah | 2,8 | 3,4 | bagian atas curam |
| Tepi atap | 3,9 | 2,1 | bagian bawah lebih landai |

**Tampak samping (depan → belakang), perkiraan kasar** dari siluet samping di `bale-tani_back-view.png` (perspektif).
Atap depan panjang dan cekung (melandai ke depan), bubungan bergeser ke belakang, atap belakang pendek dan curam.
`d` = jarak dari bubungan ke ujung atap depan (0 = bubungan, 1 = ujung depan), `y` dinormalisasi (0 = tepi atap, 1 = bubungan).

| Titik | d | y | Keterangan |
|---|---|---|---|
| P0 | 0,00 | 1,00 | bubungan |
| P1 | 0,19 | 0,64 | |
| P2 | 0,43 | 0,33 | |
| P3 | 0,70 | 0,14 | |
| P4 | 1,00 | 0,00 | ujung atap depan |

Kalau ada foto asli tampak samping, profil samping ini sebaiknya dijiplak ulang dari foto itu.

---

## B. Bale Bonter

### Gambar
| File | Sudut pandang | Yang perlu diperhatikan |
|---|---|---|
| `bale-bonter/bale-bonter_front-view.png` | Depan | Proporsi atap limas vs dinding, atap kecil bertingkat di puncak, letak pintu |
| `bale-bonter/bale-bonter_side-front-view.png` | Samping-depan | Kayu jurai (hip rafter) di empat sudut, jumlah tiang dinding |
| `bale-bonter/bale-bonter_side-back-view.png` | Samping-belakang | Denah persegi, pondasi batu |

Catatan: sumber gambar [isi sumber + URL].

### Ukuran (meter, estimasi)
| Ukuran | Nilai | Sumber |
|---|---|---|
| Sisi denah | | |
| Tinggi pondasi batu | | |
| Tinggi dinding | | |
| Jumlah tiang per sisi | | |
| Tinggi atap utama | | |
| Jorokan atap | | |
| Tinggi tiang atap atas | | |
| Lebar & tinggi atap atas | | |
| Ukuran pintu (l × t) | | |

---

## C. Interior (tahap 4, BELUM ADA)
Belum ada referensi. Claude: jangan membuat detail interior apa pun sebelum bagian ini diisi.
Rencana: simpan denah/potongan/foto di `reference/interior/` lalu isi tabel ruang dan ukuran di sini.

---

## D. Sumber literatur
- Ukuran denah Bale Tani 4,5 m × 5,5 m: jurnal Vitruvian, Universitas Mercu Buana,
  https://publikasi.mercubuana.ac.id/index.php/virtuvian/article/download/27703/pdf
- Bale Bonter memiliki pondasi lebih tinggi daripada Bale Tani: IJEET, Universitas Udayana,
  https://ojs.unud.ac.id/index.php/ijeet/article/download/78595/46065/
  (Perhatikan: render Bale Bonter di folder ini justru menampilkan pondasi batu yang rendah. Putuskan di tahap 2.)

## E. Sumber tekstur (CC0)
| File di public/textures/ | Sumber | Lisensi |
|---|---|---|
| `textures/thatch/color.jpg` | Thatched Roof 001 A (ambientCG), https://ambientcg.com/view?id=ThatchedRoof001A | CC0 |
| `textures/thatch/normal.jpg` | Thatched Roof 001 A (ambientCG), https://ambientcg.com/view?id=ThatchedRoof001A | CC0 |
| `textures/thatch/roughness.jpg` | Thatched Roof 001 A (ambientCG), https://ambientcg.com/view?id=ThatchedRoof001A | CC0 |
| `textures/bamboo/color.jpg` | Bamboo Wall 02 (Poly Haven), https://polyhaven.com/a/bamboo_wall_02 | CC0 |
| `textures/bamboo/normal.jpg` | Bamboo Wall 02 (Poly Haven), https://polyhaven.com/a/bamboo_wall_02 | CC0 |
| `textures/bamboo/roughness.jpg` | Bamboo Wall 02 (Poly Haven), https://polyhaven.com/a/bamboo_wall_02 | CC0 |
| `textures/plaster/color.jpg` | Beige Wall 001 (Poly Haven), https://polyhaven.com/a/beige_wall_001 | CC0 |
| `textures/plaster/normal.jpg` | Beige Wall 001 (Poly Haven), https://polyhaven.com/a/beige_wall_001 | CC0 |
| `textures/plaster/roughness.jpg` | Beige Wall 001 (Poly Haven), https://polyhaven.com/a/beige_wall_001 | CC0 |
| `textures/wood/color.jpg` | Rough Wood (Poly Haven), https://polyhaven.com/a/rough_wood | CC0 |
| `textures/wood/normal.jpg` | Rough Wood (Poly Haven), https://polyhaven.com/a/rough_wood | CC0 |
| `textures/wood/roughness.jpg` | Rough Wood (Poly Haven), https://polyhaven.com/a/rough_wood | CC0 |
| `textures/ground/color.jpg` | Ground 037 (ambientCG), https://ambientcg.com/view?id=Ground037 | CC0 |
| `textures/ground/normal.jpg` | Ground 037 (ambientCG), https://ambientcg.com/view?id=Ground037 | CC0 |
| `textures/ground/roughness.jpg` | Ground 037 (ambientCG), https://ambientcg.com/view?id=Ground037 | CC0 |

Catatan: semua 1K JPG, dikompres ulang (kualitas 80–90). Normal map versi OpenGL (`nor_gl` / `NormalGL`).
Poly Haven dan ambientCG merilis semua asetnya dengan lisensi CC0.
