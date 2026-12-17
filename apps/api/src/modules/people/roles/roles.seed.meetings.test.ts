import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR as MIGRATIONS } from '@/common/db/repo-paths.test-util';

const SQL = readFileSync(join(MIGRATIONS, '20261218000200_meeting_permission_keys.sql'), 'utf8');
const KEYS = ['meetings.instant', 'meetings.invite_staff', 'meetings.invite_students'];

describe('migration 20261218000200: the teacher meeting keys (docs/72 Part 7 item 8)', () => {
  it.each(KEYS)('seeds %s for the admin, teacher and sales system roles, idempotently', (key) => {
    const insert = new RegExp(
      `select r\\.id, '${key.replace('.', '\\.')}' from public\\.roles r where r\\.is_system ` +
        `and r\\.key in \\('admin', 'teacher', 'sales'\\)\\s+on conflict do nothing;`,
    );
    expect(SQL).toMatch(insert);
  });

  it('grants all three to every custom role holding meetings.write, so nobody loses access', () => {
    expect(SQL).toMatch(/join public\.roles r on r\.id = rp\.role_id and not r\.is_system/);
    for (const key of KEYS) expect(SQL).toContain(`('${key}')`);
    expect(SQL).toMatch(/where rp\.permission = 'meetings\.write'\s+on conflict do nothing;/);
  });
});
