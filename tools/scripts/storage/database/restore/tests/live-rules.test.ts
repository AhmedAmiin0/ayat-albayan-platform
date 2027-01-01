import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const ROOT = new URL('../../../../../../', import.meta.url);
const MIGRATIONS = new URL('packages/db/supabase/migrations/', ROOT);

const installs = readdirSync(MIGRATIONS).flatMap((file) =>
  [...readFileSync(new URL(file, MIGRATIONS), 'utf8').matchAll(/^select (public\.\w+_install\(\));/gm)].map(
    ([, call = '']) => call,
  ),
);

test('the runbook puts back every rule of the live messages that a migration installs', () => {
  const runbook = readFileSync(new URL('docs/backups.md', ROOT), 'utf8');
  const again = runbook.split('\n').find((line) => line.includes("-c 'select public.inbox_live_install()"));
  assert.ok(installs.includes('public.staff_live_install()'));
  for (const call of installs) assert.ok(again?.includes(call), `${call} is not in step 7`);
});
