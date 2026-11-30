// Buat fp-grafkom-sasak.zip untuk penilai: kode sumber + dist/ siap pakai, tanpa node_modules/.git
// dan tanpa catatan internal (CLAUDE.md, docs/). Lintas OS (Node + archiver).
import { createWriteStream, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ZipArchive } from 'archiver';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'fp-grafkom-sasak.zip');

if (!existsSync(path.join(root, 'dist', 'index.html'))) {
  console.error('dist/index.html tidak ditemukan. Jalankan "npm run build" dulu (atau pakai "npm run package").');
  process.exit(1);
}

const archive = new ZipArchive({ zlib: { level: 9 } });
const stream = createWriteStream(out);
archive.on('warning', (err) => console.warn(err.message));
archive.on('error', (err) => { throw err; });
stream.on('close', () => {
  const mb = (statSync(out).size / 1024 / 1024).toFixed(1);
  console.log(`Selesai: ${path.relative(process.cwd(), out)} (${mb} MB)`);
});

archive.pipe(stream);
archive.glob('**/*', {
  cwd: root,
  dot: true,
  ignore: [
    'node_modules/**', '.git/**', '*.zip', '.claude/**', '.superpowers/**', '.vscode/**', '.idea/**',
    'CLAUDE.md', 'docs/**', '.DS_Store', '**/.DS_Store',
  ],
}, { prefix: 'fp-grafkom-sasak' });
await archive.finalize();
