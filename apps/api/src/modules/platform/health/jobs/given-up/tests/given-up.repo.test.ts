import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { GivenUpRepo } from '@/modules/platform/health/jobs/given-up/given-up.repo';

const SINCE = new Date('2026-11-22T00:00:00Z');
const AT = '2026-11-23T08:00:00+00:00';

describe('GivenUpRepo.parkedSince', () => {
  it('reads kind and moment of the newest 200 since a moment, in one query', async () => {
    const t = fakeDb({
      domain_events: [{ data: [{ kind: 'lesson_room.started', parked_at: AT }] }],
    });
    await expect(new GivenUpRepo(t.db).parkedSince(SINCE)).resolves.toEqual([
      { kind: 'lesson_room.started', parked_at: AT },
    ]);
    expect(t.calls.map(({ method, args }) => [method, ...args])).toEqual([
      ['select', 'kind, parked_at'],
      ['gte', 'parked_at', '2026-11-22T00:00:00.000Z'],
      ['order', 'parked_at', { ascending: false }],
      ['limit', 200],
    ]);
    expect(t.trips).toEqual(['domain_events']);
  });

  it('drops a row that has no moment', async () => {
    const t = fakeDb({
      domain_events: [{ data: [{ kind: 'lesson_room.started', parked_at: null }] }],
    });
    await expect(new GivenUpRepo(t.db).parkedSince(SINCE)).resolves.toEqual([]);
  });

  it('a database error rejects', async () => {
    const t = fakeDb({ domain_events: [{ error: { message: 'connection refused' } }] });
    await expect(new GivenUpRepo(t.db).parkedSince(SINCE)).rejects.toThrow('connection refused');
  });
});
