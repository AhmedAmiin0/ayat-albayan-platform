import { expect, it } from 'vitest';
import { migration } from '@/common/db/migration-text.test-util';
import { describeMigrationRules } from '@/common/db/migration-rules.test-util';
import { PIPELINE_MIGRATIONS } from './pipeline-migrations.test-util';

describeMigrationRules(PIPELINE_MIGRATIONS);

// A gateway that kept its old list of functions answers 404 to the new ones.
it('the last migration tells the gateway to read the functions again', () => {
  const { sql } = migration(PIPELINE_MIGRATIONS.at(-1) ?? '');
  expect(sql.trimEnd().endsWith("notify pgrst, 'reload schema';")).toBe(true);
});
