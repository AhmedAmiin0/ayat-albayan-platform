import { describe, expect, it } from 'vitest';
import { oldestFirst } from './outbox-order';
import type { OutboxRow } from './outbox.schemas';

const row = (id: string, occurred_at: string, attempts = 0): OutboxRow => ({
  id,
  kind: 'events.probe',
  payload: {},
  occurred_at,
  attempts,
});
const ids = (rows: readonly OutboxRow[]): string[] => rows.map((r) => r.id);

describe('oldestFirst', () => {
  it('sorts by the moment of the event, a repeated old one included', () => {
    const rows = [
      row('third', '2026-11-23T08:00:02+00:00'),
      row('repeated', '2026-11-23T07:00:00+00:00', 4),
      row('second', '2026-11-23T08:00:01+00:00'),
    ];
    expect(ids(oldestFirst(rows))).toEqual(['repeated', 'second', 'third']);
  });

  it('tells events of one millisecond apart by their microseconds', () => {
    const rows = [
      row('.123457', '2026-11-23T08:00:00.123457+00:00'),
      row('.123456', '2026-11-23T08:00:00.123456+00:00'),
      row('.1234', '2026-11-23T08:00:00.1234+00:00'),
      row('.123', '2026-11-23T08:00:00.123+00:00'),
    ];
    expect(ids(oldestFirst(rows))).toEqual(['.123', '.1234', '.123456', '.123457']);
  });

  it('compares moments, not texts: a later clock can be the earlier moment', () => {
    const rows = [
      row('09:00 UTC', '2026-11-23T09:00:00+00:00'),
      row('08:00 UTC', '2026-11-23T10:00:00+02:00'),
    ];
    expect(ids(oldestFirst(rows))).toEqual(['08:00 UTC', '09:00 UTC']);
  });

  it('puts a whole second before its fraction', () => {
    const rows = [
      row('half', '2026-11-23T08:00:00.5+00:00'),
      row('whole', '2026-11-23T08:00:00+00:00'),
    ];
    expect(ids(oldestFirst(rows))).toEqual(['whole', 'half']);
  });

  it('keeps the order of equal moments and leaves its input alone', () => {
    const at = '2026-11-23T08:00:00+00:00';
    const rows = [row('late', '2026-11-23T09:00:00+00:00'), row('b', at), row('a', at)];
    expect(ids(oldestFirst(rows))).toEqual(['b', 'a', 'late']);
    expect(ids(rows)).toEqual(['late', 'b', 'a']);
  });
});
