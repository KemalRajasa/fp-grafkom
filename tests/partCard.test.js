import { test, expect, vi } from 'vitest';
import { partCardContent, createPartCard } from '../src/ui/partCard.js';
import { TODO_TEXT } from '../src/content/kontenParser.js';

// DOM tiruan secukupnya; classList menyimpan kelas di className.
const node = (tag) => {
  const n = {
    tag, children: [], className: '', textContent: '', title: '', listeners: {},
    append(...c) { this.children.push(...c); },
    replaceChildren(...c) { this.children = c; },
    addEventListener(type, fn) { this.listeners[type] = fn; },
    classList: {
      toggle(name, force) {
        const set = new Set(n.className.split(/\s+/).filter(Boolean));
        const on = force ?? !set.has(name);
        if (on) set.add(name); else set.delete(name);
        n.className = [...set].join(' ');
        return on;
      },
      contains: (name) => n.className.split(/\s+/).includes(name),
    },
  };
  return n;
};
globalThis.document = { createElement: node, createTextNode: (t) => ({ ...node('#text'), textContent: t }) };

const selau = { id: 'selau', namaIndonesia: 'Tempayan air', namaSasak: 'Selau', fungsi: 'X' };
const pondasi = { id: 'pondasi', namaIndonesia: null, namaSasak: null, fungsi: null };

test('partCardContent: nama Indonesia jadi judul; id bila kosong', () => {
  expect(partCardContent(selau)).toEqual({ title: 'Tempayan air', sasak: 'Selau', fungsi: 'X' });
  expect(partCardContent(pondasi)).toEqual({ title: 'pondasi', sasak: null, fungsi: null });
});

test('kartu: awalnya tersembunyi; show menampilkan judul, Nama Sasak, Fungsi', () => {
  const container = node('div');
  const card = createPartCard(container, { onClose: () => {} });
  const root = container.children[0];
  expect(root.classList.contains('hidden')).toBe(true);
  expect(card.isOpen()).toBe(false);
  card.show(selau);
  const [header, body] = root.children;
  expect(header.children[0].textContent).toBe('Tempayan air');
  expect(body.children.filter((c) => c.tag === 'dt').map((c) => c.textContent)).toEqual(['Nama Sasak', 'Fungsi']);
  expect(card.isOpen()).toBe(true);
  expect(root.classList.contains('hidden')).toBe(false);
});

test('bagian tanpa data: tanpa Nama Sasak, Fungsi berkelas todo berisi TODO_TEXT', () => {
  const container = node('div');
  const card = createPartCard(container, { onClose: () => {} });
  card.show(pondasi);
  const body = container.children[0].children[1];
  expect(body.children.filter((c) => c.tag === 'dt').map((c) => c.textContent)).toEqual(['Fungsi']);
  const dd = body.children.find((c) => c.tag === 'dd');
  expect(dd.className).toBe('todo');
  expect(dd.textContent).toBe(TODO_TEXT);
});

test('hide menutup; setVisible(false) menyembunyikan tanpa menutup; tombol × memanggil onClose', () => {
  const onClose = vi.fn();
  const container = node('div');
  const card = createPartCard(container, { onClose });
  const root = container.children[0];
  card.show(selau);
  card.setVisible(false);
  expect(root.classList.contains('hidden')).toBe(true);
  expect(card.isOpen()).toBe(true);
  card.setVisible(true);
  expect(root.classList.contains('hidden')).toBe(false);
  const close = root.children[0].children[1];
  expect(close.title).toBe('Tutup');
  close.listeners.click();
  expect(onClose).toHaveBeenCalledTimes(1);
  card.hide();
  expect(card.isOpen()).toBe(false);
  expect(root.classList.contains('hidden')).toBe(true);
});
