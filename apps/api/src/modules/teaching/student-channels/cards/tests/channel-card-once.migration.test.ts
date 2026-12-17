import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Read as text: no database in unit tests; the cards e2e specs post through it in CI.
const raw = readFileSync(join(MIGRATIONS_DIR, '20261218000360_channel_card_once.sql'), 'utf8');
const sql = raw
  .split('\n')
  .filter((l) => !l.trim().startsWith('--'))
  .join('\n');

describe('migration 20261218000360: one card per chat and subject', () => {
  it('a unique partial index on the card rows only', () => {
    expect(sql).toContain('create unique index if not exists channel_messages_card_once_idx');
    expect(sql).toContain("where kind = 'card'");
  });

  it("keys a card on its chat, type and subject: request, resource, meeting, else lesson", () => {
    expect(sql).toContain("(card ->> 'type')");
    expect(sql).toContain(
      "coalesce(card ->> 'request_id', card ->> 'resource_id', card ->> 'meeting_id',",
    );
    expect(sql).toContain("card ->> 'lesson_id')");
  });

  it("a lesson room card once per run (its start), never null (nulls never collide)", () => {
    expect(sql).toContain("when card ->> 'type' in ('lesson_started', 'lesson_ended')");
    expect(sql).toContain("then card ->> 'starts_at' end, '')");
    expect(raw).toContain('MANUAL ROLLBACK');
  });
});
