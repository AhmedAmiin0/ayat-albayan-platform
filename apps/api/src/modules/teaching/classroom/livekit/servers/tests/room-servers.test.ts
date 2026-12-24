import { describe, expect, it } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import {
  CLOUD,
  CLOUD_HOST,
  failingOn,
  LOCAL_HOST,
  peopleOn,
  repoFake,
  ROOM,
  serversOf,
} from './room-servers.fakes';

const FULL = 82 * 60;

describe('RoomServers.admit: a new room', () => {
  it('without LiveKit Cloud: our server, and nothing is read or written', async () => {
    const t = serversOf({ cloud: null });
    expect(await t.admit()).toBe(CONFIG);
    expect(t.repo.state).not.toHaveBeenCalled();
    expect(t.repo.tokenGiven).not.toHaveBeenCalled();
    expect(t.http).not.toHaveBeenCalled();
  });

  it('opens on LiveKit Cloud under the limit, is remembered, and the token is noted', async () => {
    const t = serversOf();
    expect(await t.admit()).toBe(CLOUD);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'cloud');
    expect(t.repo.tokenGiven).toHaveBeenCalledWith({ room: ROOM, person: 'p1' });
  });

  it('opens on our server once the month reached 82 hours, asking neither server', async () => {
    const t = serversOf({ repo: repoFake({ used_minutes: FULL }) });
    expect(await t.admit()).toBe(CONFIG);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'local');
    expect(t.repo.tokenGiven).not.toHaveBeenCalled();
    expect(t.http).not.toHaveBeenCalled();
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
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'local');
  });

  it.each([
    [401, 'unauthenticated'],
    [429, 'resource_exhausted'],
    [503, 'unavailable'],
  ])('opens on our server when LiveKit Cloud answers %i', async (status, code) => {
    const t = serversOf({ http: failingOn(CLOUD_HOST, status, code) });
    expect(await t.admit()).toBe(CONFIG);
    expect(t.repo.pin).toHaveBeenCalledWith(ROOM, 'local');
  });

  it('our own server being down does not stop LiveKit Cloud', async () => {
    const t = serversOf({ http: failingOn(LOCAL_HOST, 502, 'unavailable') });
    expect(await t.admit()).toBe(CLOUD);
  });

  it('two first joins at once both follow the stored server', async () => {
    const repo = repoFake();
    repo.pin.mockResolvedValue('local');
    expect(await serversOf({ repo }).admit()).toBe(CONFIG);
  });
});
