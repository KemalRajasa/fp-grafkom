import { el } from './dom.js';

/**
 * Tombol "Potong atap" (kanan bawah); sinkron dengan tombol C lewat setActive dari main.js.
 * @returns {{ setActive(on: boolean), setVisible(visible: boolean) }}
 */
export function createCutawayButton(container, onToggle) {
  const button = el('button', 'cutaway-toggle', 'Potong atap');
  button.type = 'button';
  button.title = 'Potong atap (tombol C)';
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => onToggle());
  container.append(button);
  return {
    setActive: (on) => button.setAttribute('aria-pressed', String(on)),
    setVisible: (visible) => button.classList.toggle('hidden', !visible),
  };
}
