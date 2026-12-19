import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20261227000100 (docs/77-crm-inbox-plan Task 2) read as text; the rows and the policies
// run on a real database in e2e/tests/messaging/crm-inbox*.sql.spec.ts.
const raw = readFileSync(migrationPath('20261227000100_inbox_tables.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');
const flat = sql.replace(/\s+/g, ' ');

describe('migration 20261227000100: inbox tables and columns (expand only)', () => {
  it('has a lock timeout and a manual rollback, and drops or deletes nothing', () => {
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(raw).toContain('MANUAL ROLLBACK');
    expect(sql).not.toMatch(/\b(drop (table|column|view|type)|rename)\b/);
    expect(sql).not.toMatch(/\bdelete from\b|\btruncate (table )?public/);
  });

  it('creates the notes and reads tables idempotently, keyed as the plan says', () => {
    expect(sql).toContain('create table if not exists public.conversation_notes (');
    expect(sql).toContain('check (char_length(body) between 1 and 4000)');
    expect(sql).toContain("mentions uuid[] not null default '{}'");
    expect(sql).toContain('create table if not exists public.conversation_reads (');
    expect(sql).toContain('primary key (profile_id, conversation_id)');
  });

  it('adds the nullable or defaulted columns and the mention kind', () => {
    expect(sql).toContain('add column if not exists assigned_at timestamptz;');
    expect(sql).toContain(
      'add column if not exists inbox_available boolean not null default true;',
    );
    expect(flat).toContain(
      'add column if not exists viewing_id uuid references public.conversations',
    );
    expect(sql).toContain("alter type public.push_kind add value if not exists 'inbox_mention';");
  });

  it('has an index for every filter the inbox reads by', () => {
    for (const index of [
      'conversation_notes_conversation_idx on public.conversation_notes (conversation_id, created_at)',
      'conversation_reads_conversation_idx on public.conversation_reads (conversation_id)',
      'conversations_status_assignee_idx on public.conversations (status, assignee_id)',
      'conversations_assignee_assigned_idx on public.conversations (assignee_id, assigned_at)',
      'conversations_snoozed_idx on public.conversations (snoozed_until)',
      'profile_presence_viewing_idx on public.profile_presence (viewing_id)',
      'profiles_inbox_team_idx on public.profiles (role)',
      'messages_conversation_inbound_idx on public.messages (conversation_id, created_at)',
      'thread_summaries_page_idx on public.thread_summaries (last_message_at desc, phone_e164 desc)',
      'conversations_auto_assign_idx on public.conversations (contact_id)',
    ])
      expect(flat).toContain(`create index if not exists ${index}`);
    expect(sql).toContain("where status = 'snoozed'");
    expect(flat).toContain(
      "where status = 'pending' and assignee_id is null and channel = 'whatsapp'",
    );
  });

  it('RLS mirrors messages: admin and sales read, a profile its own reads, nobody writes', () => {
    for (const t of ['conversation_notes', 'conversation_reads']) {
      expect(sql).toContain(`alter table public.${t} enable row level security;`);
      expect(sql).toMatch(new RegExp(`create policy ${t}_admin_read on public\\.${t} for select`));
      expect(sql).toMatch(new RegExp(`create policy ${t}_sales_read on public\\.${t} for select`));
    }
    expect(sql).toContain('create policy conversation_reads_own_read on public.conversation_reads');
    expect(sql.match(/public\.my_sales_phones\(\)/g)).toHaveLength(2);
    expect(sql).not.toMatch(/create policy \w*teacher/);
    expect(sql).toContain(
      'revoke all on public.conversation_notes, public.conversation_reads from anon;',
    );
    expect(sql).toContain('revoke insert, update, delete, truncate, references, trigger');
    expect(sql).not.toMatch(/for (insert|update|delete|all) to authenticated/);
    expect(sql).not.toMatch(/grant (insert|update|delete|all)[^;]* to authenticated/);
  });
});
