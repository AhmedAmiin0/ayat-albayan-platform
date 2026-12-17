import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261217000100 (docs/71 part 1) read as text: no database in unit tests.
const sql = readFileSync(join(MIGRATIONS_DIR, '20261217000100_wa_meta_apps.sql'), 'utf8');
const code = sql.replace(/--.*$/gm, '');

const FUNCTIONS = [
  'wa_meta_app_secret_name_ok(text)',
  'wa_meta_app_secret_vault_name(uuid, text)',
  'wa_meta_app_secret_set(uuid, text, text)',
  'wa_meta_app_secret_clear(uuid, text)',
  'wa_meta_app_secret_status()',
  'wa_meta_app_secret_read(uuid[])',
  'wa_number_access_tokens(uuid[])',
  'wa_meta_app_delete(uuid)',
];

describe('migration 20261217000100: wa_meta_apps', () => {
  it('checks the label, the ids like wa_numbers and the vNN.N version', () => {
    expect(code).toContain('check (char_length(btrim(label)) between 1 and 60)');
    expect(code).toContain("app_id text not null check (app_id ~ '^[A-Za-z0-9_-]{1,64}$')");
    expect(code).toContain("business_id text check (business_id ~ '^[A-Za-z0-9_-]{1,64}$')");
    expect(code).toContain("check (api_version ~ '^v[0-9]{2}\\.[0-9]$')");
    expect(code).toContain('updated_by uuid references auth.users (id) on delete set null');
    expect(code).toContain('execute function public.set_updated_at()');
  });

  it('RLS: admin read only; anon and authenticated cannot write', () => {
    expect(code).toContain('alter table public.wa_meta_apps enable row level security');
    expect(code).toContain('using (public.is_admin())');
    expect(code).toContain('revoke all on public.wa_meta_apps from anon');
    expect(code).toMatch(
      /revoke insert, update, delete, truncate, references, trigger on public\.wa_meta_apps\s+from authenticated/,
    );
  });

  it('a number links with on delete restrict, indexed', () => {
    expect(code).toMatch(
      /add column if not exists meta_app_id uuid\s+references public\.wa_meta_apps \(id\) on delete restrict/,
    );
    expect(code).toContain('create index if not exists wa_numbers_meta_app_id_idx');
  });

  it('every function is security definer with an empty search_path, service role only', () => {
    expect(code.match(/set search_path = ''/g)).toHaveLength(FUNCTIONS.length);
    for (const f of FUNCTIONS) expect(code).toContain(`'${f}'`);
    expect(code).toContain('revoke execute on function public.%s from public, anon, authenticated');
    expect(code).toContain('grant execute on function public.%s to service_role');
  });

  it('Vault names are wa_meta_app:<id>:<name>; the delete removes the three with the row', () => {
    expect(code).toContain("'wa_meta_app:' || p_id::text || ':' || p_name");
    expect(code).toContain(
      "select p_name = any (array['app_secret', 'verify_token', 'access_token'])",
    );
    for (const name of ['app_secret', 'verify_token', 'access_token']) {
      expect(code).toContain(`'wa_meta_app:' || p_id::text || ':${name}'`);
    }
    expect(code).toMatch(/delete from public\.wa_meta_apps where id = p_id;[\s\S]*return false;/);
  });

  it('expand only: no app row, no link, no secret copied, no sending switch, nothing dropped', () => {
    expect(code).not.toMatch(/insert into public\.wa_meta_apps|update public\.wa_numbers/);
    expect(code).not.toMatch(/messaging_enabled|auto_messages_enabled|comms_source/);
    expect(code).not.toMatch(/drop table|drop column|alter type/);
  });
});
