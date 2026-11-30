import { el } from './dom.js';

/**
 * Tampilan yang dipilih tombol angka (baris atas atau numpad), sesuai urutan daftar. null bila diabaikan:
 * mode jalan, tombol bersama Ctrl/Alt/Meta (pintasan browser), tombol ditahan, atau angka di luar daftar.
 * @returns {string|null} id tampilan
 */
export function keyToView(event, views, mode) {
  if (mode === 'walk' || event.ctrlKey || event.altKey || event.metaKey || event.repeat) return null;
  const match = /^(?:Digit|Numpad)([1-9])$/.exec(event.code);
  return match ? (views[Number(match[1]) - 1]?.id ?? null) : null;
}

/**
 * Deretan tombol tampilan di bawah tengah.
 * @returns {{ setActive(id: string), setVisible(visible: boolean) }}
 */
export function createSelector(container, views, onSelect) {
  const bar = el('nav', 'selector');
  bar.setAttribute('aria-label', 'Pilih tampilan');
  const buttons = views.map((view, i) => {
    const button = el('button', '', view.label);
    button.type = 'button';
    if (i < 9) button.title = `${view.label} (tombol ${i + 1})`;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => onSelect(view.id));
    bar.append(button);
    return [view.id, button];
  });
  container.append(bar);

  return {
    setActive: (id) => {
      for (const [viewId, button] of buttons) button.setAttribute('aria-pressed', String(viewId === id));
    },
    setVisible: (visible) => bar.classList.toggle('hidden', !visible),
  };
}
