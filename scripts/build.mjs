// Bundles src/ into dist/FyiTrack.html (one self-contained file) and copies public/ next to it.
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const CSS = ['base', 'components', 'views'];
const CORE = ['format', 'sim', 'model', 'selftest'];
const UI = ['util', 'icons', 'store', 'sheet', 'flow', 'editor', 'future', 'app'];
const MAX_BYTES = 90 * 1024;

export function build({ minify = true } = {}) {
  const css = CSS.map((f) => read(`src/styles/${f}.css`)).join('\n');
  const js = [...CORE.map((f) => `src/core/${f}.js`), ...UI.map((f) => `src/ui/${f}.js`)]
    .map((p) => `// ${p}\n${read(p)}`)
    .join('\n');
  let script = `(() => {\n'use strict';\n${js}\n})();`;
  let styles = css;
  if (minify) {
    script = transformSync(script, { minify: true, target: 'es2020' }).code;
    styles = transformSync(css, { loader: 'css', minify: true }).code;
  }
  if (script.includes('</script')) throw new Error('JS contains </script');
  const html = read('src/index.html').replace('/*__CSS__*/', () => styles).replace('/*__JS__*/', () => script);

  const out = join(root, 'dist');
  mkdirSync(out, { recursive: true });
  cpSync(join(root, 'public'), out, { recursive: true });
  writeFileSync(join(out, 'FyiTrack.html'), html);
  // GitHub Pages and other static hosts expect an index.html at the site root.
  writeFileSync(join(out, 'index.html'), html);
  // Offline cache version follows the build so installed apps pick up updates.
  const sw = read('public/sw.js').replace('__BUILD__', Date.now().toString(36));
  writeFileSync(join(out, 'sw.js'), sw);
  return { bytes: Buffer.byteLength(html), files: readdirSync(out).length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { bytes } = build();
  const kb = (bytes / 1024).toFixed(1);
  console.log(`dist/FyiTrack.html ${kb} KB`);
  if (bytes > MAX_BYTES) { console.error(`Over the ${MAX_BYTES / 1024} KB budget`); process.exit(1); }
}
