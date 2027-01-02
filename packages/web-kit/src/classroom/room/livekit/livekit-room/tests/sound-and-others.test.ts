import { describe, expect, it, vi } from 'vitest';
import { createLivekitRoom } from '@ab/web-kit/classroom/room/livekit/livekit-room/livekit-room';
import { prepareRoom } from './livekit-module.fixture';

vi.mock('livekit-client', async () => (await import('./livekit-module.fixture')).livekitModule);

const MARYAM = { identity: 'maryam' };

/** Another person's track, as livekit-client hands it over. */
function trackOf(kind: 'audio' | 'video') {
  const el = document.createElement(kind);
  document.body.append(el);
  const track = { kind, sid: 'T1', attach: vi.fn(() => el), detach: vi.fn(() => [el]) };
  return { track, el };
}

describe('createLivekitRoom: the others', () => {
  it('plays another’s voice as it arrives, and takes its element away with it', () => {
    const { emit } = prepareRoom([MARYAM]);
    createLivekitRoom();
    const { track, el } = trackOf('audio');
    emit('TrackSubscribed', track, {}, MARYAM);
    expect(track.attach).toHaveBeenCalledOnce();
    emit('TrackUnsubscribed', track, {}, MARYAM);
    expect(el.isConnected).toBe(false);
  });

  it('leaves another’s picture to the tile that shows it', () => {
    const { emit } = prepareRoom([MARYAM]);
    createLivekitRoom();
    const { track } = trackOf('video');
    emit('TrackSubscribed', track, {}, MARYAM);
    expect(track.attach).not.toHaveBeenCalled();
  });

  it('marks who speaks and lists who is inside', () => {
    const { emit } = prepareRoom([MARYAM]);
    const client = createLivekitRoom();
    emit('ActiveSpeakersChanged', [MARYAM]);
    const speaking = client.snapshot().tiles.filter((tile) => tile.speaking);
    expect(speaking.map((tile) => tile.identity)).toEqual(['maryam']);
    expect(client.participants()).toEqual([{ identity: 'maryam', role: null }]);
  });
});

describe('createLivekitRoom: sharing and sound', () => {
  function sharing() {
    const fake = prepareRoom();
    const share = vi.fn(() => Promise.resolve());
    const publish = vi.fn(() => Promise.resolve());
    const startAudio = vi.fn(() => Promise.resolve());
    Object.assign(fake.room, { startAudio });
    Object.assign(fake.room.localParticipant, {
      setScreenShareEnabled: share,
      publishTrack: publish,
      unpublishTrack: vi.fn(() => Promise.resolve()),
    });
    return { client: createLivekitRoom(), share, publish, startAudio };
  }

  it('shares and stops the screen, and plays the sound on a tap', async () => {
    const { client, share, startAudio } = sharing();
    const seen = vi.fn();
    const off = client.subscribe(seen);
    await client.setShare(true);
    await client.setShare(false);
    expect(share.mock.calls).toEqual([[true], [false]]);
    await client.startAudio();
    expect(startAudio).toHaveBeenCalledOnce();
    const told = seen.mock.calls.length;
    off();
    await client.startAudio();
    expect(seen).toHaveBeenCalledTimes(told);
  });

  it('stops the shared board before it shares the screen', async () => {
    const fake = prepareRoom();
    const order: string[] = [];
    const told = (what: string) => vi.fn(async () => void order.push(what));
    const board = { source: 'screen_share', trackName: 'board', isMuted: false };
    Object.defineProperties(fake.room.localParticipant, {
      isScreenShareEnabled: { value: true },
      trackPublications: { value: new Map([['b', board]]) },
      publishTrack: { value: told('board on') },
      unpublishTrack: { value: told('board off') },
      setScreenShareEnabled: { value: told('screen') },
    });
    const client = createLivekitRoom();
    await client.setBoardTrack(new EventTarget() as MediaStreamTrack);
    expect(client.snapshot().boardShareOn).toBe(true);
    order.length = 0;
    await client.setShare(true);
    expect(order).toEqual(['board off', 'screen']);
  });

  it('a room that ends without a reason has simply ended', () => {
    const { emit } = prepareRoom();
    const client = createLivekitRoom();
    emit('Disconnected');
    expect(client.snapshot().status).toBe('ended');
  });

  it('a tile nobody is behind shows nothing, and still gives its way back', () => {
    const { client } = sharing();
    expect(client.attachVideo('nobody', document.createElement('video'))).not.toThrow();
  });
});
