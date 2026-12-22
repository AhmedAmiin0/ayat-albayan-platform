import { describe, expect, it } from 'vitest';
import { CLASSROOM_SETTINGS } from '../domains/teaching/classroom';

const FILES = import.meta.glob<string>(
  '../../../db/supabase/migrations/20261228000900_end_for_all_window.sql',
  { query: '?raw', import: 'default', eager: true },
);
const sql = Object.values(FILES)[0] ?? '';

describe('migration end_for_all_window', () => {
  it('seeds 10 minutes, as the registry default, and never overwrites a choice', () => {
    const def = CLASSROOM_SETTINGS.end_for_all_before_min;
    expect(def).toMatchObject({ default: 10, min: 0, max: 180, type: 'int' });
    expect(sql).toContain("values ('end_for_all_before_min', '10'::jsonb)");
    expect(sql).toContain('on conflict (key) do nothing');
  });

  it('is expand-only: a lock timeout, a manual rollback and no destructive statement', () => {
    expect(sql).toContain("set local lock_timeout = '5s'");
    expect(sql).toContain('MANUAL ROLLBACK');
    const code = sql.replace(/^--.*$/gm, '');
    expect(code).not.toMatch(/\b(drop|delete|update|alter|truncate)\b/i);
  });
});
