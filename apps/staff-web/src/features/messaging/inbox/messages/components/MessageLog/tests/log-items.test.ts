import type { CallView } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { message } from '@/features/messaging/inbox/testing/inbox-fixture';
import {
  itemKey,
  logItems,
  logStamps,
  unseenCount,
  waitsForTemplate,
} from '@/features/messaging/inbox/messages/components/MessageLog/log-items';

const call = (id: string, started_at: string): CallView => ({
  id,
  phone_e164: '+966501234567',
  direction: 'outbound',
  status: 'ended',
  end_reason: 'completed',
  display_name: null,
  staff_id: 'u1',
  started_at,
  answered_at: null,
  ended_at: null,
  duration_seconds: 10,
});

const NOW = new Date('2026-10-26T12:00:00Z');
const A = message({ id: 'a', created_at: '2026-10-26T08:00:00Z' });
const B = message({ id: 'b', created_at: '2026-10-26T09:00:00Z' });
const C = message({ id: 'c', created_at: '2026-10-26T10:00:00Z' });

const kinds = (items: ReturnType<typeof logItems>) => items.map((i) => i.kind);

describe('logStamps', () => {
  it('reads the newest message and every call', () => {
    expect(logStamps([A, B], [call('x', '2026-10-26T11:00:00Z')])).toEqual([
      B.created_at,
      '2026-10-26T11:00:00Z',
    ]);
  });

  it('is only an empty newest stamp with no messages and no calls', () => {
    expect(logStamps([], undefined)).toEqual([undefined]);
  });
});

describe('logItems', () => {
  it('puts one day mark before the day’s messages when calls are off', () => {
    expect(kinds(logItems({ messages: [A, B], now: NOW, hasMore: false }))).toEqual([
      'day',
      'message',
      'message',
    ]);
  });

  it('merges a call inside the loaded span', () => {
    const calls = [call('x', '2026-10-26T08:30:00Z')];
    const items = logItems({ messages: [A, B], now: NOW, calls, hasMore: false });
    expect(kinds(items)).toEqual(['day', 'message', 'call', 'message']);
  });

  it('leaves out a call older than the first loaded message while older pages remain', () => {
    const calls = [call('x', '2026-10-26T07:00:00Z')];
    const items = logItems({ messages: [A, B], now: NOW, calls, hasMore: true });
    expect(kinds(items)).not.toContain('call');
  });
});

describe('unseenCount', () => {
  it('is 0 while pinned at the bottom', () => {
    expect(unseenCount([A, B, C], null)).toBe(0);
  });

  it('counts the messages after the one last seen', () => {
    expect(unseenCount([A, B, C], 'a')).toBe(2);
    expect(unseenCount([A, B, C], 'c')).toBe(0);
  });

  it('is 0 when the last seen message is no longer loaded', () => {
    expect(unseenCount([A, B, C], 'gone')).toBe(0);
  });
});

describe('waitsForTemplate', () => {
  const waiting = new Set(['welcome']);

  it('holds a queued row whose template is not approved yet', () => {
    expect(waitsForTemplate(message({ status: 'queued', template_key: 'welcome' }), waiting)).toBe(
      true,
    );
  });

  it('does not hold a sent row, a plain row or an approved template', () => {
    expect(waitsForTemplate(message({ status: 'sent', template_key: 'welcome' }), waiting)).toBe(
      false,
    );
    expect(waitsForTemplate(message({ status: 'queued', template_key: null }), waiting)).toBe(
      false,
    );
    expect(waitsForTemplate(message({ status: 'queued', template_key: 'other' }), waiting)).toBe(
      false,
    );
  });
});

describe('itemKey', () => {
  it('keys a day by its key, a call and a message by their ids', () => {
    expect(itemKey({ kind: 'day', key: '2026-10-26', label: 'اليوم' })).toBe('2026-10-26');
    expect(itemKey({ kind: 'call', call: call('x', '2026-10-26T08:30:00Z') })).toBe('x');
    expect(itemKey({ kind: 'message', message: A })).toBe('a');
  });
});
