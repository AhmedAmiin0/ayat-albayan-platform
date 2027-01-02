import { describe, expect, it, vi } from 'vitest';
import { BOTH_ON } from '@ab/web-kit/classroom/room/components/room-types';
import { ownDevices } from '@ab/web-kit/classroom/room/livekit/own-media/own-devices';
import { fakeRoom } from './fake-room.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);

/** A question of the browser nobody has answered yet. */
function question() {
  let allow: () => void = () => undefined;
  const asked = new Promise<void>((ok) => void (allow = ok));
  return { asked, allow: () => allow() };
}

function opened() {
  const { room, cam, mic } = fakeRoom();
  const changed = vi.fn();
  return { devices: ownDevices(room, changed), changed, cam, mic };
}

describe('ownDevices.start', () => {
  it('opens the camera while the microphone’s question is still unanswered', async () => {
    const { devices, cam, mic } = opened();
    const { asked, allow } = question();
    mic.open.mockReturnValueOnce(asked);
    const started = devices.start(BOTH_ON);
    await vi.waitFor(() => expect(cam.own.isMuted).toBe(false));
    expect(mic.own.isMuted).toBe(true);
    allow();
    expect(await started).toEqual([]);
  });

  it('names each device that did not open, microphone first', async () => {
    const { devices, cam, mic } = opened();
    const [held, refused] = [new Error('held'), new Error('refused')];
    cam.open.mockRejectedValueOnce(held);
    mic.open.mockRejectedValueOnce(refused);
    expect(await devices.start(BOTH_ON)).toEqual([
      { device: 'mic', error: refused },
      { device: 'cam', error: held },
    ]);
  });
});

describe('ownDevices.opening: the browser has not answered yet', () => {
  it('holds from the request to the answer, at the join and at a press', async () => {
    const { devices, changed, cam } = opened();
    const first = question();
    cam.open.mockReturnValueOnce(first.asked);
    expect(devices.opening()).toBe(false);
    const started = devices.start({ mic: false, cam: true });
    expect(devices.opening()).toBe(true);
    first.allow();
    await started;
    expect(devices.opening()).toBe(false);
    expect(changed).toHaveBeenCalledTimes(2);

    await devices.set('cam', false);
    const second = question();
    cam.open.mockReturnValueOnce(second.asked);
    const pressed = devices.set('cam', true);
    expect(devices.opening()).toBe(true);
    second.allow();
    await pressed;
    expect(devices.opening()).toBe(false);
  });

  it('ends with a refusal too, and closing a device asks nothing', async () => {
    const { devices, cam } = opened();
    cam.open.mockRejectedValueOnce(new Error('refused'));
    await expect(devices.set('cam', true)).rejects.toThrow('refused');
    expect(devices.opening()).toBe(false);
    void devices.set('mic', false);
    expect(devices.opening()).toBe(false);
  });
});
