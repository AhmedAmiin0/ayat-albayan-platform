import { aNote } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import {
  withDays,
  type LogItem,
} from '@/features/messaging/inbox/messages/lib/day-groups/day-groups';
import { message } from '@/features/messaging/inbox/testing/inbox-fixture';

const NOW = new Date(2026, 9, 5, 15, 0);
const at = (day: number, hour: number) => new Date(2026, 9, day, hour, 0).toISOString();
const note = (id: string, created_at: string) => ({ ...aNote().build(), id, created_at });

const keyOf = (i: LogItem): string => {
  if (i.kind === 'message') return i.message.id;
  if (i.kind === 'note') return `note:${i.note.id}`;
  return i.kind;
};

describe('internal notes in the chat log (docs/77-crm-inbox-plan Task 6)', () => {
  it('merge by time among the messages, under each day', () => {
    const messages = [
      message({ id: 'a', created_at: at(4, 9) }),
      message({ id: 'b', created_at: at(5, 11) }),
    ];
    const items = withDays(messages, NOW, {
      notes: [note('n1', at(5, 10)), note('n2', at(5, 12))],
      from: null,
    });
    expect(items.map(keyOf)).toEqual(['day', 'a', 'day', 'note:n1', 'b', 'note:n2']);
  });

  it('a note before the oldest loaded message waits for that page; a tie goes after the message', () => {
    const messages = [message({ id: 'a', created_at: at(5, 9) })];
    const notes = [note('old', at(3, 9)), note('same', at(5, 9))];
    const items = withDays(messages, NOW, { notes, from: at(5, 9) });
    expect(items.map(keyOf)).toEqual(['day', 'a', 'note:same']);
  });

  it('no notes: the log is as before', () => {
    const messages = [message({ id: 'a', created_at: at(5, 9) })];
    expect(withDays(messages, NOW, { from: null }).map(keyOf)).toEqual(['day', 'a']);
    expect(withDays(messages, NOW).map(keyOf)).toEqual(['day', 'a']);
  });
});
