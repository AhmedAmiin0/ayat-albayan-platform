import { afterEach, beforeEach, vi } from 'vitest';
import { BOTH_ON, type MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import { ownMedia } from '@ab/web-kit/classroom/room/livekit/own-media';
import { setVisibility } from '@ab/web-kit/classroom/room/livekit/use-room/screen-awake/tests/screen-awake.fixture';
import { fakeRoom } from './fake-room.fixture';

// Test data only: a room with both devices on, whose page comes and goes on fake time.

export const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0.0.0 Mobile Safari/537.36';
export const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0 Safari/537.36';
const LONG_AWAY = 6000;

export const held = new DOMException('held', 'NotReadableError');
export const denied = new DOMException('no', 'NotAllowedError');

export const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
export async function away(ms = LONG_AWAY) {
  setVisibility('hidden');
  await pass(ms);
}
export async function back(ms = 0) {
  setVisibility('visible');
  await pass(ms);
}

let stop: () => void = () => undefined;

export async function inRoom(ua = ANDROID) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
  const { room, cam, mic } = fakeRoom();
  const media = ownMedia(room, vi.fn());
  const lost = vi.fn<(loss: MediaFailure) => void>();
  const staff = vi.fn();
  media.onLost(lost);
  media.onStaff(staff);
  stop = media.stop;
  await media.start(BOTH_ON);
  cam.open.mockClear();
  mic.open.mockClear();
  return { media, cam, mic, lost, staff };
}

/** The system takes the device: its track ends, and livekit-client cannot open it again. */
export const taken = (device: ReturnType<typeof fakeRoom>['cam']) => {
  device.own.mediaStreamTrack.stop();
  device.track.emit('ended');
  device.mute();
};

/** Fake time for a test file, and the page in front of the person again after each test. */
export function onFakeTime() {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    stop();
    setVisibility('visible');
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
}
