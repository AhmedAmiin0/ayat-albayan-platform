import { describe, expect, it } from 'vitest';
import { migration } from '@/common/db/migration-text.test-util';

// Migrations 20261229000100 and 110 read as text; the rows and policies run on a real database in
// e2e/tests/messaging/crm-contacts*.sql.spec.ts.
const tables = migration('20261229000100_contact_tables.sql');
const imports = migration('20261229000110_contact_imports.sql');

const NEW = [
  'tags',
  'contact_tags',
  'custom_fields',
  'contact_field_values',
  'contact_views',
  'contact_merges',
  'contact_handles',
];

describe('migration 20261229000100: tags, fields, views, merges and handles', () => {
  it('creates every table idempotently with RLS on and no write grant', () => {
    for (const t of NEW) {
      expect(tables.sql).toContain(`create table if not exists public.${t} (`);
      expect(tables.sql).toContain(`alter table public.${t} enable row level security;`);
    }
    expect(tables.flat).toContain('revoke insert, update, delete, truncate, references, trigger');
  });

  it('keeps a tag and a field name unique ignoring case and surrounding spaces', () => {
    expect(tables.flat).toContain('tags_name_key on public.tags (lower(btrim(name)))');
    expect(tables.flat).toContain(
      'custom_fields_name_key on public.custom_fields (lower(btrim(name)))',
    );
  });

  it('stores a handle without @ and lower case, apart from identities', () => {
    expect(tables.sql).toContain("handle = lower(handle) and handle !~ '^@'");
    expect(tables.sql).toContain("check (channel in ('instagram', 'messenger'))");
    expect(tables.sql).not.toMatch(/insert into public\.contact_identities/);
  });

  it('colours a tag with one of the six avatar tones', () => {
    expect(tables.sql).toContain('color smallint not null default 0 check (color between 0 and 5)');
  });

  it('archives instead of deleting', () => {
    expect(tables.sql.match(/archived_at timestamptz,/g)).toHaveLength(2);
  });

  it('indexes every filter the list reads by', () => {
    for (const index of [
      'contacts_search_trgm_idx on public.contacts using gin (search_text',
      'contact_tags_tag_idx on public.contact_tags (tag_id, contact_id)',
      'contact_field_values_filter_idx on public.contact_field_values (field_id, value)',
      'contact_handles_trgm_idx on public.contact_handles using gin (handle',
      'contact_handles_contact_idx on public.contact_handles (contact_id)',
      'contact_merges_kept_idx on public.contact_merges (kept_id)',
      'contacts_live_idx on public.contacts (id) where emptied_at is null',
    ])
      expect(tables.flat).toContain(`create index if not exists ${index}`);
  });

  it('marks emptied contacts and folds names for the search', () => {
    expect(tables.sql).toContain('add column if not exists emptied_at timestamptz,');
    expect(tables.flat).toContain(
      "generated always as (public.search_fold(coalesce(display_name, ''))) stored",
    );
  });

  it('reads mirror contacts; a view only by its owner', () => {
    expect(tables.flat).toContain('using (contact_id in (select c.id from public.contacts c))');
    expect(tables.flat).toContain('using (owner_id = (select auth.uid()))');
  });
});

describe('migration 20261229000110: imports', () => {
  it('keys a row by import and row number, so a retry adds nothing twice', () => {
    expect(imports.sql).toContain('primary key (import_id, row_no)');
    expect(imports.sql).toContain('check (row_count between 0 and 5000)');
  });

  it('lets only the admin read imports and rows directly; the API checks contacts.import', () => {
    expect(imports.flat).toContain(
      'contact_imports for select to authenticated using ((select public.is_admin()))',
    );
    expect(imports.flat).toContain(
      'contact_import_rows for select to authenticated using ((select public.is_admin()))',
    );
    expect(imports.sql).not.toContain('create or replace function public.crm_contacts_may_import');
  });

  it('never stores the raw file', () => {
    expect(imports.sql).not.toMatch(/\bbytea\b|storage\.objects/);
  });
});
