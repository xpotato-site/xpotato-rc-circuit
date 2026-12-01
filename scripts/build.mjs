import { copyFile, mkdir, readFile, readdir } from 'node:fs/promises';

const source = new URL('../src/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const names = ['index.html', 'style.css', 'model.mjs', 'app.mjs'];
const args = process.argv.slice(2);
const check = args.length === 1 && args[0] === '--check';

async function run() {
  if (args.length && !check) throw new Error('使用法: node scripts/build.mjs [--check]');
  if (!check) await mkdir(dist, { recursive: true });
  const entries = await readdir(dist, { withFileTypes: true });
  for (const entry of entries) {
    if (!names.includes(entry.name) || !entry.isFile()) throw new Error(`dist 内に対象外の項目があります: ${entry.name}`);
  }
  for (const name of names) {
    const from = new URL(name, source);
    const to = new URL(name, dist);
    if (check) {
      const [original, built] = await Promise.all([readFile(from), readFile(to)]);
      if (!original.equals(built)) throw new Error(`内容が一致しません: ${name}`);
    } else {
      await copyFile(from, to);
    }
  }
  console.log(check ? '4ファイルの一致を確認しました。' : 'dist/ に4ファイルをコピーしました。');
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
