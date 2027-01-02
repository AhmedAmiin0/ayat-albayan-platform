import { afterEach, describe, expect, it, vi } from 'vitest';
import { ENGINE_LOAD_MS } from '@ab/web-kit/classroom/room/engine/lazy-room';
import { loading, TOKEN, URL } from './loading-room.fixture';

afterEach(() => vi.useRealTimers());

describe('lazyRoom: before the SDK is here', () => {
  it('reads as a room still connecting, with nobody in it', () => {
    const { room } = loading();
    expect(room.snapshot()).toMatchObject({ status: 'connecting', signalled: false, tiles: [] });
    expect(room.participants()).toEqual([]);
  });

  it('connects the engine with the same url, token and devices once it arrives', async () => {
    const { room, client, arrive } = loading();
    const media = { mic: true, cam: false };
    const joined = room.connect(URL, TOKEN, media);
    expect(client.connect).not.toHaveBeenCalled();
    arrive();
    await joined;
    expect(client.connect).toHaveBeenCalledWith(URL, TOKEN, media);
  });

  it('gives listeners hooked up early everything the engine reports later', async () => {
    const { room, client, arrive } = loading();
    const seen = { snap: vi.fn(), data: vi.fn(), moderated: vi.fn(), presence: vi.fn() };
    const failed = vi.fn();
    const lost = vi.fn();
    room.onFailed(failed);
    room.onLost(lost);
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
    client.fail({ device: 'mic', error: 'denied' });
    client.lose({ device: 'cam', error: 'held' });
    expect(failed.mock.calls).toEqual([[{ device: 'mic', error: 'denied' }]]);
    expect(lost.mock.calls).toEqual([[{ device: 'cam', error: 'held' }]]);
    expect(seen.snap).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'connected' }));
    expect(seen.data).toHaveBeenCalledWith(packet);
    expect(seen.moderated).toHaveBeenCalledWith({ source: 'microphone' });
    expect(seen.presence).toHaveBeenCalledWith({ t: 'joined', who });
    expect(room.participants()).toEqual([who]);
  });

  it('turns the engine’s camera once it is here', async () => {
    const { room, client, arrive } = loading();
    const turned = room.turnCamera();
    expect(client.turnCamera).not.toHaveBeenCalled();
    arrive();
    await turned;
    expect(client.turnCamera).toHaveBeenCalledOnce();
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

  it('a download that stalls fails the join too, and is not opened if it ends later', async () => {
    vi.useFakeTimers();
    const { room, make, arrive } = loading();
    const joined = expect(room.connect(URL, TOKEN)).rejects.toMatchObject({
      reasonName: 'EngineLoad',
    });
    await vi.advanceTimersByTimeAsync(ENGINE_LOAD_MS);
    await joined;
    arrive();
    await vi.runAllTimersAsync();
    expect(make).not.toHaveBeenCalled();
  });

  it('a tap that waited for an SDK that never came is dropped: the join reports it', async () => {
    const { room, fail } = loading();
    const joined = room.connect(URL, TOKEN).catch(() => 'reported');
    const taps = [room.setMic(true), room.setCamera(true), room.startAudio()];
    fail(new TypeError('offline'));
    await expect(Promise.all(taps)).resolves.toBeDefined();
    await expect(joined).resolves.toBe('reported');
  });
});
