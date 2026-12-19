import { describe, expect, it, vi } from 'vitest';
import { startApp } from '@ab/web-kit/boot/start-app';
import { roomEventsOn } from '@ab/web-kit/classroom/room/livekit/room-events/room-events-switch';

vi.mock('@ab/web-kit/lib/i18n/locale-strings', () => ({
  loadLocaleStrings: () => new Promise(() => undefined),
}));

describe('startApp', () => {
  it('turns the room trace on for the running app', () => {
    expect(roomEventsOn()).toBe(false);
    startApp(() => Promise.resolve());
    expect(roomEventsOn()).toBe(true);
  });
});
