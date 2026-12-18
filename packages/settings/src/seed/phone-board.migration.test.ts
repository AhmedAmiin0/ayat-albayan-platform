import { describe, expect, it } from 'vitest';
import { CLASSROOM_SETTINGS } from '../domains/teaching/classroom';

const FILES = import.meta.glob<string>(
  '../../../db/supabase/migrations/20261223000300_classroom_phone_board.sql',
  { query: '?raw', import: 'default', eager: true },
);
const sql = Object.values(FILES)[0] ?? '';

describe('migration classroom_phone_board', () => {
  it('seeds the switch off, as the registry default, and never overwrites a choice', () => {
    const def = CLASSROOM_SETTINGS.classroom_phone_board_enabled;
    expect(def).toMatchObject({ default: false, public: true });
    expect(sql).toContain("values ('classroom_phone_board_enabled', 'false'::jsonb)");
    expect(sql).toContain('on conflict (key) do nothing');
  });

  it('is expand-only: a lock timeout, a manual rollback and no destructive statement', () => {
    expect(sql).toContain("set local lock_timeout = '5s'");
    expect(sql).toContain('MANUAL ROLLBACK');
    const code = sql.replace(/^--.*$/gm, '');
    expect(code).not.toMatch(/\b(drop|delete|update|alter|truncate)\b/i);
  });
});
