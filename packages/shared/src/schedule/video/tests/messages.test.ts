import { describe, expect, it } from 'vitest';
import {
  VIDEO_MESSAGE_MAX_BYTES,
  VIDEO_OPEN_MAX_BYTES,
  VIDEO_TOPIC,
  roundPosition,
  videoMessage,
  videoSource,
  type VideoMessage,
} from '..';

// Every field is ASCII, so the JSON length is its byte length.
const bytes = (m: VideoMessage): number => JSON.stringify(m).length;
const LONG = `https://example.com/${'a'.repeat(476)}.mp4`;

const LIVE: VideoMessage[] = [
  { t: 'play', pos: 86_399.9 },
  { t: 'pause', pos: 86_399.9 },
  { t: 'seek', pos: 86_399.9 },
  { t: 'stop' },
  { t: 'tick', pos: 86_399.9, on: false },
  { t: 'perm', student: false },
  { t: 'sync-request' },
];

describe('video messages', () => {
  it('rides its own topic', () => {
    expect(VIDEO_TOPIC).toBe('video');
  });

  it('keeps every live message within 200 bytes', () => {
    LIVE.forEach((m) => expect(bytes(m)).toBeLessThanOrEqual(VIDEO_MESSAGE_MAX_BYTES));
    expect(VIDEO_MESSAGE_MAX_BYTES).toBe(200);
  });

  it('keeps the largest open and sync within 800 bytes', () => {
    const s = { k: 'url' as const, u: LONG };
    expect(bytes({ t: 'open', s, pos: 86_400 })).toBeLessThanOrEqual(VIDEO_OPEN_MAX_BYTES);
    const sync: VideoMessage = { t: 'sync', s, pos: 86_400, on: true, st: true };
    expect(bytes(sync)).toBeLessThanOrEqual(VIDEO_OPEN_MAX_BYTES);
    expect(VIDEO_OPEN_MAX_BYTES).toBe(800);
  });

  it('parses each kind and refuses unknown fields and kinds', () => {
    expect(
      videoMessage.safeParse({ t: 'open', s: { k: 'yt', id: 'dQw4w9WgXcQ' }, pos: 0 }).success,
    ).toBe(true);
    expect(
      videoMessage.safeParse({ t: 'sync', s: null, pos: 0, on: false, st: true }).success,
    ).toBe(true);
    expect(videoMessage.safeParse({ t: 'stop', by: 'x' }).success).toBe(false);
    expect(videoMessage.safeParse({ t: 'rewind' }).success).toBe(false);
  });

  it('refuses positions outside 0–86 400 s or finer than a tenth', () => {
    expect(videoMessage.safeParse({ t: 'seek', pos: -1 }).success).toBe(false);
    expect(videoMessage.safeParse({ t: 'seek', pos: 86_400.1 }).success).toBe(false);
    expect(videoMessage.safeParse({ t: 'seek', pos: 12.34 }).success).toBe(false);
    expect(videoMessage.safeParse({ t: 'seek', pos: 12.3 }).success).toBe(true);
  });

  it('refuses a source that is not a YouTube id or an https link', () => {
    expect(videoSource.safeParse({ k: 'yt', id: 'dQw4w9WgX/Q' }).success).toBe(false);
    expect(videoSource.safeParse({ k: 'url', u: 'http://a.com/v.mp4' }).success).toBe(false);
    expect(videoSource.safeParse({ k: 'url', u: 'javascript:alert(1)' }).success).toBe(false);
    expect(videoSource.safeParse({ k: 'url', u: `${LONG}x` }).success).toBe(false);
    expect(videoSource.safeParse({ k: 'url', u: LONG }).success).toBe(true);
  });
});

describe('roundPosition', () => {
  it('rounds to a tenth and clamps to the allowed range', () => {
    expect(roundPosition(12.345)).toBe(12.3);
    expect(roundPosition(-3)).toBe(0);
    expect(roundPosition(100_000)).toBe(86_400);
    expect(roundPosition(Number.NaN)).toBe(0);
  });
});
