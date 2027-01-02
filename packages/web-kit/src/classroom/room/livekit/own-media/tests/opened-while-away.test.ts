import { describe, expect, it, vi } from 'vitest';
import { ownMedia } from '@ab/web-kit/classroom/room/livekit/own-media';
import { fakeRoom } from './fake-room.fixture';
import { ANDROID, away, back, onFakeTime, pass, WINDOWS } from './in-room.fixture';
import { question } from './question.fixture';

vi.mock('livekit-client', async () => (await import('./fake-room.fixture')).livekitEvents);
onFakeTime();

/** Left at the browser's question, which is answered `after` ms later behind the page. */
async function answeredAway(after: number, ua = ANDROID) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
  const { room, cam } = fakeRoom();
  const media = ownMedia(room, vi.fn());
  const asked = question(cam);
  const started = media.start({ mic: false, cam: true });
  await away(after);
  asked.allow();
  await started;
  return { media, cam };
}

describe('a camera that opens while the phone’s page is away', () => {
  it.each([1000, 6000])(
    'after %i ms: closed like one that was on, opened on the return',
    async (after) => {
      const { media, cam } = await answeredAway(after);
      expect(cam.own.isMuted).toBe(false);
      await pass(4000);
      expect(cam.own.isMuted).toBe(true);
      await back();
      expect(cam.own.isMuted).toBe(false);
      media.stop();
    },
  );

  it('one back in time finds it open', async () => {
    const { media, cam } = await answeredAway(6000);
    await pass(2000);
    await back(60_000);
    expect(cam.open).toHaveBeenCalledOnce();
    expect(cam.own.isMuted).toBe(false);
    media.stop();
  });

  it('stays on behind another window of a computer', async () => {
    const { media, cam } = await answeredAway(6000, WINDOWS);
    await pass(60_000);
    expect(cam.own.isMuted).toBe(false);
    media.stop();
  });
});
