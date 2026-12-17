import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Read as text: no database in unit tests; CI's e2e job applies it to a real stack.
const sql = readFileSync(migrationPath('20261219000600_function_access.sql'), 'utf8');
const code = sql
  .split('\n')
  .filter((line) => !line.trim().startsWith('--'))
  .join('\n')
  .replace(/\s+/g, ' ')
  .trim();
const hook = readFileSync(migrationPath('20261005000220_roles_permissions.sql'), 'utf8');

const HELPERS = [
  'auth_role()',
  'is_admin()',
  'is_my_assisted_lesson(uuid)',
  'is_my_lesson(uuid)',
  'is_my_report(uuid)',
  'is_my_report_pdf(text)',
  'my_assisted_student_ids()',
  'my_teacher_id()',
  'payments_assistant_commission()',
  'report_of_path(text)',
  'students_brought_guard()',
  'subscriptions_assistant_commission()',
];

describe('migration 20261219000600: pin search paths, close helpers to signed-out callers', () => {
  it('pins an empty search path on the functions whose bodies name every table', () => {
    expect(code).toContain("alter function public.set_updated_at() set search_path = '';");
    expect(code).toContain(
      "alter function public.custom_access_token_hook(jsonb) set search_path = '';",
    );
    expect(hook).toContain('from public.profiles p');
    expect(hook).toContain('left join public.roles r');
  });

  it('pins the production-only import functions only where they exist', () => {
    expect(code).toContain(
      "if to_regprocedure('wa_import.wamid(text, boolean, text)') is not null",
    );
    expect(code).toContain(
      "execute 'alter function wa_import.wamid(text, boolean, text) set search_path = ''''';",
    );
    expect(code).toContain("if to_regprocedure('wa_import.ingest(jsonb)') is not null");
    expect(code).toContain(
      "execute 'alter function wa_import.ingest(jsonb) set search_path = public, pg_temp';",
    );
  });

  it('takes execute from signed-out callers and keeps it for signed-in ones', () => {
    for (const fn of HELPERS) {
      expect(code).toContain(`revoke execute on function public.${fn} from public, anon;`);
      expect(code).toContain(
        `grant execute on function public.${fn} to authenticated, service_role;`,
      );
    }
    expect(code).not.toMatch(/revoke[^;]*\bauthenticated\b/);
  });

  it('changes no table, drops nothing and keeps a manual rollback', () => {
    expect(code).not.toMatch(/\b(drop|create|insert|update|delete|truncate)\b/i);
    expect(code).not.toMatch(/alter table/i);
    expect(sql).toContain('MANUAL ROLLBACK');
    expect(sql).toContain('alter function public.set_updated_at() reset search_path;');
  });
});
