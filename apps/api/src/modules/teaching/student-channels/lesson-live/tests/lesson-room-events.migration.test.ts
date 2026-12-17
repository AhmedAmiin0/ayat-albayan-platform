import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Read as text: no database in unit tests; the e2e banner spec runs the triggers in CI.
const strip = (s: string) => s.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
const raw = readFileSync(join(MIGRATIONS_DIR, '20261218000250_lesson_room_events.sql'), 'utf8');
const sql = strip(raw);

describe('migration 20261218000250: lesson room events', () => {
  it('enqueues started on a teacher identity entering, once per run of the lesson', () => {
    expect(sql).toContain('after insert or update of entered_at on public.classroom_participants');
    expect(sql).toContain("when (new.role = 'teacher' and new.entered_at is not null)");
    expect(sql).toContain(
      "public.lesson_room_event_id('lesson_room.started', new.lesson_id, l.starts_at))",
    );
    expect(sql).toContain('from public.lessons l where l.id = new.lesson_id;');
  });

  it('enqueues ended when the room is ended for everyone, once per run of the lesson', () => {
    expect(sql).toContain('after update of room_ended_at on public.lessons');
    expect(sql).toContain('when (old.room_ended_at is null and new.room_ended_at is not null)');
    expect(sql).toContain("public.lesson_room_event_id('lesson_room.ended', new.id, new.starts_at)");
  });

  it('derives the event id from kind, lesson and start: a moved lesson runs again', () => {
    expect(sql).toContain('p_kind text, p_lesson_id uuid, p_starts_at timestamptz) returns uuid');
    expect(sql).toContain(
      "p_kind || ':' || p_lesson_id::text || ':' || extract(epoch from p_starts_at)::text);",
    );
    expect(sql).not.toContain("p_lesson_id::text);");
  });

  it('shapes derived ids as RFC 4122 version 5 uuids, which the API event schema accepts', () => {
    expect(sql).toContain('create or replace function public.domain_event_id(p_key text)');
    expect(sql).toContain("overlay(h placing '5' from 13 for 1)");
    expect(sql).toContain("& 63) | 128)");
    expect(sql).not.toMatch(/md5\([^)]*\)::uuid/);
  });

  it('payloads carry ids only, functions are closed to clients, and it is re-runnable', () => {
    expect(sql.match(/jsonb_build_object\('lesson_id', [a-z_.]+\)/g)).toHaveLength(2);
    expect(sql.match(/revoke execute on function/g)).toHaveLength(4);
    expect(sql.match(/drop trigger if exists/g)).toHaveLength(2);
    expect(sql.match(/set search_path = ''/g)).toHaveLength(4);
    expect(raw).toContain('MANUAL ROLLBACK');
  });
});
