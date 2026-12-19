import { describe, expect, it } from 'vitest';
import { crmListFilter, oldestMinutes, snoozeEnd } from '../crm-inbox-view';

const NOW = '2026-12-18T07:00:00.000Z';

describe('crmListFilter: only the filters in use', () => {
  it('a plain tab carries its page size only', () => {
    const filter = { tab: 'mine', channel: 'all', assignee: undefined, as: undefined } as const;
    expect(crmListFilter(filter)).toEqual({ tab: 'mine', limit: 50 });
  });

  it('a channel, a person and a preview each join the query', () => {
    const parts = { tab: 'all', channel: 'whatsapp', assignee: 'p1', as: 'sales' } as const;
    expect(crmListFilter(parts)).toEqual({
      tab: 'all',
      limit: 50,
      channel: 'whatsapp',
      assignee: 'p1',
      as: 'sales',
    });
  });
});

describe('snoozeEnd: counted from the server’s «now»', () => {
  it('each preset adds its length', () => {
    expect(snoozeEnd(NOW, 'hour')).toBe('2026-12-18T08:00:00.000Z');
    expect(snoozeEnd(NOW, 'threeHours')).toBe('2026-12-18T10:00:00.000Z');
    expect(snoozeEnd(NOW, 'day')).toBe('2026-12-19T07:00:00.000Z');
    expect(snoozeEnd(NOW, 'week')).toBe('2026-12-25T07:00:00.000Z');
  });
});

describe('oldestMinutes: how long the oldest unanswered message waited', () => {
  const team = { people: [], unassigned: 0, server_now: NOW };

  it('none waiting is null', () => {
    expect(oldestMinutes({ ...team, oldest_unanswered_at: null })).toBeNull();
  });

  it('whole minutes by the server clock, never below 0', () => {
    expect(oldestMinutes({ ...team, oldest_unanswered_at: '2026-12-18T06:47:30.000Z' })).toBe(12);
    expect(oldestMinutes({ ...team, oldest_unanswered_at: '2026-12-18T07:01:00.000Z' })).toBe(0);
  });
});
