import { describe, expect, it, vi } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { AGORA, LESSON_ROOM, NOW, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraSeats } from '@/modules/teaching/classroom/agora/seats';
import { verifyPass } from '@/modules/teaching/classroom/agora/token';
import { readAgoraToken } from '@/modules/teaching/classroom/agora/token/agora-token.fakes';

const IDENTITY = 'guest-0123456789ab';
const GUEST = { room: LESSON_ROOM, role: 'guest', name: 'سهيلة', identity: IDENTITY } as const;

function setup(config: typeof AGORA | null = AGORA) {
  const repo = {
    insert: vi.fn().mockResolvedValue(true),
    change: vi.fn().mockResolvedValue(true),
    remove: vi.fn().mockResolvedValue([seat()]),
    byUid: vi.fn().mockResolvedValue(seat()),
    byIdentity: vi.fn().mockResolvedValue(seat()),
    inRoom: vi.fn().mockResolvedValue([seat()]),
    placeOf: vi.fn().mockResolvedValue({ at: NOW.toISOString(), fresh: true }),
  };
  return { repo, seats: new AgoraSeats(config, repo) };
}

describe('AgoraSeats.take', () => {
  it('stores the seat, then answers its number, its pass and its token', async () => {
    const { repo, seats } = setup();
    const { agora, token } = await seats.take({ ...GUEST, ttlSeconds: 900 }, NOW);
    const [row] = repo.insert.mock.calls[0] ?? [];
    expect(row).toMatchObject({ ...GUEST, uid: agora.uid, admitted_at: NOW.toISOString() });
    expect(row).not.toHaveProperty('ttlSeconds');
    expect(agora).toMatchObject({ app_id: AGORA.appId, identity: IDENTITY });
    expect(verifyPass(AGORA, agora.pass, NOW)).toEqual({ room: LESSON_ROOM, uid: agora.uid });
    const read = readAgoraToken(token, AGORA.appCertificate);
    expect(read).toMatchObject({ room: LESSON_ROOM, uid: String(agora.uid), seconds: 900 });
  });

  it('draws new numbers once when they are taken, and answers those', async () => {
    const { repo, seats } = setup();
    repo.insert.mockResolvedValueOnce(false);
    const { agora } = await seats.take(GUEST, NOW);
    const [first, second] = repo.insert.mock.calls.map(([row]) => row.uid);
    expect(second).not.toBe(first);
    expect(agora.uid).toBe(second);
  });

  it('gives up after the second taken number: something else is wrong then', async () => {
    const { repo, seats } = setup();
    repo.insert.mockResolvedValue(false);
    await expect(seats.take(GUEST, NOW)).rejects.toThrow('no free number');
    expect(repo.insert).toHaveBeenCalledTimes(2);
  });

  it('a very long name never refuses a join', async () => {
    const { repo, seats } = setup();
    await seats.take({ ...GUEST, name: 'م'.repeat(500) }, NOW);
    expect(repo.insert.mock.calls[0]?.[0].name).toHaveLength(200);
  });

  it('503 classroom_not_configured, and no row, without the keys', async () => {
    const { repo, seats } = setup(null);
    const failed = await seats.take(GUEST, NOW).catch((e: unknown) => e);
    expect(errorCode(failed)).toBe('classroom_not_configured');
    expect(repo.insert).not.toHaveBeenCalled();
  });
});

describe('AgoraSeats, one person of the room', () => {
  it('allowing a share only turns it on', async () => {
    const { repo, seats } = setup();
    await seats.allowShare(seat(), true);
    expect(repo.change).toHaveBeenCalledWith(1001, { share_allowed: true });
  });

  it('stopping one gives the seat a new screen number: the old one is about to be banned', async () => {
    const { repo, seats } = setup();
    repo.change.mockResolvedValueOnce(false);
    await seats.allowShare(seat({ share_allowed: true, screen_kind: 'screen' }), false);
    expect(repo.change).toHaveBeenCalledTimes(2);
    const [uid, change] = repo.change.mock.lastCall ?? [];
    expect(uid).toBe(1001);
    expect(change).toMatchObject({ share_allowed: false, screen_kind: null });
    expect([1001, 2001]).not.toContain(change.screen_uid);
  });

  it('and remembers it with those Agora has yet to put out', async () => {
    const { repo, seats } = setup();
    await seats.allowShare(seat({ screen_uid: 2002, retired_screens: [2001] }), false);
    expect(repo.change.mock.lastCall?.[1]).toMatchObject({ retired_screens: [2001, 2002] });
  });

  it('forgets those that are out: only what is left to ban is kept', async () => {
    const { repo, seats } = setup();
    await seats.toBan(1001, [2001]);
    expect(repo.change).toHaveBeenCalledWith(1001, { retired_screens: [2001] });
  });

  it('asking for a screen keeps what it shows, so the others can tell a board from a screen', async () => {
    const { repo, seats } = setup();
    await seats.showScreen(seat(), 'board');
    expect(repo.change).toHaveBeenCalledWith(1001, { screen_kind: 'board' });
  });

  it('knows a seat by its number alone, which is all Agora sends', async () => {
    const { repo, seats } = setup();
    expect(await seats.byUid(1001)).toEqual(seat());
    expect(repo.byUid).toHaveBeenCalledWith(1001);
  });

  it('reads and removes by room and identity', async () => {
    const { repo, seats } = setup();
    expect(await seats.seatOf(LESSON_ROOM, IDENTITY)).toEqual(seat());
    expect(await seats.peopleIn(LESSON_ROOM)).toEqual([seat()]);
    expect(await seats.remove(LESSON_ROOM, [IDENTITY])).toEqual([seat()]);
    expect(repo.remove).toHaveBeenCalledWith(LESSON_ROOM, [IDENTITY]);
  });
});
