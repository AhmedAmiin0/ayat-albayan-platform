import type { AcademySettings } from '@ab/settings';
import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { agoraFake, answering, CLOUD, NOW, repoFake, ROOM, serversOf } from './room-servers.fakes';

// A room already on Agora: who keeps it there, who moves it to LiveKit, and two joins at once
// (docs/81 §1). A move is final and closes the channel for the life of its tokens.

const FOUR_HOURS_S = 4 * 3600;
const EARLIER = '2026-12-20T15:30:00.000Z';
const settings: Partial<AcademySettings> = { classroom_server: 'agora' };
type Parts = NonNullable<Parameters<typeof serversOf>[0]>;
const onAgora = (over: Parts = {}) => {
  const repo = repoFake({ server: 'agora', pinned_at: EARLIER });
  const t = serversOf({ agora: agoraFake(), settings, repo, ...over });
  return { t, web: () => t.admit(NOW, ['agora']), phone: () => t.admit(NOW) };
};

beforeEach(() => {
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('RoomServers.admit: a room on Agora stays', () => {
  it('for another web client, whatever the setting and the hours say now', async () => {
    const agora = agoraFake({ month: { used_minutes: 90 * 60, unheard: true } });
    const { t, web } = onAgora({ agora, settings: { classroom_server: 'local' } });
    expect(await web()).toBe('agora');
    expect(t.repo.leaveAgora).not.toHaveBeenCalled();
    expect(t.http).not.toHaveBeenCalled();
  });

  it('while Agora does not answer: people may be inside', async () => {
    expect(await onAgora({ agora: agoraFake({ inside: 'unknown' }) }).web()).toBe('agora');
  });
});

describe('RoomServers.admit: a room on Agora moves', () => {
  it('for a client that cannot run it, to the server auto would pick', async () => {
    const { t, phone } = onAgora();
    expect(await phone()).toBe(CLOUD);
    expect(t.repo.leaveAgora).toHaveBeenCalledWith(ROOM, 'cloud');
    expect(t.agora.api.closeChannel).toHaveBeenCalledWith(ROOM, FOUR_HOURS_S);
  });

  it('to our server when LiveKit Cloud does not take the key', async () => {
    const { t, phone } = onAgora({ http: answering({ cloud: 401 }) });
    expect(await phone()).toBe(CONFIG);
    expect(t.repo.leaveAgora).toHaveBeenCalledWith(ROOM, 'local');
  });

  it('when the keys were cleared, with or without LiveKit Cloud', async () => {
    const agora = agoraFake({ configured: false });
    expect(await onAgora({ agora }).web()).toBe(CLOUD);
    const { t, web } = onAgora({ agora, cloud: null });
    expect(await web()).toBe(CONFIG);
    expect(t.repo.leaveAgora).toHaveBeenCalledWith(ROOM, 'local');
  });

  it('when Agora refuses the plan or the key', async () => {
    expect(await onAgora({ agora: agoraFake({ inside: 'refused' }) }).web()).toBe(CLOUD);
  });

  it('and never goes back', async () => {
    const { t, phone, web } = onAgora();
    await phone();
    expect(await web()).toBe(CLOUD);
    expect(t.repo.leaveAgora).toHaveBeenCalledTimes(1);
  });

  it('a channel that cannot be closed does not fail or hold the join', async () => {
    const agora = agoraFake();
    agora.api.closeChannel.mockRejectedValue(new Error('agora 500'));
    expect(await onAgora({ agora }).phone()).toBe(CLOUD);
    agora.api.closeChannel.mockReturnValue(new Promise(() => undefined));
    expect(await onAgora({ agora }).phone()).toBe(CLOUD);
  });
});

describe('RoomServers.admit: two joins at once end on one server', () => {
  const first = (server: 'agora' | 'cloud' | 'local') => {
    const repo = repoFake();
    repo.pin.mockImplementation(async () => server);
    return serversOf({ agora: agoraFake(), settings, repo });
  };

  it('a web client whose room was just opened on LiveKit follows it', async () => {
    expect(await first('local').admit(NOW, ['agora'])).toBe(CONFIG);
  });

  it('a phone whose room was just opened on Agora moves it', async () => {
    const t = first('agora');
    expect(await t.admit(NOW)).toBe(CLOUD);
    expect(t.repo.leaveAgora).toHaveBeenCalledWith(ROOM, 'cloud');
  });

  it('two phones moving it follow the move that was stored', async () => {
    const { t, phone } = onAgora();
    t.repo.leaveAgora.mockResolvedValue('local');
    expect(await phone()).toBe(CONFIG);
  });
});
