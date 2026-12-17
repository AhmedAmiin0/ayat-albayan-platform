import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

const sql = readFileSync(
  join(MIGRATIONS_DIR, '20261218000390_portal_invitation_lookup_idx.sql'),
  'utf8',
);

describe('migration 20261218000390: the student invitation index', () => {
  it('indexes the lookup the family meeting join filters on', () => {
    expect(sql).toContain('create index if not exists meeting_invitees_student_idx');
    expect(sql).toContain('on public.meeting_invitees (meeting_id, student_id)');
    expect(sql).toContain('where student_id is not null');
    expect(sql).toContain('MANUAL ROLLBACK');
  });
});
