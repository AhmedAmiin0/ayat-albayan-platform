import { describe, expect, it } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import type { RoomServerState } from '@/modules/teaching/classroom/livekit/servers';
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
const onCloud = (over: Partial<RoomServerState> = {}) =>
  repoFake({ server: 'cloud', quiet: false, ...over });

describe('RoomServers.admit: a room already on LiveKit Cloud', () => {
  it('under the limit nobody is asked and it stays', async () => {
    const t = serversOf({ repo: onCloud({ used_minutes: 10 }) });
    expect(await t.admit()).toBe(CLOUD);
    expect(t.http).not.toHaveBeenCalled();
    expect(t.repo.tokenGiven).toHaveBeenCalled();
  });

  it('a running lesson stays after the limit', async () => {
    const repo = onCloud({ used_minutes: FULL, quiet: true });
    const t = serversOf({ repo, http: peopleOn(CLOUD_HOST) });
    expect(await t.admit()).toBe(CLOUD);
    expect(repo.moveToLocal).not.toHaveBeenCalled();
  });

  it('after the limit an empty one stays while someone may still be on the way in', async () => {
    const repo = onCloud({ used_minutes: FULL, others_waiting: true });
    expect(await serversOf({ repo }).admit()).toBe(CLOUD);
  });

  it('after the limit a quiet one moves to our server', async () => {
    const repo = onCloud({ used_minutes: FULL, quiet: true });
    expect(await serversOf({ repo }).admit()).toBe(CONFIG);
    expect(repo.moveToLocal).toHaveBeenCalledWith(ROOM);
    expect(repo.tokenGiven).not.toHaveBeenCalled();
  });

  it('one failed answer about who is inside does not move it', async () => {
    const repo = onCloud({ used_minutes: FULL, quiet: true });
    const http = failingOn(CLOUD_HOST, 503, 'unavailable');
    expect(await serversOf({ repo, http }).admit()).toBe(CLOUD);
  });

  it('someone who could not get in there comes back to our server, under the limit too', async () => {
    const repo = onCloud({ tried: true });
    expect(await serversOf({ repo }).admit()).toBe(CONFIG);
    expect(repo.moveToLocal).toHaveBeenCalledWith(ROOM);
  });

  it('…but not to our server while that one is down', async () => {
    const repo = onCloud({ tried: true });
    const http = failingOn(LOCAL_HOST, 502, 'unavailable');
    expect(await serversOf({ repo, http }).admit()).toBe(CLOUD);
    expect(repo.moveToLocal).not.toHaveBeenCalled();
  });

  it('one lost answer does not part them from who is inside; two do let them out', async () => {
    const repo = onCloud({ tried: true });
    const http = peopleOn(CLOUD_HOST);
    const lost = failingOn(CLOUD_HOST, 503, 'unavailable');
    http.mockImplementationOnce(lost).mockImplementationOnce(lost);
    expect(await serversOf({ repo, http }).admit()).toBe(CLOUD);
    expect(await serversOf({ repo, http: lost }).admit()).toBe(CONFIG);
  });

  it('«always LiveKit Cloud» never leaves it', async () => {
    const t = serversOf({
      repo: onCloud({ tried: true, quiet: true }),
      settings: { classroom_server: 'cloud' },
    });
    expect(await t.admit()).toBe(CLOUD);
    expect(t.http).not.toHaveBeenCalled();
  });

  it('a move made while the token was being given wins', async () => {
    const repo = onCloud();
    repo.serverOf.mockResolvedValue('local');
    expect(await serversOf({ repo }).admit()).toBe(CONFIG);
  });
});

describe('RoomServers.admit: a room already on our server', () => {
  it('never goes to LiveKit Cloud', async () => {
    const repo = repoFake({ server: 'local' });
    const t = serversOf({ repo, settings: { classroom_server: 'cloud' } });
    expect(await t.admit()).toBe(CONFIG);
    expect(repo.pin).not.toHaveBeenCalled();
    expect(t.http).not.toHaveBeenCalled();
  });
});
