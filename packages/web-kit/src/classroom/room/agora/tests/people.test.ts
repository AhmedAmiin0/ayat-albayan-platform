import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoomPresence } from '@ab/web-kit/classroom/room/components/room-types';
import { openRoom } from '@ab/web-kit/classroom/room/agora/testing/agora-room.fixture';
import { aPerson } from '@ab/web-kit/classroom/room/agora/testing/people.builder';
import { sdk, sdkModule } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';
import { t } from '@ab/web-kit/lib/i18n/i18n';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const fake = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return fake.sdkModule;
});

const settle = () => vi.advanceTimersByTimeAsync(1);
const SALMA = aPerson(11, { name: 'سلمى' });

async function connected(others = [SALMA]) {
  const page = openRoom(others);
  await page.connect();
  await settle();
  return page;
}

describe('the people of an Agora room', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('shows each with the name and role of the api, their sound and picture', async () => {
    const { client, tileOf } = await connected();
    const user = client.comes(11);
    client.shows(user, 'audio');
    client.shows(user, 'video');
    await settle();
    expect(tileOf('guest-11')).toMatchObject({
      name: 'سلمى',
      role: 'guest',
      isLocal: false,
      micOn: true,
      hasVideo: true,
      videoRev: user.videoTrack?.media.id,
    });
    expect(user.audioTrack?.play).toHaveBeenCalledOnce();
    client.hides(user, 'audio');
    client.hides(user, 'video');
    expect(tileOf('guest-11')).toMatchObject({ micOn: false, hasVideo: false });
  });

  it('says who joined and left, and who is here', async () => {
    const { room, client } = await connected();
    const seen: RoomPresence[] = [];
    room.onPresence((event) => seen.push(event));
    const user = client.comes(11);
    const who = { identity: 'guest-11', role: 'guest' };
    expect(room.participants()).toEqual([who]);
    client.goes(user);
    expect(room.participants()).toEqual([]);
    expect(seen).toEqual([
      { t: 'joined', who },
      { t: 'left', who },
    ]);
  });

  it('asks for the name of a uid it does not know, and never shows it nameless early', async () => {
    const { api, people, client, keys, tileOf } = await connected([]);
    people.push(SALMA);
    client.comes(11);
    expect(keys()).toEqual(['teacher-1']);
    await settle();
    expect(keys()).toEqual(['teacher-1', 'guest-11']);
    expect(api.people).toHaveBeenCalledTimes(2);
    client.comes(12);
    await vi.advanceTimersByTimeAsync(3000);
    expect(tileOf('agora-12')).toMatchObject({ name: t.classroom.roles.guest, role: null });
  });

  it('lights the ring of whoever speaks, mine too', async () => {
    const { client, tileOf } = await connected();
    client.shows(client.comes(11), 'audio');
    client.emit('volume-indicator', [
      { uid: 1, level: 70 },
      { uid: 11, level: 80 },
    ]);
    expect([tileOf('teacher-1')?.speaking, tileOf('guest-11')?.speaking]).toEqual([true, true]);
  });

  it('shows another’s screen once, with its owner, a board as a board', async () => {
    const { client, people, keys, tileOf } = await connected();
    client.comes(11);
    people[1] = { ...SALMA, screen_kind: 'board' };
    const screen = client.comes(1011);
    client.shows(screen, 'video');
    await settle();
    expect(keys()).toEqual(['teacher-1', 'guest-11', 'guest-11:screen']);
    expect(tileOf('guest-11:screen')).toMatchObject({ kind: 'screen', isBoard: true });
    client.goes(screen);
    expect(keys()).toEqual(['teacher-1', 'guest-11']);
  });

  it('attaches a tile’s picture to its <video>, and takes only its own out', async () => {
    class Stream {
      tracks: unknown[];
      constructor(tracks: unknown[]) {
        this.tracks = tracks;
      }
    }
    vi.stubGlobal('MediaStream', Stream);
    const { room, client } = await connected();
    const user = client.comes(11);
    client.shows(user, 'video');
    await settle();
    const el = document.createElement('video');
    el.play = vi.fn(() => Promise.resolve());
    const detach = room.attachVideo('guest-11', el);
    expect(el.srcObject).toMatchObject({ tracks: [user.videoTrack?.media] });
    const next = room.attachVideo('teacher-1', el);
    detach();
    expect(el.srcObject).not.toBeNull();
    next();
    expect(el.srcObject).toBeNull();
    expect(() => room.attachVideo('nobody', el)()).not.toThrow();
    vi.unstubAllGlobals();
  });

  it('plays the held-back sound on a tap', async () => {
    const { room } = await connected();
    sdk.refusesSound();
    expect(room.snapshot().canPlayAudio).toBe(false);
    sdkModule.resumeAudioContext.mockRejectedValueOnce(new Error('NotAllowedError'));
    await expect(room.startAudio()).rejects.toThrow('NotAllowedError');
    expect(room.snapshot().canPlayAudio).toBe(false);
    await room.startAudio();
    expect(room.snapshot().canPlayAudio).toBe(true);
  });
});
