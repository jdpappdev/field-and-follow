import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

const dist = resolve('dist');
const worker = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8');
const entries = await readdir(dist, { recursive: true, withFileTypes: true });
const paths = entries
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => resolve(entry.parentPath, entry.name).slice(dist.length).split(sep).join('/'))
  .sort();

const digest = createHash('sha256').update(worker);
for (const path of paths) {
  digest.update(path).update(await readFile(dist + path));
}

await writeFile(
  resolve(dist, 'sw.js'),
  'const CACHE_NAME = ' + JSON.stringify('ministry-app-' + digest.digest('hex').slice(0, 16)) + ';\n' +
    'const APP_FILES = ' + JSON.stringify(paths) + ';\n\n' + worker,
);
