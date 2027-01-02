import { describe, expect, it, vi } from 'vitest';
import { BOTH_ON } from '@ab/web-kit/classroom/room/components/room-types';
import { ownDevices } from '@ab/web-kit/classroom/room/livekit/own-media/own-devices';
import { fakeRoom } from './fake-room.fixture';
import { question } from './question.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);

function opened() {
  const { room, cam, mic } = fakeRoom();
  const told = { changed: vi.fn(), opened: vi.fn(), failed: vi.fn() };
  const over = new AbortController().signal;
  const self = (_device: string, job: () => Promise<void>) => job();
  return { devices: ownDevices(room, { ...told, over, self }), ...told, room, cam, mic };
}

describe('ownDevices.start', () => {
  it('opens the camera while the microphone’s question is still unanswered', async () => {
    const { devices, failed, cam, mic } = opened();
    const { allow } = question(mic);
    const started = devices.start(BOTH_ON);
    await vi.waitFor(() => expect(cam.own.isMuted).toBe(false));
    expect(mic.own.isMuted).toBe(true);
    allow();
    await started;
    expect(mic.own.isMuted).toBe(false);
    expect(failed).not.toHaveBeenCalled();
  });

  it('tells a held camera at once, not only once the microphone was answered', async () => {
    const { devices, failed, cam, mic } = opened();
    const held = new Error('held');
    const { refuse } = question(mic);
    cam.open.mockRejectedValueOnce(held);
    const started = devices.start(BOTH_ON);
    await vi.waitFor(() => expect(failed.mock.calls).toEqual([[{ device: 'cam', error: held }]]));
    const refused = new Error('refused');
    refuse(refused);
    await started;
    expect(failed).toHaveBeenLastCalledWith({ device: 'mic', error: refused });
  });

  it('asks for the microphone and the camera picked in the device check', async () => {
    const { devices, room } = opened();
    await devices.start({ ...BOTH_ON, micId: 'usb', camId: 'back' });
    const { createTracks } = room.localParticipant;
    expect(createTracks).toHaveBeenCalledWith({ audio: { deviceId: 'usb' } });
    expect(createTracks).toHaveBeenCalledWith({ video: { deviceId: 'back' } });
  });
});

describe('ownDevices: pressed while the browser’s question is up', () => {
  it('closed: what is allowed afterwards is let go and never reaches the room', async () => {
    const { devices, room, cam } = opened();
    const { allow } = question(cam);
    const started = devices.start({ mic: false, cam: true });
    await devices.set('cam', false);
    allow();
    await started;
    expect(cam.own.mediaStreamTrack.readyState).toBe('ended');
    expect(room.localParticipant.publishTrack).not.toHaveBeenCalled();
  });

  it('closed and opened again: one question, and the camera is on', async () => {
    const { devices, cam } = opened();
    const { allow } = question(cam);
    const started = devices.start({ mic: false, cam: true });
    await devices.set('cam', false);
    const pressed = devices.set('cam', true);
    allow();
    await Promise.all([started, pressed]);
    expect(cam.open).toHaveBeenCalledOnce();
    expect(cam.own.isMuted).toBe(false);
  });

  it('closed while it goes live: it is closed once it is there', async () => {
    const { devices, room, cam } = opened();
    let arrive: () => void = () => undefined;
    vi.mocked(room.localParticipant.publishTrack).mockImplementationOnce(async () => {
      await new Promise<void>((ok) => void (arrive = ok));
      cam.publish();
      return undefined as never;
    });
    const started = devices.start({ mic: false, cam: true });
    await vi.waitFor(() => expect(room.localParticipant.publishTrack).toHaveBeenCalled());
    await devices.set('cam', false);
    arrive();
    await started;
    expect(cam.own.isMuted).toBe(true);
  });

  it('a track the room does not take is let go, and the press is told', async () => {
    const { devices, room, cam } = opened();
    vi.mocked(room.localParticipant.publishTrack).mockRejectedValueOnce(new Error('no room'));
    await expect(devices.set('cam', true)).rejects.toThrow('no room');
    expect(cam.own.mediaStreamTrack.readyState).toBe('ended');
  });
});

describe('ownDevices.opening: the browser has not answered yet', () => {
  it('holds from the request to the answer, at the join and at a press', async () => {
    const { devices, changed, cam } = opened();
    const first = question(cam);
    expect(devices.opening()).toBe(false);
    const started = devices.start({ mic: false, cam: true });
    expect(devices.opening()).toBe(true);
    first.allow();
    await started;
    expect(devices.opening()).toBe(false);
    expect(changed).toHaveBeenCalledTimes(2);

    await devices.set('cam', false);
    const second = question(cam);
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
