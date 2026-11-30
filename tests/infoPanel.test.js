import { test, expect } from 'vitest';
import { createInfoPanel } from '../src/ui/info.js';

// DOM tiruan secukupnya untuk membaca susunan panel.
const node = (tag) => ({
  tag, children: [], className: '', textContent: '',
  append(...n) { this.children.push(...n); },
  replaceChildren(...n) { this.children = n; },
  addEventListener() {},
  classList: { toggle: () => false },
});

test('panel hanya berisi info bangunan: tanpa daftar bagian', () => {
  globalThis.document = { createElement: node, createTextNode: (t) => ({ ...node('#text'), textContent: t }) };
  const container = node('div');
  createInfoPanel(container).setBuilding('Bale Bonder');
  const [header, body] = container.children[0].children;
  expect(header.children[0].textContent).toBe('Bale Bonder');
  expect(body.children.filter((c) => c.tag === 'dt').map((c) => c.textContent)).toEqual(['Deskripsi', 'Fungsi', 'Lokasi', 'Sumber']);
  expect(body.children.map((c) => c.tag)).not.toContain('ul');
});
