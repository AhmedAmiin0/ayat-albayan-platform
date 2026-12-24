// sending-off.sql: not every way to WhatsApp asks the switch messaging_enabled (the script relay
// does not). The list of allowed numbers stands in the drivers themselves, so with a list that
// holds nobody each way is shut. A new way that does not know the list must not come in unseen.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const MESSAGING = new URL('../../../../../../apps/api/src/modules/messaging/', import.meta.url);
const OFF = readFileSync(new URL('../sql/sending-off.sql', import.meta.url), 'utf8');

const files = readdirSync(MESSAGING, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.ts') && !/\.(?:test|fakes)\.ts$|(?:^|\/)test-/.test(path))
  .map((path) => ({ path, code: readFileSync(new URL(path, MESSAGING), 'utf8') }));
const pathsWith = (pattern: RegExp): string[] =>
  files.filter(({ code }) => pattern.test(code)).map(({ path }) => path);

test('the list that sending-off.sql writes is a real one and holds nobody', () => {
  const [, list = ''] = /'WA_ALLOWED_RECIPIENTS', '"([^"]*)"'/.exec(OFF) ?? [];
  // The api takes a list it cannot read for a mistake; no country has a number +1 000….
  assert.match(list, /^\+1000\d{7}$/);
});

test('every WhatsApp client looks into the list before it sends', () => {
  const clients = pathsWith(/\bimplements WhatsappClient\b/);
  assert.equal(clients.length, 4, clients.join());
  const looks = pathsWith(/if \(!recipientAllowed\(this\.allowed, to\)\) throw/);
  const live = pathsWith(/whatsappClient\(\w+, \{ allowed \}\)/);
  assert.deepEqual(
    clients.filter((path) => !looks.includes(path) && !live.includes(path)),
    [],
  );
});

test('every place that makes a client hands it the list', () => {
  const makes = files.filter(({ code }) => /\bnew \w*WhatsappClient\(/.test(code));
  const without = makes.filter(({ code }) => !code.includes('WhatsappClient(line, { allowed })'));
  assert.deepEqual(without.map(({ path }) => path).toSorted(), [
    // Passes on what its callers hand in: they are looked at in the next test.
    'whatsapp/client-factory.ts',
    // The live client reads the list itself, at each call.
    'whatsapp/shared/whatsapp-shared.module.ts',
  ]);
});

test('every caller of the one way to make a client hands the list in', () => {
  const calls = files
    .filter(({ path }) => path !== 'whatsapp/client-factory.ts')
    .flatMap(({ path, code }) =>
      [...code.matchAll(/\bwhatsappClient\([^;]*;/g)].map(([call]) => `${path}: ${call}`),
    );
  assert.ok(calls.length >= 3, 'the callers are not found');
  assert.deepEqual(calls.filter((call) => !/\{ allowed\b/.test(call)).toSorted(), [
    // Without a line it refuses every call.
    'whatsapp/sender/message.dispatch.ts: whatsappClient(null);',
    // Its type lets it read templates only.
    'whatsapp/templates/sync/template-numbers.service.ts: whatsappClient(env);',
  ]);
});
