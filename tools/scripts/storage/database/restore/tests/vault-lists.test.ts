// vault-need.sql knows the names of keys by heart, as a copy can be asked only in SQL. A key that
// is new in the code and missing here would be lost without a word.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { listIn } from '../testing/source-list.ts';

const SQL = readFileSync(new URL('../sql/vault-need.sql', import.meta.url), 'utf8');
const KEYS = new URL(
  '../../../../../../packages/catalog/src/integrations/keys/keys.ts',
  import.meta.url,
);
const STORAGE = new URL(
  '../../../../../../packages/catalog/src/integrations/storage.ts',
  import.meta.url,
);
const NUMBER = new URL(
  '../../../../../../packages/shared/src/messaging/numbers/secret-names.ts',
  import.meta.url,
);
const META_APP = new URL(
  '../../../../../../packages/shared/src/messaging/numbers/meta-apps/secret-names.ts',
  import.meta.url,
);

/** The words of the array that is checked with the function `ok` of the migrations. */
function asked(ok: string): string[] {
  const [, body = ''] =
    new RegExp(`unnest\\(array\\[([^\\]]*)\\]\\) part\\s+where public\\.${ok}\\(part\\)`).exec(
      SQL,
    ) ?? [];
  return [...body.matchAll(/'([^']+)'/g)].map(([, word = '']) => word);
}

test('the integration keys are those of the catalog', () => {
  const code = listIn(KEYS, 'INTEGRATION_SECRET_KEYS');
  assert.ok(code.length >= 20);
  assert.deepEqual(asked('integration_secret_key_ok').toSorted(), code.toSorted());
});

test('the keys of a number and of a Meta app are those of the shared code', () => {
  const number = listIn(NUMBER, 'NUMBER_SECRET_NAMES');
  const app = listIn(META_APP, 'META_APP_SECRET_NAMES');
  assert.ok(number.length >= 5 && app.length >= 3);
  assert.deepEqual(asked('wa_number_secret_name_ok').toSorted(), number.toSorted());
  assert.deepEqual(asked('wa_meta_app_secret_name_ok').toSorted(), app.toSorted());
});

test('every integration key the view names is one the code knows', () => {
  const secret = listIn(KEYS, 'INTEGRATION_SECRET_KEYS');
  const plain = [
    ...listIn(KEYS, 'INTEGRATION_PLAIN_KEYS'),
    ...listIn(STORAGE, 'STORAGE_PLAIN_KEYS'),
  ];
  const [, body = ''] = /-- setting, key\n([^;]*?)\) as pair/.exec(SQL) ?? [];
  const pairs = [...body.matchAll(/\('([A-Z_]+)', '([A-Z_]+)'\)/g)];
  assert.ok(pairs.length >= 10);
  for (const [, setting = '', key = ''] of pairs) {
    assert.ok(plain.includes(setting), setting);
    assert.ok(secret.includes(key), key);
  }
});
