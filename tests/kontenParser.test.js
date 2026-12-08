import { describe, test, expect, vi } from 'vitest';
import { parseKonten, displayText, TODO_TEXT } from '../src/content/kontenParser.js';
import raw from '../reference/konten.md?raw';
import { getPartInfo } from '../src/content/konten.js';

const MD = [
  '## Bale Tani',
  '- **Deskripsi singkat:**  Rumah tinggal. ',
  '- **Fungsi:** [TODO]',
  '',
  '| id bagian | Nama Indonesia | Istilah Sasak | Fungsi / makna |',
  '|---|---|---|---|',
  '|  pondasi | Pondasi | Bataran |  Penopang |',
  '| atap | Atap alang-alang | [TODO] | [TODO] |',
].join('\n');

describe('parseKonten', () => {
  test('membaca konten.md asli', () => {
    const k = parseKonten(raw);
    expect(Object.keys(k)).toEqual(expect.arrayContaining(['Bale Tani', 'Bale Bonder', 'Bale Lumbung']));
  });

  test('nilai terisi dipangkas, [TODO] jadi null', () => {
    const t = parseKonten(MD)['Bale Tani'];
    expect(t.deskripsi).toBe('Rumah tinggal.');
    expect(t.fungsi).toBeNull();
    expect(t.parts[0]).toEqual({ id: 'pondasi', namaIndonesia: 'Pondasi', namaSasak: 'Bataran', fungsi: 'Penopang' });
    expect(t.parts[1].namaSasak).toBeNull();
  });

  test.each(['Lokasi', 'Lokasi acuan'])('baris "%s" dibaca sebagai lokasi', (label) => {
    expect(parseKonten(`## Bale Tani\n- **${label}:** Desa Contoh`)['Bale Tani'].lokasi).toBe('Desa Contoh');
  });

  test('akhir baris CRLF memberi hasil sama', () => {
    expect(parseKonten(MD.replace(/\n/g, '\r\n'))).toEqual(parseKonten(MD));
  });

  test('bagian kosong → null dan parts kosong', () => {
    expect(parseKonten('## Bale Tani\n')['Bale Tani']).toEqual({
      deskripsi: null, fungsi: null, lokasi: null, sumber: null, parts: [],
    });
  });
});

describe('displayText', () => {
  test('null → placeholder TODO, teks → apa adanya', () => {
    expect(displayText(null)).toBe(TODO_TEXT);
    expect(TODO_TEXT).toBe('[TODO: isi dari sumber]');
    expect(displayText('x')).toBe('x');
  });
});

describe('getPartInfo', () => {
  const denganTabel = parseKonten(MD);
  const tanpaTabel = parseKonten('## Bale Tani\n- **Fungsi:** x');
  const cadangan = (id) => ({ id, namaIndonesia: id, namaSasak: null, fungsi: null });

  test('baris ada → info dari tabel', () => {
    expect(getPartInfo('Bale Tani', 'pondasi', denganTabel)).toEqual(
      { id: 'pondasi', namaIndonesia: 'Pondasi', namaSasak: 'Bataran', fungsi: 'Penopang' },
    );
  });

  test('bangunan tanpa tabel bagian (opsional) → cadangan, tanpa peringatan', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(getPartInfo('Bale Tani', 'pintu', tanpaTabel)).toEqual(cadangan('pintu'));
    expect(getPartInfo('Bale Lumbung', 'atap', tanpaTabel)).toEqual(cadangan('atap'));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  test('tabel ada tetapi barisnya tidak → cadangan + peringatan (salah ketik id terlihat)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(getPartInfo('Bale Tani', 'tidak-ada', denganTabel)).toEqual(cadangan('tidak-ada'));
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  test('konten.md asli tidak memunculkan peringatan saat bangunan dibuat', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(getPartInfo('Bale Bonder', 'jurai').id).toBe('jurai');
    for (const id of ['pondasi', 'tiang', 'dinding', 'atap', 'atap-atas', 'jurai', 'gendang-mame', 'gendang-nine', 'penyangga-gendang', 'pemantok', 'gantungan-gong', 'gong-beleq', 'kempur', 'kenceng', 'meja-kenceng', 'pemantok-gong', 'reyong', 'rincik', 'bale-reyong', 'petuk', 'tabuh-reyong']) {
      getPartInfo('Bale Bonder', id);
    }
    expect(getPartInfo('Bale Bonder', 'gendang-mame').namaSasak).toBe('Gendang mame (lanang)');
    expect(getPartInfo('Bale Bonder', 'pemantok').namaSasak).toBe('Pemantok');
    expect(getPartInfo('Bale Bonder', 'gong-beleq').namaSasak).toBe('Gong beleq');
    expect(getPartInfo('Bale Bonder', 'petuk').namaSasak).toBe('Petuk');
    expect(getPartInfo('Bale Bonder', 'kenceng').namaSasak).toBe('Kenceng');
    expect(getPartInfo('Bale Bonder', 'kempur').fungsi).toMatch(/memantapkan gending/);
    expect(getPartInfo('Bale Lumbung', 'jelepeng').namaSasak).toBe('Jelepeng alang');
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
