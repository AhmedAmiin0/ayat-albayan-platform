import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { agoraFake } from './agora-server.fakes';
import { CLOUD, NOW, repoFake, ROOM, serversOf } from './room-servers.fakes';

// The channel of a room that left Agora (docs/82 §1): whoever a lost close left there would talk
// alone, so the close is tried again, and once more at each later join.

const FOUR_HOURS_S = 4 * 3600;
const EARLIER = '2026-12-20T15:30:00.000Z';

let warn = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('a phone moves the room', () => {
  const moving = (agora = agoraFake()) =>
    serversOf({ agora, repo: repoFake({ server: 'agora', pinned_at: EARLIER }) });

  it('a close that failed is tried again, until it is done', async () => {
    const t = moving();
    t.agora.api.closeChannel.mockRejectedValueOnce(new Error('agora 500'));
    expect(await t.admit(NOW)).toBe(CLOUD);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(t.agora.api.closeChannel).toHaveBeenCalledTimes(2);
    expect(warn).not.toHaveBeenCalled();
  });

  it('it gives up after a few tries, and says so', async () => {
    const t = moving();
    t.agora.api.closeChannel.mockRejectedValue(new Error('agora 500'));
    await t.admit(NOW);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(t.agora.api.closeChannel).toHaveBeenCalledTimes(4);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(ROOM));
  });

  it('without the keys there is nothing to try again', async () => {
    const t = moving(agoraFake({ configured: false }));
    t.agora.api.closeChannel.mockRejectedValue(new Error('not configured'));
    await t.admit(NOW);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(t.agora.api.closeChannel).toHaveBeenCalledTimes(1);
  });
});

describe('a later join of a room on LiveKit', () => {
  const later = async (opened_on: 'agora' | 'cloud', agora = agoraFake()) => {
    const t = serversOf({ agora, repo: repoFake({ server: 'cloud' }, { opened_on }) });
    expect(await t.admit(NOW, ['agora'])).toBe(CLOUD);
    await vi.advanceTimersByTimeAsync(0);
    return t;
  };

  it('closes the channel once more when the room came from Agora', async () => {
    const t = await later('agora');
    expect(t.agora.api.closeChannel).toHaveBeenCalledWith(ROOM, FOUR_HOURS_S);
  });

  it('asks Agora nothing when it opened on LiveKit', async () => {
    expect((await later('cloud')).agora.api.closeChannel).not.toHaveBeenCalled();
  });

  it('reads nothing more in an academy without Agora', async () => {
    const t = await later('agora', agoraFake({ configured: false }));
    expect(t.repo.openingOf).not.toHaveBeenCalled();
  });

  it('a failed read never fails the join', async () => {
    const repo = repoFake({ server: 'cloud' });
    repo.openingOf.mockRejectedValue(new Error('db down'));
    expect(await serversOf({ agora: agoraFake(), repo }).admit(NOW)).toBe(CLOUD);
    await vi.advanceTimersByTimeAsync(0);
    expect(warn).toHaveBeenCalledOnce();
  });
});
