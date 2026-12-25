import { describe, expect, it, vi } from 'vitest';
import { AgoraList } from '@/modules/teaching/classroom/engines/agora-list';

const NOW = new Date('2026-10-30T12:00:00.000Z');
const JOINED = '2026-10-30T10:00:00.000Z';

const repoOf = (closedAt: string | null = null) => ({
  joinsSince: vi.fn(async () => [
    { uid: 1, room: 'lesson-1', joined_at: JOINED },
    { uid: 2, room: 'lesson-2', joined_at: JOINED },
  ]),
  leavesSince: vi.fn(async () => []),
  onAgora: vi.fn(async () => new Map([['lesson-2', closedAt]])),
  closed: vi.fn(async () => undefined),
});

describe('AgoraList', () => {
  it('the open rooms that are on Agora now: one that moved is left to LiveKit', async () => {
    const repo = repoOf();
    const open = await new AgoraList(repo).open(NOW);
    expect(open).toEqual([{ name: 'lesson-2', createdAt: new Date(JOINED) }]);
    expect(repo.joinsSince).toHaveBeenCalledWith('2026-10-29T12:00:00.000Z');
    expect(repo.leavesSince).toHaveBeenCalledWith('2026-10-29T12:00:00.000Z');
    expect(repo.onAgora).toHaveBeenCalledWith(['lesson-1', 'lesson-2']);
  });

  it('a close of ours starts the age again, however soon someone is back', async () => {
    const open = await new AgoraList(repoOf('2026-10-30T11:59:50+00:00')).open(NOW);
    expect(open).toEqual([{ name: 'lesson-2', createdAt: new Date('2026-10-30T11:59:50.000Z') }]);
  });

  it('remembers a close, and one that cannot be written is no failure of it', async () => {
    const repo = repoOf();
    const list = new AgoraList(repo);
    await list.closed('lesson-2', NOW);
    expect(repo.closed).toHaveBeenCalledWith('lesson-2', NOW.toISOString());
    repo.closed.mockRejectedValueOnce(new Error('db down'));
    await expect(list.closed('lesson-2', NOW)).resolves.toBeUndefined();
  });
});
