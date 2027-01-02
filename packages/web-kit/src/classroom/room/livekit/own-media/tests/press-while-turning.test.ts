import { describe, expect, it, vi } from 'vitest';
import { BOTH_ON } from '@ab/web-kit/classroom/room/components/room-types';
import { ownMedia } from '@ab/web-kit/classroom/room/livekit/own-media';
import { fakeRoom } from './fake-room.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);

/** A camera that is turning until the test lets the other side open, or fail. */
async function turning() {
  const { room, cam } = fakeRoom();
  const media = ownMedia(room, vi.fn());
  await media.start(BOTH_ON);
  let end: { open: () => void; fail: (error: Error) => void } = { open: vi.fn(), fail: vi.fn() };
  cam.open.mockReturnValueOnce(new Promise<void>((open, fail) => void (end = { open, fail })));
  const turned = media.turnCamera();
  return { media, cam, turned, end };
}

// livekit-client would open the other side behind a camera closed meanwhile, with its light on.
describe('a camera closed while it turns', () => {
  it('is closed once the other side is open, and never left running', async () => {
    const { media, cam, turned, end } = await turning();
    const closed = media.press('cam', false);
    expect(cam.own.isMuted).toBe(false);
    end.open();
    await Promise.all([turned, closed]);
    expect(cam.own.isMuted).toBe(true);
    expect(cam.own.mediaStreamTrack.readyState).toBe('ended');
  });

  it('is closed after a turn that failed too', async () => {
    const { media, cam, turned, end } = await turning();
    const closed = media.press('cam', false);
    end.fail(new Error('held'));
    await expect(turned).rejects.toThrow('held');
    await closed;
    expect(cam.own.isMuted).toBe(true);
  });
});

describe('a camera closed while it goes live', () => {
  it('is closed once it is there, by the person and not by the staff', async () => {
    const { room, cam } = fakeRoom();
    const media = ownMedia(room, vi.fn());
    const staff = vi.fn();
    media.onStaff(staff);
    let arrive: () => void = () => undefined;
    vi.mocked(room.localParticipant.publishTrack).mockImplementationOnce(async () => {
      await new Promise<void>((ok) => void (arrive = ok));
      cam.publish();
      return undefined as never;
    });
    const started = media.start({ mic: false, cam: true });
    await vi.waitFor(() => expect(room.localParticipant.publishTrack).toHaveBeenCalled());
    await media.press('cam', false);
    arrive();
    await started;
    expect(cam.own.isMuted).toBe(true);
    expect(staff).not.toHaveBeenCalled();
  });
});
