import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setFile, setFiles } from '../testing/set.ts';

/** Each one removes data, or what another project on the same machine needs. */
const FORBIDDEN: Readonly<Record<string, RegExp>> = {
  prune: /\bprune\b/,
  'down -v': /\bdown\b.*\s-v\b/,
  '--volumes': /--volumes\b/,
  'reset.sh': /\breset\.sh\b/,
  '--rmi': /--rmi\b/,
};
const BAD_LINES: Readonly<Record<string, string>> = {
  prune: 'docker system prune -af',
  'down -v': 'docker compose -p ayat-database down --remove-orphans -v',
  '--volumes': 'docker compose down --volumes',
  'reset.sh': 'sh ./reset.sh',
  '--rmi': 'docker compose down --rmi all',
};
const wordsIn = (text: string): string[] =>
  Object.entries(FORBIDDEN)
    .filter(([, word]) => word.test(text))
    .map(([name]) => name);

test('no file of the set holds a word that throws data away', () => {
  assert.ok(setFiles().length > 1);
  assert.deepEqual(
    setFiles().flatMap((file) => wordsIn(setFile(file)).map((word) => `${file}: ${word}`)),
    [],
  );
});

for (const [name, line] of Object.entries(BAD_LINES))
  test(`the check sees «${name}»`, () => assert.ok(wordsIn(line).includes(name)));
