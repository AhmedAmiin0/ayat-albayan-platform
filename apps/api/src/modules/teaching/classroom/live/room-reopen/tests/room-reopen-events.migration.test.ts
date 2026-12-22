import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Read as text: no database in unit tests; e2e lesson-room-reopen.sql.spec.ts runs the triggers.
const strip = (s: string) =>
  s
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n');
const raw = readFileSync(
  join(MIGRATIONS_DIR, '20261229000110_lesson_room_reopen_events.sql'),
  'utf8',
);
const sql = strip(raw);

describe('migration 20261229000110: lesson room reopen events', () => {
  it('gives each end its own id: the room_ended_at instant joins kind, lesson and start', () => {
    expect(sql).toContain(
      "public.lesson_room_end_event_id('lesson_room.ended', new.id, new.starts_at, new.room_ended_at));",
    );
    expect(sql).toContain("|| ':' || extract(epoch from p_ended_at)::text);");
  });

  it('enqueues reopened when the end is cleared and the start stays: never for a move', () => {
    expect(sql).toContain('after update of room_ended_at on public.lessons');
    expect(sql).toContain('when (old.room_ended_at is not null and new.room_ended_at is null');
    expect(sql).toContain('and old.starts_at = new.starts_at)');
    expect(sql).toContain("'lesson_room.reopened', new.id, new.starts_at, old.room_ended_at));");
  });

  it('payloads carry ids only, functions are closed to clients, and it is re-runnable', () => {
    expect(sql.match(/jsonb_build_object\('lesson_id', new\.id\)/g)).toHaveLength(2);
    expect(sql.match(/revoke execute on function/g)).toHaveLength(3);
    expect(sql.match(/security definer set search_path = ''/g)).toHaveLength(2);
    expect(sql.match(/create or replace function/g)).toHaveLength(3);
    expect(sql).toContain('drop trigger if exists lessons_room_reopened on public.lessons;');
    expect(sql).not.toMatch(/\b(grant|alter table|policy)\b/i);
    expect(raw).toContain('MANUAL ROLLBACK');
  });
});
