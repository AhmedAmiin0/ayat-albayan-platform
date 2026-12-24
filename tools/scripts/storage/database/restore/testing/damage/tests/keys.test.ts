// The damages of saved keys against the invented rows and vault-need.sql: a rule that no row
// reaches could stop working, and needs.sh would stay green while a key is missing.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DAMAGES } from '../list.ts';

const fileOf = (name: string): string =>
  readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8');
const keys = fileOf('invented-keys.sql');
const invented = fileOf('invented-rows.sql') + keys;
const damages = DAMAGES.flatMap((one) => (one.program === 'needs' ? [one] : []));

test('the lost names are names that the invented rows save and ask for', () => {
  const lost = damages.map((one) => one.lost);
  assert.deepEqual(lost, [
    'integration:WA_VERIFY_TOKEN',
    'wa_number:f0000000-0000-4000-8000-000000000004:access_token',
    'integration:EXPO_ACCESS_TOKEN',
    'wa_number:f0000000-0000-4000-8000-000000000005:access_token',
    'wa_number:f0000000-0000-4000-8000-000000000006:evolution_token',
    'google:refresh_token',
  ]);
  for (const part of lost.flatMap((name) => name.split(':').slice(1)))
    assert.ok(invented.includes(part.replace('refresh_token', 'google_token_set(')), part);
});

test('a key is asked for by each rule that can turn needs.sh red, not only by its audit row', () => {
  const rules = fileOf('../sql/vault-need.sql').matchAll(/'red'(?: else 'warn' end)?, '(.+)'$/gm);
  const why = [...rules].map(([, text = '']) => text);
  assert.equal(why.length, 3);
  for (const reason of why)
    assert.ok(
      damages.some(({ says }) => says.endsWith(` (${reason})`)),
      reason,
    );
  // A key without an audit row, or the rule of the audit rows would ask for it first.
  assert.doesNotMatch(keys, /'wa_numbers', :'(?:sender|robot)'/);
});

test('a key that was cleared is not asked for, one that was saved again is', () => {
  const events = [...keys.matchAll(/minutes', '\w+', :'\w+', '(secret_\w+):(\w+)'/g)];
  assert.deepEqual(
    events.map(([, action, key]) => `${key ?? ''} ${action ?? ''}`),
    [
      ...['GIPHY_API_KEY secret_set', 'GIPHY_API_KEY secret_clear'],
      ...['EXPO_ACCESS_TOKEN secret_clear', 'EXPO_ACCESS_TOKEN secret_set'],
    ],
  );
  assert.match(keys, /integration_secret_clear\('GIPHY_API_KEY'\)/);
});
