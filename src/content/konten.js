import raw from '../../reference/konten.md?raw';
import { parseKonten } from './kontenParser.js';

export const konten = parseKonten(raw);

const EMPTY = Object.freeze({ deskripsi: null, fungsi: null, lokasi: null, sumber: null, parts: Object.freeze([]) });

/** Info satu bangunan berdasarkan nama Indonesianya (judul "## ..." di konten.md). */
export function getBuildingInfo(namaIndonesia) {
  return konten[namaIndonesia] ?? EMPTY;
}

/** userData untuk mesh yang bisa dipilih. Id tak dikenal → error (menangkap salah ketik). */
export function getPartInfo(namaIndonesia, partId) {
  const part = getBuildingInfo(namaIndonesia).parts.find((p) => p.id === partId);
  if (!part) {
    throw new Error(`Bagian "${partId}" tidak ada di konten.md untuk "${namaIndonesia}". Tambahkan barisnya.`);
  }
  return { id: part.id, namaIndonesia: part.namaIndonesia, namaSasak: part.namaSasak, fungsi: part.fungsi };
}
