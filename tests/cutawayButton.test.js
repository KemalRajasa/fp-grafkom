import { test, expect, vi } from 'vitest';
import { createCutawayButton } from '../src/ui/cutawayButton.js';

const node = (tag) => ({
  tag, children: [], className: '', textContent: '', title: '', attrs: {}, listeners: {},
  append(...c) { this.children.push(...c); },
  setAttribute(k, v) { this.attrs[k] = v; },
  addEventListener(type, fn) { this.listeners[type] = fn; },
  classList: { toggle: vi.fn() },
});
globalThis.document = { createElement: node, createTextNode: (t) => ({ ...node('#text'), textContent: t }) };

test('tombol potong atap: teks, judul, aria-pressed awal false', () => {
  const container = node('div');
  createCutawayButton(container, () => {});
  const button = container.children[0];
  expect(button.className).toContain('cutaway-toggle');
  expect(button.textContent).toBe('Potong atap');
  expect(button.title).toBe('Potong atap (tombol C)');
  expect(button.attrs['aria-pressed']).toBe('false');
});

test('setActive mengubah aria-pressed; klik memanggil onToggle sekali', () => {
  const onToggle = vi.fn();
  const container = node('div');
  const api = createCutawayButton(container, onToggle);
  const button = container.children[0];
  api.setActive(true);
  expect(button.attrs['aria-pressed']).toBe('true');
  api.setActive(false);
  expect(button.attrs['aria-pressed']).toBe('false');
  button.listeners.click();
  expect(onToggle).toHaveBeenCalledTimes(1);
});

test('setVisible menyembunyikan lewat kelas hidden', () => {
  const container = node('div');
  const api = createCutawayButton(container, () => {});
  api.setVisible(false);
  expect(container.children[0].classList.toggle).toHaveBeenCalledWith('hidden', true);
});
