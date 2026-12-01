// Potong atap: sembunyikan atap agar interior terlihat dari atas. Dipicu tombol C atau tombol "Potong atap" di layar;
// keduanya lewat satu keadaan di main.js (setCutawayState).

/** Tombol C di mode orbit saja (di mode jalan diabaikan). */
export function isCutawayKey(event, mode) {
  return event.code === 'KeyC' && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && mode !== 'walk';
}

/** Atur keterlihatan child `Roof` tiap bangunan; bangunan tanpa `Roof` dilewati. */
export function setCutaway(buildings, on) {
  for (const b of buildings) {
    const roof = b.children.find((c) => c.name === 'Roof');
    if (roof) roof.visible = !on;
  }
}
