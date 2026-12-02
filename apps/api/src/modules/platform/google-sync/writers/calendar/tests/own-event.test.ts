import { describe, expect, it } from 'vitest';
import { GoogleApiError } from '@/modules/platform/google-sync/google-client.port';
import type { GoogleEvent } from '@/modules/platform/google-sync/google-client.port';
import { isGoneError, isLive } from '@/modules/platform/google-sync/writers/calendar/own-event';

const ev = (status: string): GoogleEvent => ({ id: 'e1', status });

describe('own event checks (docs/24 §2.4)', () => {
  it('an event is live unless it is missing or cancelled', () => {
    expect(isLive(ev('confirmed'))).toBe(true);
    expect(isLive(ev('cancelled'))).toBe(false);
    expect(isLive(null)).toBe(false);
  });

  it('only a Google 404 or 410 means the event is already gone', () => {
    expect(isGoneError(new GoogleApiError(404, 'notFound'))).toBe(true);
    expect(isGoneError(new GoogleApiError(410, 'deleted'))).toBe(true);
    expect(isGoneError(new GoogleApiError(500, 'backendError'))).toBe(false);
    expect(isGoneError(new Error('google 404'))).toBe(false);
  });
});
