import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createLivekitRoom } from '@ab/web-kit/classroom/room/livekit/livekit-room/livekit-room';
import { prepareRoom } from './livekit-module.fixture';

vi.mock('livekit-client', async () => (await import('./livekit-module.fixture')).livekitModule);

/** A connected room over the fake livekit side. */
async function joined(before: (fake: ReturnType<typeof prepareRoom>) => void = () => undefined) {
  const fake = prepareRoom();
  before(fake);
  const client = createLivekitRoom();
  const connecting = client.connect('wss://x', 'tok');
  return { ...fake, client, connecting };
}

beforeEach(() => vi.useRealTimers());

describe('createLivekitRoom: one’s own camera', () => {
  it('says while the browser’s question waits, and no longer once it was answered', async () => {
    let allow: () => void = () => undefined;
    const { client, connecting } = await joined(({ mic }) =>
      mic.open.mockReturnValueOnce(new Promise<void>((ok) => void (allow = ok))),
    );
    await vi.waitFor(() => expect(client.snapshot().opening).toBe(true));
    allow();
    await connecting;
    expect(client.snapshot().opening).toBe(false);
  });

  it('a held camera is told while the microphone’s question still waits', async () => {
    const error = new DOMException('held', 'NotReadableError');
    const { client } = await joined(({ mic, cam }) => {
      mic.open.mockReturnValueOnce(new Promise<void>(() => undefined));
      cam.open.mockRejectedValueOnce(error);
    });
    const failed = vi.fn();
    client.onFailed(failed);
    await vi.waitFor(() => expect(failed).toHaveBeenCalledWith({ device: 'cam', error }));
  });

  it('a room the server ends stops the tries to open a lost camera', async () => {
    vi.useFakeTimers();
    const { connecting, cam, emit } = await joined();
    await connecting;
    cam.open.mockClear();
    cam.track.emit('ended');
    cam.mute();
    emit('Disconnected', 'removed');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(cam.open).not.toHaveBeenCalled();
  });

  it('tells a device that stopped by itself, and keeps the staff out of it', async () => {
    vi.useFakeTimers();
    const { client, connecting, cam } = await joined();
    await connecting;
    const lost = vi.fn();
    const moderated = vi.fn();
    client.onLost(lost);
    client.onModerated(moderated);
    const error = new DOMException('held', 'NotReadableError');
    cam.open.mockRejectedValue(error);
    cam.track.emit('ended');
    cam.mute();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(lost).toHaveBeenCalledWith({ device: 'cam', error });
    expect(moderated).not.toHaveBeenCalled();
  });

  it('a press and a turn reach the camera; a closed room opens nothing again', async () => {
    vi.useFakeTimers();
    const { client, connecting, cam } = await joined();
    await connecting;
    await client.turnCamera();
    expect(cam.open).toHaveBeenLastCalledWith('environment');
    await client.setCamera(false);
    expect(cam.own.isMuted).toBe(true);
    await client.setCamera(true);
    cam.open.mockClear();
    cam.track.emit('ended');
    cam.mute();
    client.disconnect();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(cam.open).not.toHaveBeenCalled();
  });
});
