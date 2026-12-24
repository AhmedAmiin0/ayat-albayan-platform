import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FetchLike } from '@/common/infra/http/failure';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { twirpAnswer } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import { CLOUD_HOST, repoFake, ROOM, serversOf } from './room-servers.fakes';

const DELETE_ROOM = `https://${CLOUD_HOST}/twirp/livekit.RoomService/DeleteRoom`;
const MINUTE = 60_000;

/** Nobody is inside anywhere; LiveKit Cloud refuses the first `failures` tries to close a room. */
const setup = (failures = 0) => {
  let left = failures;
  const http = vi.fn<FetchLike>(async (url) =>
    url === DELETE_ROOM && left-- > 0
      ? twirpAnswer(503, { code: 'unavailable' })
      : twirpAnswer(200, {}),
  );
  const repo = repoFake({ server: 'cloud', tried: true });
  const closes = () => http.mock.calls.filter(([url]) => url === DELETE_ROOM).length;
  return { ...serversOf({ repo, http }), repo, closes };
};

describe('RoomServers: the room a lesson left behind on LiveKit Cloud', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('is closed once the move is stored', async () => {
    const { admit, repo, closes } = setup();
    repo.moveToLocal.mockImplementationOnce(async () => expect(closes()).toBe(0));
    expect(await admit()).toBe(CONFIG);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    expect(closes()).toBe(1);
  });

  it('is closed again until that works: LiveKit Cloud often fails just when a room moves', async () => {
    const { admit, closes } = setup(2);
    expect(await admit()).toBe(CONFIG);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    expect(closes()).toBe(3);
  });

  it('is given up after a few minutes', async () => {
    const { servers, closes } = setup(Infinity);
    await servers.closeOnCloud(ROOM);
    await vi.advanceTimersByTimeAsync(60 * MINUTE);
    expect(closes()).toBe(5);
  });

  it('does not keep the one joining waiting', async () => {
    const { admit, http } = setup();
    http.mockImplementation((url) =>
      url === DELETE_ROOM ? new Promise(() => undefined) : Promise.resolve(twirpAnswer(200, {})),
    );
    expect(await admit()).toBe(CONFIG);
  });

  it('is only one whose lesson is on our server now', async () => {
    const movedFrom = (server: 'cloud' | 'local' | null) =>
      serversOf({ repo: repoFake({ server }) }).servers.hasMoved(ROOM);
    expect(await movedFrom('local')).toBe(true);
    expect(await movedFrom('cloud')).toBe(false);
    expect(await movedFrom(null)).toBe(false);
  });

  it('nothing to close without LiveKit Cloud', async () => {
    const { servers, http } = serversOf({ cloud: null });
    await servers.closeOnCloud(ROOM);
    expect(http).not.toHaveBeenCalled();
  });
});
