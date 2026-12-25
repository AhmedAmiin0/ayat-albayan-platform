import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { AgoraListRepo } from '@/modules/teaching/classroom/engines/agora-list/agora-list.repo';

const SINCE = '2026-10-29T12:00:00.000Z';
const JOINED = '2026-10-30T10:00:00+00:00';

describe('AgoraListRepo', () => {
  it('joinsSince: seats Agora said are in, not removed, a stable page at a time', async () => {
    const rows = [{ uid: 1, room: 'lesson-1', joined_at: JOINED }];
    const { db, calls, argsOf } = fakeDb({ agora_seats: [{ data: rows }] });
    expect(await new AgoraListRepo(db).joinsSince(SINCE)).toEqual(rows);
    expect(argsOf('agora_seats', 'gt')).toEqual(['joined_at', SINCE]);
    expect(argsOf('agora_seats', 'is')).toEqual(['removed_at', null]);
    expect(calls.filter((c) => c.method === 'order').map((c) => c.args[0])).toEqual([
      'joined_at',
      'uid',
    ]);
  });

  it('leavesSince: every leave in the same time', async () => {
    const rows = [{ uid: 1, room: 'lesson-1', seconds: 60, left_at: JOINED }];
    const { db, argsOf } = fakeDb({ agora_stays: [{ data: rows }] });
    expect(await new AgoraListRepo(db).leavesSince(SINCE)).toEqual(rows);
    expect(argsOf('agora_stays', 'gt')).toEqual(['left_at', SINCE]);
    expect(argsOf('agora_stays', 'select')).toEqual(['uid, room, seconds, left_at']);
  });

  it('onAgora: which of these rooms are still there; no room, no read', async () => {
    const { db, argsOf, trips } = fakeDb({ room_servers: [{ data: [{ room: 'lesson-1' }] }] });
    const repo = new AgoraListRepo(db);
    expect(await repo.onAgora(['lesson-1', 'lesson-2'])).toEqual(new Set(['lesson-1']));
    expect(argsOf('room_servers', 'in')).toEqual(['room', ['lesson-1', 'lesson-2']]);
    expect(argsOf('room_servers', 'eq')).toEqual(['server', 'agora']);
    expect(await repo.onAgora([])).toEqual(new Set());
    expect(trips).toHaveLength(1);
  });
});
