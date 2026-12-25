import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import {
  type Answer,
  answering,
  callsOf,
  CLOUD,
  repoFake,
  ROOM,
  serversOf,
} from './room-servers.fakes';

// A token is minted offline, so a new room goes to LiveKit Cloud only once Cloud answered a call
// signed with its key (docs/80 §2).

const opened = (cloud: Answer, local: Answer = 'empty') => {
  const t = serversOf({ http: answering({ cloud, local }) });
  return { t, pending: t.admit() };
};

afterEach(() => {
  vi.useRealTimers();
});

describe('RoomServers.admit: Cloud must accept the key before a room opens there', () => {
  it.each([401, 429, 503])('Cloud answers %s: the room opens on our server', async (status) => {
    const { t, pending } = opened(status);
    expect(await pending).toBe(CONFIG);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'local', null);
  });

  it('a Cloud that cannot be reached: our server', async () => {
    const { t, pending } = opened('network');
    expect(await pending).toBe(CONFIG);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'local', null);
  });

  it('a Cloud that does not answer within 5 seconds: our server, without waiting longer', async () => {
    vi.useFakeTimers();
    const { t, pending } = opened('hang');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await pending).toBe(CONFIG);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'local', null);
  });

  it.each(['empty', 404] as const)('Cloud answers %s: the room opens on Cloud', async (cloud) => {
    const { t, pending } = opened(cloud);
    expect(await pending).toBe(CLOUD);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'cloud', null);
  });

  it('asks both servers at once, each only who is inside', async () => {
    const { t, pending } = opened('empty');
    await pending;
    expect(callsOf(t.http).toSorted()).toEqual([
      'academy.livekit.cloud ListParticipants',
      'livekit.example.test ListParticipants',
    ]);
  });

  it.each([503, 'network', 'hang'] as const)(
    'our server not answering (%s) never pins the room to it',
    async (local) => {
      vi.useFakeTimers();
      const { t, pending } = opened('empty', local);
      await vi.advanceTimersByTimeAsync(5_000);
      expect(await pending).toBe(CLOUD);
      expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'cloud', null);
    },
  );

  it('our server already chosen asks nobody', async () => {
    const http = answering({});
    const t = serversOf({ http, settings: { classroom_server: 'local' } });
    expect(await t.admit()).toBe(CONFIG);
    expect(http).not.toHaveBeenCalled();
  });

  it('«cloud» picked by hand is checked too', async () => {
    const http = answering({ cloud: 401 });
    const t = serversOf({ http, repo: repoFake(), settings: { classroom_server: 'cloud' } });
    expect(await t.admit()).toBe(CONFIG);
  });
});
