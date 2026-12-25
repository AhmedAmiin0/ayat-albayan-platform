import { Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { twirpAnswer } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import { CLOUD, peopleOn, repoFake, ROOM, serversOf } from './room-servers.fakes';

const LOCAL_HOST = 'livekit.example.test';
const CLOUD_HOST = 'academy.livekit.cloud';
const FULL = 82 * 60;
const EARLIER = '2026-12-20T15:30:00.000Z';

describe('RoomServers.admit: a new room', () => {
  it('without LiveKit Cloud and Agora: our server, nobody is asked, nothing remembered', async () => {
    const t = serversOf({ cloud: null });
    expect(await t.admit()).toBe(CONFIG);
    expect(t.repo.pin).not.toHaveBeenCalled();
    expect(t.http).not.toHaveBeenCalled();
  });

  it('opens on LiveKit Cloud under the limit and is remembered', async () => {
    const t = serversOf();
    expect(await t.admit()).toBe(CLOUD);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'cloud', null);
  });

  it('opens on our server once the month reached 82 hours', async () => {
    const t = serversOf({ repo: repoFake({ used_minutes: FULL }) });
    expect(await t.admit()).toBe(CONFIG);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'local', null);
  });

  it('no webhook: opens on our server and warns why, pointing to the setup', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const t = serversOf({ repo: repoFake({ unheard: true }) });
    expect(await t.admit()).toBe(CONFIG);
    expect(t.http).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('docs/80 §4'));
    warn.mockRestore();
  });

  it('follows the switch in the settings', async () => {
    const local = serversOf({ settings: { classroom_server: 'local' } });
    expect(await local.admit()).toBe(CONFIG);
    const repo = repoFake({ used_minutes: FULL });
    expect(await serversOf({ repo, settings: { classroom_server: 'cloud' } }).admit()).toBe(CLOUD);
  });

  it('stays on our server when people are already in it there', async () => {
    const t = serversOf({ http: peopleOn(LOCAL_HOST) });
    expect(await t.admit()).toBe(CONFIG);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'local', null);
  });

  it('two first joins at once both follow the stored server', async () => {
    const repo = repoFake();
    repo.pin.mockResolvedValue('local');
    expect(await serversOf({ repo }).admit()).toBe(CONFIG);
  });
});

describe('RoomServers.admit: a room already opened', () => {
  const onCloud = (used_minutes: number, pinned_at = EARLIER) =>
    repoFake({ server: 'cloud', pinned_at, used_minutes });

  it('a running lesson stays on LiveKit Cloud after the limit', async () => {
    const t = serversOf({ repo: onCloud(FULL), http: peopleOn(CLOUD_HOST) });
    expect(await t.admit()).toBe(CLOUD);
    expect(t.repo.moveToLocal).not.toHaveBeenCalled();
  });

  it('an empty one moves to our server after the limit', async () => {
    const t = serversOf({ repo: onCloud(FULL) });
    expect(await t.admit()).toBe(CONFIG);
    expect(t.repo.moveToLocal).toHaveBeenCalledWith(ROOM);
  });

  it('moves when LiveKit Cloud refuses calls: nobody can join there', async () => {
    const http = peopleOn();
    http.mockImplementation(async () => twirpAnswer(429, { code: 'resource_exhausted' }));
    expect(await serversOf({ repo: onCloud(FULL), http }).admit()).toBe(CONFIG);
  });

  it('does not move while its first joiner may still be connecting', async () => {
    const t = serversOf({ repo: onCloud(FULL, '2026-12-20T15:59:30.000Z') });
    expect(await t.admit()).toBe(CLOUD);
    expect(t.http).not.toHaveBeenCalled();
  });

  it('under the limit nobody is asked and it stays', async () => {
    const t = serversOf({ repo: onCloud(10) });
    expect(await t.admit()).toBe(CLOUD);
    expect(t.http).not.toHaveBeenCalled();
  });

  it('a room on our server never goes to LiveKit Cloud', async () => {
    const repo = repoFake({ server: 'local', pinned_at: EARLIER });
    const t = serversOf({ repo, settings: { classroom_server: 'cloud' } });
    expect(await t.admit()).toBe(CONFIG);
    expect(repo.pin).not.toHaveBeenCalled();
  });
});
