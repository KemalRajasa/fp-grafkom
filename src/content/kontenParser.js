// Parser murni untuk reference/konten.md. Tanpa DOM, tanpa three.js.

export const TODO_TEXT = '[TODO: isi dari sumber]';

const FIELD_KEYS = {
  'deskripsi singkat': 'deskripsi',
  fungsi: 'fungsi',
  'lokasi acuan': 'lokasi',
  lokasi: 'lokasi',
  sumber: 'sumber',
};

/** Nilai kosong atau yang diawali "[TODO" dianggap belum diisi → null. */
function clean(value) {
  const v = (value ?? '').trim();
  if (v === '' || v.startsWith('[TODO')) return null;
  return v;
}

function emptyBuilding() {
  return { deskripsi: null, fungsi: null, lokasi: null, sumber: null, parts: [] };
}

function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

/**
 * @param {string} md isi konten.md
 * @returns {Record<string, {deskripsi, fungsi, lokasi, sumber, parts: Array<{id, namaIndonesia, namaSasak, fungsi}>}>}
 */
export function parseKonten(md) {
  const result = {};
  let current = null;

  for (const rawLine of md.split(/\r?\n/)) {
    const line = rawLine.trim();

    const heading = line.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      current = emptyBuilding();
      result[heading[1]] = current;
      continue;
    }
    if (!current) continue;

    const field = line.match(/^[-*]\s+\*\*(.+?):\*\*(.*)$/);
    if (field) {
      const key = FIELD_KEYS[field[1].trim().toLowerCase()];
      if (key) current[key] = clean(field[2]);
      continue;
    }

    if (line.startsWith('|')) {
      const cells = splitRow(line);
      if (cells.length < 4) continue;
      if (/^:?-+:?$/.test(cells[0])) continue; // baris pemisah
      if (cells[0].toLowerCase() === 'id bagian') continue; // header
      current.parts.push({
        id: cells[0],
        namaIndonesia: clean(cells[1]),
        namaSasak: clean(cells[2]),
        fungsi: clean(cells[3]),
      });
    }
  }
  return result;
}

/** Teks untuk ditampilkan: null → placeholder TODO. */
export function displayText(value) {
  return value ?? TODO_TEXT;
}
