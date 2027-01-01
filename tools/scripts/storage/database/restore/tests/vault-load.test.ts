// vault-load.sql gets the saved keys themselves: whatever goes wrong, no value may be told.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const SQL = readFileSync(new URL('../sql/vault-load.sql', import.meta.url), 'utf8');
const code = SQL.replaceAll(/--.*$/gm, '').trim();

/** The parts of the file, each with the words of an error that may be shown in it. */
const parts = code
  .split(String.raw`\set VERBOSITY `)
  .slice(1)
  .map((part) => ({ silent: part.startsWith('sqlstate\n'), text: part }));
const partWith = (word: string): (typeof parts)[number] | undefined =>
  parts.find(({ text }) => text.includes(word));

test('it is silent about values while they are read and written', () => {
  const [head = ''] = code.split(/^begin;$/m);
  for (const line of ['ON_ERROR_STOP on', 'SHOW_CONTEXT never', 'VERBOSITY terse'])
    assert.ok(head.includes(String.raw`\set ${line}`), line);
  for (const word of [String.raw`\copy`, '::jsonb', 'vault.create_secret(', 'vault.update_secret('])
    assert.equal(partWith(word)?.silent, true, word);
});

test('a value travels as data, never in the text of a command, which the server may log', () => {
  assert.match(code, /\\copy \w+ \(\w+\) from pstdin /);
  assert.doesNotMatch(code, /:'|:"|\\gexec|\\gset|\bexecute\b/i);
});

test('only the functions of the Vault write, all keys or none', () => {
  assert.match(code, /^begin;$/m);
  assert.match(code, /^commit;$/m);
  assert.match(code, /vault\.create_secret\(/);
  assert.match(code, /vault\.update_secret\(/);
  assert.doesNotMatch(code, /(insert into|update|delete from) vault\./i);
});

test('what it prints are two numbers', () => {
  const [, answer = ''] = /.*end \$\$;\s+select (.+?)\nfrom vault_in;/s.exec(code) ?? [];
  const values = answer.replaceAll(/'[^']*'/g, '').match(/\b\w+\b(?:\([\w*]+\))?/g);
  assert.deepEqual(values, ['count(name)', 'count(*)', 'count(name)']);
});

test('its own sentences can be read, and no value can come into one', () => {
  const spoken = parts.filter(({ silent }) => !silent).map(({ text }) => text);
  const sentences = spoken.join('').match(/raise exception .*/g) ?? [];
  assert.equal(sentences.length, 4);
  assert.equal(code.match(/raise exception/g)?.length, 4);
  // One text and nothing after it.
  for (const sentence of sentences) assert.match(sentence, /^raise exception '[^'%]+';$/);
});

test('the wrong address is noticed: a worker runs there, or a key has another value', () => {
  const [before = '', after = ''] = code.split('do $$\ndeclare');
  assert.match(before, /'a worker runs on this database: /);
  // Only the word of a person lets a key be overwritten; one that is equal is no question.
  const asks =
    /\\if :\{\?replace\}\n\\else\ndo \$\$([^]*?)end \$\$;\n\\endif/.exec(before)?.[1] ?? '';
  assert.match(asks, /found\.decrypted_secret <> saved\.secret/);
  assert.match(asks, /raise exception '.* -v replace=1 .*'/);
  assert.match(after, /vault\.update_secret/);
});
