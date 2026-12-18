import { describe, expect, it } from 'vitest';
import { windowLeft } from './window-left';

const now = new Date('2026-12-18T12:00:00Z');
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

describe('windowLeft: the reply window by the server’s clock', () => {
  it('counts the hours and minutes left of the 24 h since the last inbound message', () => {
    expect(windowLeft(ago(3 * 60 - 15), now)).toEqual({ hours: 21, minutes: 15 });
    expect(windowLeft(ago(1), now)).toEqual({ hours: 23, minutes: 59 });
  });

  it('rounds the minutes down, so it never promises more time than is left', () => {
    const at = new Date(now.getTime() - (24 * 60 - 1) * 60_000 - 30_000).toISOString();
    expect(windowLeft(at, now)).toEqual({ hours: 0, minutes: 0 });
  });

  it('is null once the window has closed: a template only', () => {
    expect(windowLeft(ago(24 * 60), now)).toBeNull();
    expect(windowLeft(ago(3 * 24 * 60), now)).toBeNull();
  });

  it('is null with no inbound message or an unreadable time', () => {
    expect(windowLeft(null, now)).toBeNull();
    expect(windowLeft(undefined, now)).toBeNull();
    expect(windowLeft('not a time', now)).toBeNull();
  });

  it('a message stamped ahead of the clock still leaves at most 24 h', () => {
    expect(windowLeft(ago(-10), now)).toEqual({ hours: 24, minutes: 0 });
  });
});
