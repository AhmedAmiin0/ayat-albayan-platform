// Step «Get the lock of the restore test»: what the file of the job `restore` may hold. A lock that
// age refuses would stop the dump, and one of a stranger would open the copy for him.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anAgeKey, NO_AGE } from '../testing/age.ts';
import { OLD_KIND } from '../testing/public-key.ts';
import { TELLTALE } from '../testing/secrets.ts';
import { assertWithout, GH, KEY, lock } from '../testing/test-lock-trial.ts';

test('the file cannot be fetched, or holds nothing', () => {
  const fails = GH.replace(/"run download 77 "\*\).*;;/, '"run download 77 "*) exit 1 ;;');
  assertWithout(lock({}, { gh: fails }), /could not be fetched/);
  const empty = GH.replace('cp key.txt "$folder/recipient.txt"', ':');
  assertWithout(lock({}, { gh: empty }), /no public key/);
});

test('anything but one public key is refused', () => {
  const odd = [
    '',
    '\n',
    KEY,
    `${KEY}\n\n`,
    `${KEY}\n${KEY}\n`,
    `\n${KEY}\n`,
    `${KEY} \n`,
    `${KEY}q\n`,
    `${KEY.slice(0, -1)}\n`,
    `${KEY.toUpperCase()}\n`,
    `${KEY.slice(0, -1)}é\n`,
    `${KEY.slice(0, -2)}é\n`,
    // One such lock beside the owner's, and age would lock nothing at all.
    `${OLD_KIND}\n`,
    `${KEY.slice(0, -1)}b\n`,
    `AGE-SECRET-KEY-PQ-1${'Q'.repeat(58)}\n`,
    // A second line of the right length would set an output of the step.
    `${`${KEY.slice(0, 40)}\nname=x`.padEnd(KEY.length, 'q')}\n`,
    'ssh-ed25519 AAAA\n',
  ];
  for (const text of odd) assertWithout(lock({ 'key.txt': text }), /no public key/);
});

test('a key that age itself refuses would stop the dump: it is refused here', () => {
  const run = lock({}, { age: TELLTALE });
  assertWithout(run, /no public key/);
  assert.deepEqual(
    run.calls.filter((call) => call.startsWith('age ')),
    [`age -r ${KEY}`],
  );
});

test('the real age takes its own key, and not one with a typing error', { skip: NO_AGE }, () => {
  const { recipient } = anAgeKey();
  const real = { age: 'exec "$(PATH="${PATH#*:}" command -v age)" "$@"' };
  assert.deepEqual(lock({ 'key.txt': `${recipient}\n` }, real).outputs, { recipient });
  const typo = recipient.replace(/.$/, (sign) => (sign === 'q' ? 'p' : 'q'));
  assertWithout(lock({ 'key.txt': `${typo}\n` }, real), /no public key/);
});
