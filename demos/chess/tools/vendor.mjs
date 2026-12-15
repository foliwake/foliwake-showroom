// Writes components/chess-explorer/vendor/ from released packages: two readable ES modules and their licences.
//   node tools/vendor.mjs <folder of an unpacked @foliwake/client>
// A block cannot import a package by name, so what it needs is bundled here. Run after `npm ci`; commit the output.
import { build } from 'esbuild';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { format } from 'prettier';

const ROOT = path.resolve(import.meta.dirname, '..');
const VENDOR = path.join(ROOT, 'components/chess-explorer/vendor');
const CHESS = path.join(ROOT, 'node_modules/chess.js');

/** Prettier leaves comments as they are, so a line of a comment over 120 columns is broken here. */
const breakComments = (code) => code.replace(/^(\s*\* )(?=.{115})(.{1,100}) /gm, '$1$2\n$1');

async function vendor(name, folder, entry) {
  const { version, license } = JSON.parse(readFileSync(path.join(folder, 'package.json'), 'utf8'));
  const { outputFiles: [bundle] } = await build({
    absWorkingDir: folder,
    entryPoints: [entry],
    write: false,
    banner: { js: `// ${name} ${version}, ${license}, see ${name}.LICENSE.txt. Written by tools/vendor.mjs.` },
    bundle: true,
    format: 'esm',
    target: 'es2022',
    legalComments: 'none',
  });
  const readable = await format(bundle.text, { parser: 'babel', printWidth: 120 });
  writeFileSync(path.join(VENDOR, `${name}.js`), breakComments(readable));
  copyFileSync(path.join(folder, 'LICENSE'), path.join(VENDOR, `${name}.LICENSE.txt`));
  console.log(`${name} ${version}`);
}

const client = process.argv[2];
if (!client) {
  console.error('Usage: node tools/vendor.mjs <folder of an unpacked @foliwake/client>');
  process.exit(2);
}
await vendor('foliwake-client', path.resolve(client), 'dist/indexed-file/index.js');
await vendor('chess', CHESS, 'dist/esm/chess.js');
