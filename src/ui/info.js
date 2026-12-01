import { getBuildingInfo } from '../content/konten.js';
import { displayText } from '../content/kontenParser.js';
import { el } from './dom.js';

/** Elemen teks yang diberi gaya "todo" bila nilainya belum diisi. */
function value(tag, v) {
  return el(tag, v == null ? 'todo' : '', displayText(v));
}

/** Isi panel untuk satu bangunan. */
function contentFor(namaIndonesia) {
  const info = getBuildingInfo(namaIndonesia);
  const nodes = [];
  for (const [label, v] of [['Deskripsi', info.deskripsi], ['Fungsi', info.fungsi], ['Lokasi', info.lokasi]]) {
    nodes.push(el('dt', '', label), value('dd', v));
  }
  nodes.push(el('dt', '', 'Sumber'), value('dd', info.sumber));
  return nodes;
}

/**
 * Panel info bangunan (kanan atas), teks dari reference/konten.md. Keadaan ciut dipertahankan saat ganti bangunan.
 * @returns {{ setBuilding(namaIndonesia: string|null), setVisible(visible: boolean) }}
 */
export function createInfoPanel(container) {
  const panel = el('section', 'info-panel hidden');

  const header = el('header');
  const title = el('h2');
  const toggle = el('button', '', '–');
  toggle.type = 'button';
  toggle.title = 'Ciutkan panel';
  toggle.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    toggle.textContent = collapsed ? '+' : '–';
    toggle.title = collapsed ? 'Buka panel' : 'Ciutkan panel';
  });
  header.append(title, toggle);

  const body = el('dl', 'body');
  panel.append(header, body);
  container.append(panel);

  return {
    setBuilding: (namaIndonesia) => {
      if (!namaIndonesia) return; // tampilan tanpa bangunan: panel disembunyikan oleh uiVisibility
      title.textContent = namaIndonesia;
      body.replaceChildren(...contentFor(namaIndonesia));
      panel.scrollTop = 0;
    },
    setVisible: (visible) => panel.classList.toggle('hidden', !visible),
  };
}

/** Teks petunjuk kontrol. `viewCount` = banyaknya tombol tampilan. */
export function hintText(mode, viewCount) {
  if (mode === 'walk') return 'WASD: jalan · Shift: lari · Mouse: menoleh · C: potong atap · F/Esc: keluar';
  return `Seret: putar · Gulir: zoom · WASD/klik kanan: geser · Klik: info bagian · 1–${viewCount}: tampilan · C: potong atap · F: jalan`;
}

/** Petunjuk kontrol (kiri bawah). @returns {{ setMode(mode: 'orbit'|'walk'), setVisible(visible: boolean) }} */
export function createHints(container, viewCount) {
  const box = el('div', 'hints', hintText('orbit', viewCount));
  container.append(box);
  return {
    setMode: (mode) => { box.textContent = hintText(mode, viewCount); },
    setVisible: (visible) => box.classList.toggle('hidden', !visible),
  };
}

/**
 * Yang tampil di layar. Mode jalan: semuanya disembunyikan (layar bersih untuk rekaman). Orbit: panel info dan kartu
 * bagian hanya bila tampilannya sebuah bangunan; tombol potong atap selalu ada.
 */
export function uiVisibility(mode, building) {
  const orbit = mode !== 'walk';
  return { info: orbit && building != null, hints: orbit, selector: orbit, part: orbit && building != null, cutaway: orbit };
}
