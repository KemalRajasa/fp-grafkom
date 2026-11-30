import raw from '../../reference/konten.md?raw';
import { parseKonten } from './kontenParser.js';

export const konten = parseKonten(raw);

const EMPTY = Object.freeze({ deskripsi: null, fungsi: null, lokasi: null, sumber: null, parts: Object.freeze([]) });

/** Info satu bangunan berdasarkan nama Indonesianya (judul "## ..." di konten.md). */
export function getBuildingInfo(namaIndonesia, source = konten) {
  return source[namaIndonesia] ?? EMPTY;
}

const warned = new Set();

/**
 * userData untuk mesh yang bisa dipilih. Tabel bagian di konten.md opsional: tanpa tabel (atau tanpa barisnya)
 * dipakai id sebagai nama, bukan error (halaman tidak boleh kosong karena konten.md diedit). Peringatan hanya
 * muncul bila bangunannya punya tabel tetapi baris itu tidak ada (kemungkinan salah ketik).
 */
export function getPartInfo(namaIndonesia, partId, source = konten) {
  const { parts } = getBuildingInfo(namaIndonesia, source);
  const part = parts.find((p) => p.id === partId);
  if (part) {
    return { id: part.id, namaIndonesia: part.namaIndonesia, namaSasak: part.namaSasak, fungsi: part.fungsi };
  }
  const key = `${namaIndonesia}/${partId}`;
  if (parts.length > 0 && !warned.has(key)) {
    warned.add(key);
    console.warn(`konten.md: bagian "${partId}" untuk "${namaIndonesia}" belum ada. Tambahkan barisnya.`);
  }
  return { id: partId, namaIndonesia: partId, namaSasak: null, fungsi: null };
}
