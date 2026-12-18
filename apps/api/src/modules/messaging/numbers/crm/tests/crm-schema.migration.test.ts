import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20261222000100 (docs/77 §4) read as text; the rows and the policies run on a real
// database in e2e/tests/messaging/crm-conversations*.sql.spec.ts.
const raw = readFileSync(migrationPath('20261222000100_crm_conversations.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');

describe('migration 20261222000100: conversations, contacts and identities (expand only)', () => {
  it('has a lock timeout and a manual rollback, and drops or renames nothing', () => {
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(raw).toContain('MANUAL ROLLBACK');
    expect(sql).not.toMatch(/\b(drop (table|column|view)|rename)\b/);
    expect(sql).not.toMatch(/\bdelete from\b|\btruncate (table )?public/);
  });

  it('declares both enums with exactly the docs/77 values, idempotently', () => {
    expect(sql).toContain(
      "create type public.conversation_channel as enum ('whatsapp', 'instagram', 'messenger');",
    );
    expect(sql).toContain(
      "create type public.conversation_status as enum ('open', 'pending', 'snoozed', 'closed');",
    );
    expect(sql.match(/exception when duplicate_object then null;/g)).toHaveLength(3);
  });

  it('keys conversations and identities by (channel, external_id)', () => {
    expect(sql).toContain(
      'constraint conversations_channel_external_key unique (channel, external_id)',
    );
    expect(sql).toContain(
      'constraint contact_identities_channel_external_key unique (channel, external_id)',
    );
    expect(sql).toContain("status public.conversation_status not null default 'open'");
    expect(sql).toContain('assignee_id uuid references public.profiles (id) on delete set null');
  });

  it('a contact holds each link at most once, and may hold several kinds at once', () => {
    for (const link of ['lead', 'guardian', 'teacher']) {
      expect(sql).toContain(`create unique index if not exists contacts_${link}_key`);
      expect(sql).toContain(`where ${link}_id is not null;`);
    }
    expect(sql).not.toMatch(/num_nonnulls|at most one/);
  });

  it('adds nullable messages.conversation_id with its index, validated apart', () => {
    expect(sql).toContain(
      'alter table public.messages add column if not exists conversation_id uuid;',
    );
    expect(sql).toMatch(/references public\.conversations \(id\) on delete set null not valid/);
    expect(sql).toContain(
      'alter table public.messages validate constraint messages_conversation_fk;',
    );
    expect(sql).toContain('create index if not exists messages_conversation_idx');
  });

  it('turns wa_numbers into the channel-account table', () => {
    expect(sql).toContain(
      "add column if not exists channel public.conversation_channel not null default 'whatsapp'",
    );
    for (const col of ['page_id', 'ig_user_id'])
      expect(sql).toContain(`${col} text check (${col} ~ '^[A-Za-z0-9_-]{1,64}$')`);
    expect(sql).toContain('create index if not exists wa_numbers_channel_enabled_idx');
  });

  it('RLS: admin and sales read, nobody signed in writes, signed-out callers get nothing', () => {
    for (const t of ['contacts', 'contact_identities', 'conversations']) {
      expect(sql).toContain(`alter table public.${t} enable row level security;`);
      expect(sql).toMatch(new RegExp(`create policy ${t}_admin_read on public\\.${t} for select`));
      expect(sql).toMatch(new RegExp(`create policy ${t}_sales_read on public\\.${t} for select`));
    }
    expect(sql.match(/public\.my_sales_phones\(\)/g)).toHaveLength(3);
    expect(sql).not.toMatch(/create policy \w*teacher/);
    expect(sql).toContain('revoke insert, update, delete, truncate, references, trigger');
    expect(sql).not.toMatch(/for (insert|update|delete|all) to authenticated/);
  });
});
