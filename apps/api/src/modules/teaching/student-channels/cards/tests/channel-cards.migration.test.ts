import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CHANNEL_MESSAGE_KINDS, CHANNEL_MESSAGE_SENDERS } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

const strip = (s: string) =>
  s
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n');
const sql = strip(readFileSync(join(MIGRATIONS_DIR, '20261218000210_channel_cards.sql'), 'utf8'));
const quoted = (list: string) => [...list.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);

describe('migration 20261218000210: the chat cards match the shared lists', () => {
  it('the kind check lists every shared kind, the card too', () => {
    expect(quoted(/check \(kind in \(([^)]*)\)/.exec(sql)?.[1] ?? '')).toEqual([
      ...CHANNEL_MESSAGE_KINDS,
    ]);
  });

  it('the sender check lists every shared sender, the system too', () => {
    const roles = /check \(sender_role in \(([^)]*)\)/.exec(sql)?.[1] ?? '';
    expect(quoted(roles)).toEqual([...CHANNEL_MESSAGE_SENDERS]);
  });

  it('the saved media tabs read by kind on their own partial index', () => {
    expect(sql).toContain('on public.channel_messages (channel_id, kind, created_at desc)');
    expect(sql).toContain('where deleted_at is null');
  });
});
