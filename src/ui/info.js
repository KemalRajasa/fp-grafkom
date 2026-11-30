import { getBuildingInfo } from '../content/konten.js';
import { displayText, TODO_TEXT } from '../content/kontenParser.js';

function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Elemen teks yang diberi gaya "todo" bila nilainya belum diisi. */
function value(tag, v) {
  return el(tag, v == null ? 'todo' : '', displayText(v));
}

/**
 * Panel info bangunan (kanan atas), teks dari reference/konten.md.
 * @returns {{ show(), hide(), setVisible(visible: boolean) }}
 */
export function createInfoPanel(container, namaIndonesia) {
  const info = getBuildingInfo(namaIndonesia);
  const panel = el('section', 'info-panel');

  const header = el('header');
  header.append(el('h2', '', namaIndonesia));
  const toggle = el('button', '', '–');
  toggle.type = 'button';
  toggle.title = 'Ciutkan panel';
  toggle.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    toggle.textContent = collapsed ? '+' : '–';
    toggle.title = collapsed ? 'Buka panel' : 'Ciutkan panel';
  });
  header.append(toggle);

  const body = el('dl', 'body');
  for (const [label, v] of [['Deskripsi', info.deskripsi], ['Fungsi', info.fungsi], ['Lokasi', info.lokasi]]) {
    body.append(el('dt', '', label), value('dd', v));
  }

  body.append(el('dt', '', 'Bagian'));
  const list = el('ul');
  for (const part of info.parts) {
    const li = el('li');
    const nama = part.namaIndonesia ?? part.id;
    li.append(el('strong', '', part.namaSasak ? `${nama} (${part.namaSasak})` : nama), document.createTextNode(' — '));
    li.append(value('span', part.fungsi));
    list.append(li);
  }
  if (info.parts.length === 0) list.append(el('li', 'todo', TODO_TEXT));
  body.append(el('dd', '', ''), list);

  body.append(el('dt', '', 'Sumber'), value('dd', info.sumber));
  panel.append(header, body);
  container.append(panel);

  return {
    show: () => panel.classList.remove('hidden'),
    hide: () => panel.classList.add('hidden'),
    setVisible: (visible) => panel.classList.toggle('hidden', !visible),
  };
}

const HINTS = {
  orbit: 'Seret: putar · Gulir: zoom · Klik kanan: geser · F: mode jalan',
  walk: 'WASD: jalan · Shift: lari · Mouse: menoleh · F/Esc: keluar',
};

/** Petunjuk kontrol (kiri bawah). @returns {{ setMode(mode: 'orbit'|'walk') }} */
export function createHints(container) {
  const box = el('div', 'hints', HINTS.orbit);
  container.append(box);
  return {
    setMode: (mode) => { box.textContent = HINTS[mode]; },
    setVisible: (visible) => box.classList.toggle('hidden', !visible),
  };
}

/** Spec §5.8: saat mode jalan aktif, panel info dan petunjuk disembunyikan (layar bersih untuk rekaman). */
export function uiVisibility(mode) {
  const show = mode !== 'walk';
  return { info: show, hints: show };
}
