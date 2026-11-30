import { describe, test, expect } from 'vitest';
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
    expect(Object.keys(k)).toEqual(expect.arrayContaining(['Bale Tani', 'Bale Bonter']));
    expect(k['Bale Tani'].parts.map((p) => p.id)).toEqual(
      expect.arrayContaining(['pondasi', 'dinding', 'pintu', 'atap', 'jendela', 'rangka', 'gable']),
    );
    expect(k['Bale Tani'].parts.map((p) => p.id)).not.toContain('dinding-plester');
    expect(k['Bale Tani'].deskripsi).toBeNull();
    expect(k['Bale Bonter'].lokasi).toBeNull();
  });

  test('nilai terisi dipangkas, [TODO] jadi null', () => {
    const t = parseKonten(MD)['Bale Tani'];
    expect(t.deskripsi).toBe('Rumah tinggal.');
    expect(t.fungsi).toBeNull();
    expect(t.parts[0]).toEqual({ id: 'pondasi', namaIndonesia: 'Pondasi', namaSasak: 'Bataran', fungsi: 'Penopang' });
    expect(t.parts[1].namaSasak).toBeNull();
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
  test('bagian ada → info dari konten.md', () => {
    expect(getPartInfo('Bale Tani', 'pondasi')).toEqual({ id: 'pondasi', namaIndonesia: 'Pondasi', namaSasak: null, fungsi: null });
  });
  test('baris/bangunan belum ada → cadangan, tidak melempar (halaman tidak boleh kosong)', () => {
    expect(getPartInfo('Bale Tani', 'tidak-ada')).toEqual({ id: 'tidak-ada', namaIndonesia: 'tidak-ada', namaSasak: null, fungsi: null });
    expect(getPartInfo('Bale Lumbung', 'atap').id).toBe('atap');
  });
});
