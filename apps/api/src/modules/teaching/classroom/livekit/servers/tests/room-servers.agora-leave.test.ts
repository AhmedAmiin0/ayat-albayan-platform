import type { AcademySettings } from '@ab/settings';
import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { agoraFake } from './agora-server.fakes';
import { answering, CLOUD, NOW, repoFake, ROOM, serversOf } from './room-servers.fakes';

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
  it('while someone is inside, whatever the setting and the hours say now', async () => {
    const month = { used_minutes: 90 * 60, unheard: true };
    const agora = agoraFake({ month, inside: 'someone' });
    const { t, web } = onAgora({ agora, settings: { classroom_server: 'local' } });
    expect(await web()).toBe('agora');
    expect(t.repo.leaveAgora).not.toHaveBeenCalled();
    expect(t.http).not.toHaveBeenCalled();
  });

  it('while Agora does not answer: people may be inside', async () => {
    const agora = agoraFake({ inside: 'unknown' });
    expect(await onAgora({ agora, settings: { classroom_server: 'auto' } }).web()).toBe('agora');
  });

  it('empty too, while Agora is chosen and has hours', async () => {
    expect(await onAgora().web()).toBe('agora');
  });

  it('empty, in the two minutes its first joiner may still be connecting', async () => {
    const repo = repoFake({ server: 'agora', pinned_at: '2026-12-20T15:58:01.000Z' });
    expect(await onAgora({ repo, settings: { classroom_server: 'auto' } }).web()).toBe('agora');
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

  it.each(['nobody', 'absent'] as const)('%s inside, and Agora not chosen now', async (inside) => {
    const { web } = onAgora({
      agora: agoraFake({ inside }),
      settings: { classroom_server: 'auto' },
    });
    expect(await web()).toBe(CLOUD);
  });

  it('empty, and its hours reached the limit', async () => {
    const agora = agoraFake({ month: { used_minutes: 40 * 60, unheard: false } });
    expect(await onAgora({ agora }).web()).toBe(CLOUD);
  });

  it('when the keys are of another project now: two people would sit in two channels', async () => {
    const repo = repoFake(
      { server: 'agora', pinned_at: EARLIER },
      { agora_app_id: 'a-former-one' },
    );
    const agora = agoraFake({ inside: 'someone' });
    expect(await onAgora({ repo, agora }).web()).toBe(CLOUD);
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
