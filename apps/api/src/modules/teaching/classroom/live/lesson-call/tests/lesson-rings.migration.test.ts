import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261226000110 (docs/79 §2, §5). No database runs in unit tests: this pins its shape;
// e2e/tests/teaching/lesson-rings.sql.spec.ts runs it (the cap race, the event, RLS).
const sql = readFileSync(join(MIGRATIONS_DIR, '20261226000110_lesson_rings.sql'), 'utf8');
const code = sql
  .split('\n')
  .filter((l) => !l.trimStart().startsWith('--'))
  .join('\n');
const flat = code.replace(/\s+/g, ' ');

describe('migration 20261226000110: lesson_rings', () => {
  it('runs under a lock timeout and says how to roll back', () => {
    expect(code).toContain("set local lock_timeout = '5s';");
    expect(sql).toContain('MANUAL ROLLBACK');
  });

  it('caps the day in the key: seq 1..5 and one row per (student, direction, day, seq)', () => {
    expect(flat).toContain('seq smallint not null check (seq between 1 and 5)');
    expect(flat).toContain(
      'constraint lesson_rings_day_seq_key unique (student_id, direction, academy_day, seq)',
    );
  });

  it('names the two directions and the five states, ringing by default', () => {
    expect(flat).toContain("check (direction in ('to_student', 'to_teacher'))");
    expect(flat).toContain(
      "state text not null default 'ringing' check (state in ('ringing', " +
        "'answered', 'declined', 'missed', 'cancelled'))",
    );
    expect(flat).toContain("check ((state = 'ringing') = (ended_at is null))");
  });

  it('stores only the token hash and keeps the student on the lesson', () => {
    expect(flat).toContain(
      "decline_token_hash text not null check (decline_token_hash ~ '^[0-9a-f]{64}$')",
    );
    expect(flat).toContain(
      'foreign key (lesson_id, student_id) references public.lesson_students (lesson_id, student_id)',
    );
  });

  it('indexes the hooks and the missed job', () => {
    expect(flat).toContain('on public.lesson_rings (lesson_id, state)');
    expect(flat).toContain("on public.lesson_rings (ends_at) where state = 'ringing'");
    expect(flat).toContain('on public.lesson_rings (caller_profile_id)');
  });

  it('is the service role’s alone: RLS on, no client grant', () => {
    expect(flat).toContain('alter table public.lesson_rings enable row level security;');
    expect(flat).toContain('revoke all on public.lesson_rings from anon, authenticated;');
    expect(flat).not.toMatch(/create policy/);
  });

  it('enqueues lesson_ring.updated on the insert and every state change, keyed per state', () => {
    expect(flat).toContain(
      "perform public.enqueue_domain_event('lesson_ring.updated', " +
        "jsonb_build_object('ring_id', new.id, 'lesson_id', new.lesson_id), " +
        "md5('lesson_ring.updated:' || new.id::text || ':' || new.state)::uuid);",
    );
    expect(flat).toContain('after insert or update of state on public.lesson_rings');
  });

  it('adds the two device capability flags, false by default', () => {
    expect(flat).toContain('add column if not exists call_screen boolean not null default false');
    expect(flat).toContain(
      'add column if not exists full_screen_ok boolean not null default false',
    );
  });
});
