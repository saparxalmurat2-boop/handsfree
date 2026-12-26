// Loads the app's plain scripts into this Node process, in page order, without a DOM.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
globalThis.katex = require(path.join(ROOT, 'vendor/katex/katex.min.js'));

/** Every script index.html loads, in order. */
export function pageScripts() {
  const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  return [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
}

export function load(files) {
  for (const f of files) vm.runInThisContext(readFileSync(path.join(ROOT, f), 'utf8'), { filename: f });
  return globalThis.FB;
}
