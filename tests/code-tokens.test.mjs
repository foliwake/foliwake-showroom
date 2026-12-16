// The colours of the code in the guides: nothing of the text is lost, and the pieces are what a reader would say they are.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { codeTokens } from '../components/guide-contents/code-tokens.js';

const FENCE = /^```(\w+)\n([^]*?)^```$/gm;
const demos = new URL('../demos/', import.meta.url);
const guides = readdirSync(demos).map((demo) => readFileSync(new URL(`${demo}/HOW-IT-IS-MADE.md`, demos), 'utf8'));
const blocks = guides.flatMap((guide) => [...guide.matchAll(FENCE)].map(([, language, text]) => ({ language, text })));

const kinds = (language, text) =>
  codeTokens(language, text).filter(({ kind }) => kind).map(({ kind, text: piece }) => `${kind} ${piece}`);

test('every block of the guides is the same text after it was cut', () => {
  assert.ok(blocks.length > 50);
  for (const { language, text } of blocks) {
    assert.equal(codeTokens(language, text).map((piece) => piece.text).join(''), text);
  }
});

test('shell: commands, options, strings, variables and comments', () => {
  const text = 'cd ../a && npm run build -- x \\\n  --work y | sort  # done\nexport A="$B/c"\necho $B "#no"\n';
  assert.deepEqual(kinds('sh', text), [
    'command cd', 'command npm', 'option --work', 'command sort', 'comment # done',
    'command export', 'string "$B/c"', 'command echo', 'variable $B', 'string "#no"',
  ]);
});

test('shell: a line that goes on does not begin with a command', () => {
  assert.deepEqual(kinds('sh', 'build a \\\n  b\n'), ['command build']);
});

test('JavaScript and JSON', () => {
  assert.deepEqual(kinds('js', "const a = await get('x'); // 2\n"), [
    'command const', 'command await', 'variable get', "string 'x'", 'comment // 2',
  ]);
  assert.deepEqual(kinds('json', '{"a": "b", "c": [1, true]}'), [
    'variable "a"', 'string "b"', 'variable "c"', 'option 1', 'command true',
  ]);
});

test('an unknown language stays one piece, also one named like a property of every object', () => {
  for (const language of ['csv', 'text', 'constructor']) {
    assert.deepEqual(codeTokens(language, 'a # b'), [{ kind: null, text: 'a # b' }]);
  }
});
