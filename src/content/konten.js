import raw from '../../reference/konten.md?raw';
import { parseKonten } from './kontenParser.js';

export const konten = parseKonten(raw);

const EMPTY = Object.freeze({ deskripsi: null, fungsi: null, lokasi: null, sumber: null, parts: Object.freeze([]) });

/** Info satu bangunan berdasarkan nama Indonesianya (judul "## ..." di konten.md). */
export function getBuildingInfo(namaIndonesia) {
  return konten[namaIndonesia] ?? EMPTY;
}

const warned = new Set();

/**
 * userData untuk mesh yang bisa dipilih. Baris/bangunan yang belum ada di konten.md → cadangan + peringatan,
 * bukan error (halaman tidak boleh kosong karena konten.md diedit). Salah ketik id tetap tertangkap oleh tes
 * kontrak di CI.
 */
export function getPartInfo(namaIndonesia, partId) {
  const part = getBuildingInfo(namaIndonesia).parts.find((p) => p.id === partId);
  if (!part) {
    const key = `${namaIndonesia}/${partId}`;
    if (!warned.has(key)) {
      warned.add(key);
      console.warn(`konten.md: bagian "${partId}" untuk "${namaIndonesia}" belum ada. Tambahkan barisnya.`);
    }
    return { id: partId, namaIndonesia: partId, namaSasak: null, fungsi: null };
  }
  return { id: part.id, namaIndonesia: part.namaIndonesia, namaSasak: part.namaSasak, fungsi: part.fungsi };
}
