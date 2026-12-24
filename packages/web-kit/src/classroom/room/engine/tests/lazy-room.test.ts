import { describe, expect, it, vi } from 'vitest';
import type { RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import { lazyRoom } from '@ab/web-kit/classroom/room/engine/lazy-room';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';

const URL = 'wss://lk.test';
const TOKEN = 'tok';

/** An engine whose SDK arrives only when the test says so. */
function loading() {
  const client = fakeClient({ status: 'connecting' });
  const make = vi.fn(() => client);
  let arrive: () => void = () => undefined;
  let fail: (cause: unknown) => void = () => undefined;
  const sdk = new Promise<() => RoomClient>((ok, no) => {
    arrive = () => ok(make);
    fail = no;
  });
  return { room: lazyRoom(() => sdk), client, make, arrive, fail };
}

describe('lazyRoom: before the SDK is here', () => {
  it('reads as a room still connecting, with nobody in it', () => {
    const { room } = loading();
    expect(room.snapshot()).toMatchObject({ status: 'connecting', signalled: false, tiles: [] });
    expect(room.participants()).toEqual([]);
  });

  it('connects the engine with the same url, token and devices once it arrives', async () => {
    const { room, client, arrive } = loading();
    const media = { mic: true, cam: false };
    const failure = { device: 'mic' as const, error: new Error('denied') };
    client.connect.mockResolvedValue([failure]);
    const joined = room.connect(URL, TOKEN, media);
    expect(client.connect).not.toHaveBeenCalled();
    arrive();
    await expect(joined).resolves.toEqual([failure]);
    expect(client.connect).toHaveBeenCalledWith(URL, TOKEN, media);
  });

  it('gives listeners hooked up early everything the engine reports later', async () => {
    const { room, client, arrive } = loading();
    const seen = { snap: vi.fn(), data: vi.fn(), moderated: vi.fn(), presence: vi.fn() };
    room.subscribe(seen.snap);
    room.onData(seen.data);
    room.onModerated(seen.moderated);
    room.onPresence(seen.presence);
    arrive();
    await room.connect(URL, TOKEN);
    const who = { identity: 'sara', role: null };
    const packet = { bytes: new Uint8Array([1]), topic: 'chat', from: who };
    client.push({ status: 'connected' });
    client.receive(packet);
    client.moderate({ source: 'microphone' });
    client.presence({ t: 'joined', who });
    expect(seen.snap).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'connected' }));
    expect(seen.data).toHaveBeenCalledWith(packet);
    expect(seen.moderated).toHaveBeenCalledWith({ source: 'microphone' });
    expect(seen.presence).toHaveBeenCalledWith({ t: 'joined', who });
    expect(room.participants()).toEqual([who]);
  });

  it('applies a mic tap made while the SDK was still on its way', async () => {
    const { room, client, arrive } = loading();
    const tapped = room.setMic(false);
    arrive();
    await tapped;
    expect(client.setMic).toHaveBeenCalledWith(false);
  });

  it('leaving ends the room and never opens the engine', async () => {
    const { room, make, arrive } = loading();
    const snaps = vi.fn();
    room.subscribe(snaps);
    const joined = room.connect(URL, TOKEN);
    room.disconnect();
    expect(snaps).toHaveBeenCalledWith(expect.objectContaining({ status: 'ended' }));
    expect(room.snapshot().status).toBe('ended');
    arrive();
    await expect(joined).rejects.toMatchObject({ reasonName: 'Cancelled' });
    expect(make).not.toHaveBeenCalled();
  });

  it('an SDK that cannot be loaded fails the join, by its own reason', async () => {
    const { room, fail } = loading();
    const joined = room.connect(URL, TOKEN);
    const cause = new TypeError('Failed to fetch dynamically imported module');
    fail(cause);
    await expect(joined).rejects.toMatchObject({ reasonName: 'EngineLoad', cause });
  });
});

describe('lazyRoom: once the SDK is here', () => {
  it('passes a tap on in the same tick, while the browser still counts it as a tap', async () => {
    const { room, client, arrive } = loading();
    arrive();
    await room.connect(URL, TOKEN);
    void room.setShare(true);
    void room.startAudio();
    expect(client.setShare).toHaveBeenCalledWith(true);
    expect(client.startAudio).toHaveBeenCalledOnce();
  });

  it('hands every other call to the engine, and stops telling a listener that left', async () => {
    const { room, client, arrive } = loading();
    arrive();
    await room.connect(URL, TOKEN);
    const bytes = new Uint8Array([7]);
    await room.setCamera(true);
    await room.setBoardTrack(null);
    await room.sendData(bytes, { topic: 'board' });
    expect(client.setCamera).toHaveBeenCalledWith(true);
    expect(client.setBoardTrack).toHaveBeenCalledWith(null);
    expect(client.sendData).toHaveBeenCalledWith(bytes, { topic: 'board' });
    const gone = vi.fn();
    room.subscribe(gone)();
    client.push({ status: 'reconnecting' });
    expect(gone).not.toHaveBeenCalled();
    expect(room.snapshot().status).toBe('reconnecting');
    room.disconnect();
    expect(client.disconnect).toHaveBeenCalledOnce();
  });

  it('shows and hides a tile through the engine', async () => {
    const { room, client, arrive } = loading();
    const detach = vi.fn();
    const attach = vi.spyOn(client, 'attachVideo').mockReturnValue(detach);
    const el = document.createElement('video');
    expect(room.attachVideo('sara', el)).toBeTypeOf('function');
    expect(attach).not.toHaveBeenCalled();
    arrive();
    await room.connect(URL, TOKEN);
    room.attachVideo('sara', el)();
    expect(attach).toHaveBeenCalledWith('sara', el);
    expect(detach).toHaveBeenCalledOnce();
  });
});
