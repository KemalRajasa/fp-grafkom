import { displayText } from '../content/kontenParser.js';
import { el } from './dom.js';

/** Isi kartu untuk satu bagian (`userData` mesh): judul, nama Sasak (bila ada), fungsi. */
export function partCardContent(part) {
  return { title: part.namaIndonesia ?? part.id, sasak: part.namaSasak ?? null, fungsi: part.fungsi ?? null };
}

/**
 * Kartu info bagian bangunan yang diklik (kiri atas), terpisah dari panel info bangunan.
 * @returns {{ show(part), hide(), isOpen(): boolean, setVisible(visible: boolean) }}
 */
export function createPartCard(container, { onClose }) {
  const card = el('section', 'part-card hidden');
  const header = el('header');
  const title = el('h3');
  const close = el('button', '', '×');
  close.type = 'button';
  close.title = 'Tutup';
  close.addEventListener('click', () => onClose());
  header.append(title, close);
  const body = el('dl', 'body');
  card.append(header, body);
  container.append(card);

  let open = false;
  let visible = true;
  const sync = () => card.classList.toggle('hidden', !(open && visible));

  return {
    show: (part) => {
      const c = partCardContent(part);
      title.textContent = c.title;
      const nodes = [];
      if (c.sasak != null) nodes.push(el('dt', '', 'Nama Sasak'), el('dd', '', displayText(c.sasak)));
      nodes.push(el('dt', '', 'Fungsi'), el('dd', c.fungsi == null ? 'todo' : '', displayText(c.fungsi)));
      body.replaceChildren(...nodes);
      open = true;
      sync();
    },
    hide: () => { open = false; sync(); },
    isOpen: () => open,
    setVisible: (v) => { visible = v; sync(); },
  };
}
