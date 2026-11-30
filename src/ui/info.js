import { getBuildingInfo } from '../content/konten.js';
import { displayText, TODO_TEXT } from '../content/kontenParser.js';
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

  nodes.push(el('dt', '', 'Bagian'));
  const list = el('ul');
  for (const part of info.parts) {
    const li = el('li');
    const nama = part.namaIndonesia ?? part.id;
    li.append(el('strong', '', part.namaSasak ? `${nama} (${part.namaSasak})` : nama), document.createTextNode(' — '));
    li.append(value('span', part.fungsi));
    list.append(li);
  }
  if (info.parts.length === 0) list.append(el('li', 'todo', TODO_TEXT));
  nodes.push(el('dd', '', ''), list);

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
  if (mode === 'walk') return 'WASD: jalan · Shift: lari · Mouse: menoleh · F/Esc: keluar';
  return `Seret: putar · Gulir: zoom · Klik kanan: geser · 1–${viewCount}: pilih tampilan · F: mode jalan`;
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
 * Yang tampil di layar. Mode jalan: semuanya disembunyikan (layar bersih untuk rekaman). Orbit: panel info hanya
 * bila tampilannya sebuah bangunan.
 */
export function uiVisibility(mode, building) {
  const orbit = mode !== 'walk';
  return { info: orbit && building != null, hints: orbit, selector: orbit };
}
