# Desa Sasak 3D

Aplikasi web 3D interaktif bangunan tradisional Sasak (Lombok, NTB): **Bale Tani**, **Bale Bonder**,
dan **Bale Lumbung**. Semua model dibuat prosedural dengan three.js (tanpa file model 3D).
Proyek akhir mata kuliah Grafika Komputer, ITS.

**Versi online:** https://kemalrajasa.github.io/fp-grafkom/

## Menjalankan dari file zip (untuk penilai)

Folder `dist/` sudah berisi hasil build, tetapi **tidak bisa dibuka dengan klik dua kali** pada `index.html`:
browser memblokir modul JavaScript dan tekstur WebGL dari `file://`. Jalankan server lokal, salah satu:

```bash
npx serve dist                  # lalu buka alamat yang ditampilkan
# atau
npm install && npm run preview  # lalu buka http://localhost:4173
```

`npx serve dist` cukup dengan Node.js versi apa pun yang masih didukung. Untuk `npm run preview`, `npm run dev`
dan `npm test` dibutuhkan **Node.js 22.12 atau lebih baru**.

## Kontrol

| Mode | Kontrol |
|---|---|
| Orbit (awal) | Seret: putar · Gulir: zoom · `WASD` / klik kanan: geser · Klik: info bagian · `1`–`n`: tampilan · `C` / tombol *Potong atap*: lihat interior · `F`: jalan |
| Jalan | `W` `A` `S` `D` / panah: jalan · `Shift`: lari · Mouse: menoleh · `C`: potong atap · `F` / `Esc`: keluar |

Mode jalan dibuat untuk merekam video demo keliling desa. Bale Tani bisa dimasuki lewat pintu depan: undakan, lantai bertingkat, dan anak tangga dinaiki otomatis, dan kamera menunduk di bawah pintu rendah dan atap. Potong atap tetap aktif di mode jalan. Saat atap dipotong, `WASD` di mode orbit menjelajah bebas di atas rumah; mematikan potong atap meluncurkan kamera kembali ke tampilan.
Tambahkan `?debug` di URL untuk menampilkan sumbu, kotak batas bangunan, kotak tabrakan, dan pohon scene di konsol.

## Pengembangan

```bash
npm install
npm run dev       # server pengembangan
npm test          # tes Vitest (logika murni)
npm run build     # build ke dist/
npm run preview   # sajikan dist/
npm run package   # build + fp-grafkom-sasak.zip (tanpa node_modules/.git)
```

Teknologi: three.js 0.187.0 (`WebGLRenderer`), Vite 8, Vitest 5, JavaScript ES modules.
Push ke `main` otomatis di-deploy ke GitHub Pages lewat GitHub Actions
(sekali saja: *Settings → Pages → Source = GitHub Actions*).

## Struktur

```
src/main.js                 renderer, kamera, loop (merangkai saja)
src/buildings/<nama>/       params.js (ukuran, meter) + build.js (model prosedural)
src/shared/                 material, panel dinding, atap (roofMath), instans balok
src/scene/                  lingkungan (langit, matahari, tanah, waktu) + tata letak desa
src/interaction/            kamera orbit, mode jalan, tabrakan, potong atap, pilih bagian (klik)
src/ui/                     panel info + petunjuk kontrol
src/content/                parser reference/konten.md
reference/                  gambar acuan, ukuran (README.md), teks info (konten.md)
public/textures/            tekstur CC0
tests/                      tes Vitest
```

## Kontrak modul bangunan (untuk anggota tim, mis. Bale Lumbung)

Setiap bangunan adalah modul dengan antarmuka yang sama:

```js
// src/buildings/<nama>/build.js
export function build(params = defaultParams) { /* mengembalikan THREE.Group */ }
// src/buildings/<nama>/params.js
export const defaultParams = { /* semua ukuran, dalam meter */ };
```

- Origin = pusat denah di permukaan tanah (y = 0). Satuan meter, +Y ke atas, **pintu utama menghadap +Z**.
- `group.name = '<nama>'`, `group.userData = { id, namaIndonesia, namaSasak }`.
- Child group wajib (boleh kosong): `Foundation`, `Structure`, `Walls`, `Roof`, `Interior`.
  `Interior` Bale Tani mengikuti `reference/README.md` §C (lantai bertingkat, anak tangga, sekat, dapur, kamar gadis, keluquq);
  `Interior` Bale Bonder mengikuti §C2 (lantai + sepasang gendang beleq di penyangga); Bale Lumbung hanya berisi lantai.
- Setiap mesh yang bisa dipilih: `userData = { id, namaIndonesia, namaSasak, fungsi }`, teks dari
  `reference/konten.md` (pakai `getPartInfo(namaIndonesia, id)` dari `src/content/konten.js`). Tabel bagian di
  `konten.md` opsional; tanpa tabel, id dipakai sebagai nama.
- Tidak ada angka ukuran di dalam fungsi builder; semuanya dibaca dari `params`.
- Dinding = panel tipis, pintu/jendela = lubang sungguhan, atap = group sendiri.
- Mesh lantai yang boleh diinjak di mode jalan: `userData.walkable = true`. Bangunan tanpa mesh itu tidak bisa dimasuki (Bale Bonder). Benda yang didorong saat lewat (daun pintu terbuka): `userData.passable = true`, diabaikan tabrakan mode jalan.
- Tabrakan mode jalan memakai raycast ke mesh terlihat (`src/interaction/walkWorld.js`); kotak `Foundation` + `Walls` hanya dipakai untuk mendorong kamera keluar saat mode jalan dimasuki dan untuk `?debug`.

## Kredit

Tekstur CC0 dari [Poly Haven](https://polyhaven.com) dan [ambientCG](https://ambientcg.com);
daftar lengkap di `reference/README.md` bagian E. Teks budaya hanya dari `reference/konten.md`.
