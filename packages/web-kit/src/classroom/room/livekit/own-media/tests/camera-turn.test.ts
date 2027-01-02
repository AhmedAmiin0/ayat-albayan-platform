import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cameraTurn } from '@ab/web-kit/classroom/room/livekit/own-media/camera-turn';
import { fakeRoom } from './fake-room.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);

const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0.0.0 Mobile Safari/537.36';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0 Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.1 Safari/605.1.15';

/** This page runs on `ua` with that many cameras. */
function browser(ua: string, cameras: number) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
  const camera = { kind: 'videoinput' };
  const enumerateDevices = () =>
    Promise.resolve([{ kind: 'audioinput' }, ...Array.from({ length: cameras }, () => camera)]);
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { enumerateDevices },
  });
}

async function ready() {
  const { room, cam } = fakeRoom();
  const changed = vi.fn();
  const me = room.localParticipant;
  const turn = cameraTurn(room, changed, async () => {
    await me.setCameraEnabled(false);
    await me.setCameraEnabled(true).catch(() => undefined);
  });
  await me.setCameraEnabled(true);
  await turn.count();
  cam.open.mockClear();
  changed.mockClear();
  return { turn, cam, room, changed };
}

beforeEach(() => browser(ANDROID, 2));
afterEach(() => vi.restoreAllMocks());

describe('cameraTurn: where a camera can be turned', () => {
  it.each([
    { what: 'a phone with a front and a back', ua: ANDROID, cameras: 2, state: 'ready' },
    { what: 'a phone with one camera', ua: ANDROID, cameras: 1, state: 'none' },
    { what: 'a computer with two cameras', ua: WINDOWS, cameras: 2, state: 'none' },
  ])('$what: $state', async ({ ua, cameras, state }) => {
    browser(ua, cameras);
    const { turn } = await ready();
    expect(turn.state()).toBe(state);
  });

  it('an iPad, which calls itself a Mac but is touched', async () => {
    browser(MAC, 2);
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 });
    expect((await ready()).turn.state()).toBe('ready');
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 0 });
    expect((await ready()).turn.state()).toBe('none');
  });

  it('nowhere while the browser will not list its cameras', async () => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined });
    expect((await ready()).turn.state()).toBe('none');
  });
});

describe('cameraTurn.turn', () => {
  it('goes to the back camera and to the front again', async () => {
    const { turn, cam, changed } = await ready();
    await turn.turn();
    await turn.turn();
    expect(cam.open.mock.calls).toEqual([['environment'], ['user']]);
    expect(changed).toHaveBeenCalled();
  });

  it('stays on the chosen side after the camera was closed and opened', async () => {
    const { turn, cam, room } = await ready();
    await turn.turn();
    await room.localParticipant.setCameraEnabled(false);
    await room.localParticipant.setCameraEnabled(true);
    expect(cam.open.mock.calls).toEqual([['environment'], ['environment']]);
  });

  it('a second tap while it turns does nothing', async () => {
    const { turn, cam } = await ready();
    let arrive: () => void = () => undefined;
    cam.open.mockReturnValueOnce(new Promise<void>((ok) => void (arrive = ok)));
    const first = turn.turn();
    expect(turn.state()).toBe('busy');
    await turn.turn();
    arrive();
    await first;
    expect(cam.open).toHaveBeenCalledOnce();
    expect(turn.state()).toBe('ready');
  });

  it('opens nothing while the camera is closed', async () => {
    const { turn, cam, room } = await ready();
    await room.localParticipant.setCameraEnabled(false);
    await turn.turn();
    expect(cam.open).not.toHaveBeenCalled();
  });

  it('a side that does not open: the side before it is back, and the press is told', async () => {
    const { turn, cam } = await ready();
    cam.open.mockRejectedValueOnce(new Error('held'));
    await expect(turn.turn()).rejects.toThrow('held');
    expect(cam.open.mock.calls).toEqual([['environment'], ['user']]);
    expect(cam.own.mediaStreamTrack.readyState).toBe('live');
    expect(turn.state()).toBe('ready');
  });

  it('neither side opens: the camera is off rather than black', async () => {
    const { turn, cam, room } = await ready();
    cam.open.mockRejectedValue(new Error('held'));
    await expect(turn.turn()).rejects.toThrow('held');
    expect(room.localParticipant.isCameraEnabled).toBe(false);
  });
});
