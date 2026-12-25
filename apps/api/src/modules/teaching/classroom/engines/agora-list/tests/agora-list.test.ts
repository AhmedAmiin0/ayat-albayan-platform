import { describe, expect, it, vi } from 'vitest';
import { AgoraList } from '@/modules/teaching/classroom/engines/agora-list';

const NOW = new Date('2026-10-30T12:00:00.000Z');
const JOINED = '2026-10-30T10:00:00.000Z';

describe('AgoraList', () => {
  it('the open rooms that are on Agora now: one that moved is left to LiveKit', async () => {
    const repo = {
      joinsSince: vi.fn(async () => [
        { uid: 1, room: 'lesson-1', joined_at: JOINED },
        { uid: 2, room: 'lesson-2', joined_at: JOINED },
      ]),
      leavesSince: vi.fn(async () => []),
      onAgora: vi.fn(async () => new Set(['lesson-2'])),
    };
    const open = await new AgoraList(repo).open(NOW);
    expect(open).toEqual([{ name: 'lesson-2', createdAt: new Date(JOINED) }]);
    expect(repo.joinsSince).toHaveBeenCalledWith('2026-10-29T12:00:00.000Z');
    expect(repo.leavesSince).toHaveBeenCalledWith('2026-10-29T12:00:00.000Z');
    expect(repo.onAgora).toHaveBeenCalledWith(['lesson-1', 'lesson-2']);
  });
});
