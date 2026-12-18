import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { findings } from '../check.mjs';

const DIR = new URL('../../../../../../packages/db/supabase/migrations/', import.meta.url);
const NEWEST_BEFORE_GUARD = '20261219000600_function_access.sql';

const refusals = (name) =>
  findings(readFileSync(new URL(name, DIR), 'utf8')).map((f) => `${name}:${f.line} ${f.kind}`);

test('of the migrations written before the guard it refuses only these', () => {
  const names = readdirSync(DIR).filter((name) => name.endsWith('.sql')).sort();
  const before = names.filter((name) => name <= NEWEST_BEFORE_GUARD);
  assert.ok(before.length > 300);
  assert.deepEqual(before.flatMap(refusals), [
    '20261001000040_job_applicant_pipeline.sql:5 rename',
    '20261005000204_expenses_v2.sql:31 retype',
    '20261005000204_expenses_v2.sql:34 drop type',
    '20261006000273_assistant_statements.sql:224 drop function',
    '20261023000630_config_expand.sql:141 drop function',
    '20261117090300_channel_media.sql:95 drop function',
  ]);
});
