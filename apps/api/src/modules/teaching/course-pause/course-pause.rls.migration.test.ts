import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from '@/common/db/repo-paths.test-util';

// A salesperson reads only her own students' pauses, as the lessons and payments policies scope
// her; no database runs in unit tests, so this pins the migration's shape.
const dir = join(REPO_ROOT, 'packages/db/supabase/migrations');
const sql = readFileSync(join(dir, '20261229000500_course_pauses_sales_scope.sql'), 'utf8');
const policyOf = (name: string): string => {
  const start = sql.indexOf(`create policy ${name} `);
  return start < 0 ? '' : sql.slice(start, sql.indexOf(';', start));
};

describe('migration 20261229000500: course pauses follow the sales scope', () => {
  it('course_pauses_sales_read: the sales base role and one of her students', () => {
    const policy = policyOf('course_pauses_sales_read');
    expect(policy).toContain('on public.course_pauses for select to authenticated');
    expect(policy).toContain("(select public.auth_role()) = 'sales'");
    expect(policy).toContain('student_id in (select public.my_sales_student_ids())');
  });

  it('course_pause_lessons_sales_read: through a pause of one of her students', () => {
    const policy = policyOf('course_pause_lessons_sales_read');
    expect(policy).toContain('on public.course_pause_lessons for select to authenticated');
    expect(policy).toContain("(select public.auth_role()) = 'sales'");
    expect(policy).toContain('p.student_id in (select public.my_sales_student_ids())');
  });

  it('replaces only the two sales policies: no write, no row change', () => {
    expect(sql.match(/drop policy if exists \w+/g)).toEqual([
      'drop policy if exists course_pauses_sales_read',
      'drop policy if exists course_pause_lessons_sales_read',
    ]);
    expect(sql).not.toMatch(/\b(insert|update|delete)\b/i);
  });
});
