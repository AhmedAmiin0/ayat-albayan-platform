import type { AcademySettings } from '@ab/settings';
import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { agoraFake, APP_ID } from './agora-server.fakes';
import {
  CLOUD,
  CLOUD_HOST,
  LOCAL_HOST,
  NOW,
  peopleOn,
  repoFake,
  ROOM,
  serversOf,
} from './room-servers.fakes';

// Which new room opens on Agora (docs/82 §1); one already on it: room-servers.agora-leave.test.ts.

const WEB = ['agora'] as const;
const settings: Partial<AcademySettings> = { classroom_server: 'agora' };
type Parts = NonNullable<Parameters<typeof serversOf>[0]>;
const opening = (over: Parts = {}) => {
  const t = serversOf({ agora: agoraFake(), settings, ...over });
  return { t, web: () => t.admit(NOW, [...WEB]), phone: () => t.admit(NOW) };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RoomServers.admit: a new room with Agora chosen', () => {
  it('opens on Agora for a web client and is remembered', async () => {
    const { t, web } = opening();
    expect(await web()).toBe('agora');
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'agora', APP_ID);
  });

  it('opens on Agora without LiveKit Cloud too', async () => {
    const { t, web } = opening({ cloud: null });
    expect(await web()).toBe('agora');
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'agora', APP_ID);
  });

  it('a phone opens it where auto would, and Agora is not asked', async () => {
    const { t, phone } = opening();
    expect(await phone()).toBe(CLOUD);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'cloud', null);
    expect(t.agora.usage.read).not.toHaveBeenCalled();
    expect(t.agora.api.inside).not.toHaveBeenCalled();
  });

  it('a phone on an academy without LiveKit Cloud: our server, remembered for the next', async () => {
    const { t, phone, web } = opening({ cloud: null });
    expect(await phone()).toBe(CONFIG);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'local', null);
    expect(await web()).toBe(CONFIG);
  });

  it('without its keys it opens where auto would', async () => {
    const { web } = opening({ agora: agoraFake({ configured: false }) });
    expect(await web()).toBe(CLOUD);
  });

  it('not chosen: never on Agora', async () => {
    const { web } = opening({ settings: { classroom_server: 'auto' } });
    expect(await web()).toBe(CLOUD);
  });
});

describe('RoomServers.admit: the hours of Agora', () => {
  it('the month reached the limit: where auto would put it', async () => {
    const agora = agoraFake({ month: { used_minutes: 40 * 60, unheard: false } });
    expect(await opening({ agora }).web()).toBe(CLOUD);
    const more = { ...settings, classroom_agora_hours: 41 };
    expect(await opening({ agora, settings: more }).web()).toBe('agora');
  });

  it('hours nobody counts: elsewhere, and the log says why', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const agora = agoraFake({ month: { used_minutes: 0, unheard: true } });
    expect(await opening({ agora }).web()).toBe(CLOUD);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('docs/82 §6'));
  });

  it('hours that cannot be read are not zero hours', async () => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const agora = agoraFake();
    agora.usage.read.mockRejectedValue(new Error('db down'));
    expect(await opening({ agora }).web()).toBe(CLOUD);
  });
});

describe('RoomServers.admit: Agora must take the key, and nobody may be on LiveKit', () => {
  it.each(['refused', 'unknown'] as const)('Agora answers %s: elsewhere', async (inside) => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    expect(await opening({ agora: agoraFake({ inside }) }).web()).toBe(CLOUD);
  });

  it('people already in it on our server keep it there', async () => {
    const { t, web } = opening({ http: peopleOn(LOCAL_HOST) });
    expect(await web()).toBe(CONFIG);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'local', null);
  });

  it('people already in it on LiveKit Cloud keep it there', async () => {
    expect(await opening({ http: peopleOn(CLOUD_HOST) }).web()).toBe(CLOUD);
  });

  it.each(['cloud', 'local'] as const)(
    'a room stored on %s never goes to Agora',
    async (server) => {
      const { t, web } = opening({ repo: repoFake({ server }) });
      expect(await web()).toBe({ cloud: CLOUD, local: CONFIG }[server]);
      expect(t.repo.pin).not.toHaveBeenCalled();
      expect(t.agora.api.inside).not.toHaveBeenCalled();
    },
  );
});
