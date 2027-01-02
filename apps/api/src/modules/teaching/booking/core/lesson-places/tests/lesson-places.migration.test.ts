import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const DIR = join(__dirname, '../../../../../../../../../packages/db/supabase/migrations');

// An ordinary cancel asks course_tie: a gateway that kept its old list of functions refuses it.
it('the last of the three migrations tells the gateway to read the functions again', () => {
  const sql = readFileSync(join(DIR, '20261230000120_shared_course_kept.sql'), 'utf8');
  expect(sql.trimEnd().endsWith("notify pgrst, 'reload schema';")).toBe(true);
});
