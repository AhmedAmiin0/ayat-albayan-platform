import { describe, expect, it, vi } from 'vitest';
import { BOTH_ON } from '@ab/web-kit/classroom/room/components/room-types';
import { ownMedia } from '@ab/web-kit/classroom/room/livekit/own-media';
import { fakeRoom } from './fake-room.fixture';
import { held, inRoom, onFakeTime, pass } from './in-room.fixture';
import { question } from './question.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);
onFakeTime();

describe('a room that is over while the camera turns', () => {
  it('asks the browser for no camera again when the other side does not open', async () => {
    const { media, cam } = await inRoom();
    const back = question(cam);
    const turned = media.turnCamera().catch(() => undefined);
    media.stop();
    back.refuse(held);
    await turned;
    expect(cam.open.mock.calls).toEqual([['environment']]);
  });

  it('drops a press that waited for the turn', async () => {
    const { media, cam } = await inRoom();
    const back = question(cam);
    const turned = media.turnCamera();
    const closed = media.press('cam', false);
    const opened = media.press('cam', true);
    media.stop();
    back.allow();
    await Promise.all([turned, closed, opened]);
    expect(cam.open).toHaveBeenCalledOnce();
    expect(cam.own.mediaStreamTrack.readyState).toBe('ended');
  });
});

describe('a room that is over while the browser’s question is up', () => {
  it.each(['mic', 'cam'] as const)(
    '%s: what is allowed afterwards is let go at once',
    async (d) => {
      const { room, ...devices } = fakeRoom();
      const media = ownMedia(room, vi.fn());
      const asked = question(devices[d]);
      const started = media.start(BOTH_ON);
      media.stop();
      asked.allow();
      await started;
      expect(devices[d].own.mediaStreamTrack.readyState).toBe('ended');
      expect(devices[d].own.published).toBe(false);
    },
  );

  it('a refusal nobody waits for any more is told to nobody', async () => {
    const { room, cam } = fakeRoom();
    const media = ownMedia(room, vi.fn());
    const failed = vi.fn();
    media.onFailed(failed);
    await media.press('cam', false);
    const asked = question(cam);
    const pressed = media.press('cam', true);
    media.stop();
    asked.refuse(held);
    await expect(pressed).resolves.toBeUndefined();
    await media.start(BOTH_ON);
    await pass(60_000);
    expect(failed).not.toHaveBeenCalled();
    expect(cam.open).toHaveBeenCalledOnce();
  });
});

describe('a room that is over while a device goes live', () => {
  it('stops the track that was still on its way to the room', async () => {
    const { room, cam } = fakeRoom();
    const media = ownMedia(room, vi.fn());
    let arrive: () => void = () => undefined;
    vi.mocked(room.localParticipant.publishTrack).mockReturnValueOnce(
      new Promise((ok) => void (arrive = () => ok(undefined as never))),
    );
    const started = media.start({ mic: false, cam: true });
    await vi.waitFor(() => expect(cam.own.mediaStreamTrack.readyState).toBe('live'));
    media.stop();
    expect(cam.own.mediaStreamTrack.readyState).toBe('ended');
    arrive();
    await started;
  });
});
