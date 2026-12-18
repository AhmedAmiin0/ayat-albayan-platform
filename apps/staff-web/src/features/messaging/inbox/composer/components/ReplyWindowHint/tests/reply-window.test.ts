import { describe, expect, it } from 'vitest';
import { replyWindowLeft, windowLeftText } from '@/features/messaging/inbox/composer/components/ReplyWindowHint/reply-window-hint.helpers';

const NOW = new Date('2026-12-18T12:00:00Z');
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();

describe('replyWindowLeft: hours and minutes until the 24 h window closes, on the server clock', () => {
  it('a message an hour ago leaves 23 h', () => {
    expect(replyWindowLeft(ago(60), NOW)).toEqual({ hours: 23, minutes: 0 });
  });

  it('2 h 52 min ago leaves 21 h 8 min', () => {
    expect(replyWindowLeft(ago(172), NOW)).toEqual({ hours: 21, minutes: 8 });
  });

  it('rounds a part minute up: never «0 دقيقة» while it is still open', () => {
    const at = new Date(NOW.getTime() - (24 * 60 - 0.5) * 60_000).toISOString();
    expect(replyWindowLeft(at, NOW)).toEqual({ hours: 0, minutes: 1 });
  });

  it('closed at 24 h and after: template only, no hint', () => {
    expect(replyWindowLeft(ago(24 * 60), NOW)).toBeNull();
    expect(replyWindowLeft(ago(30 * 60), NOW)).toBeNull();
  });

  it('no message from them (or an unreadable time): no hint', () => {
    expect(replyWindowLeft(null, NOW)).toBeNull();
    expect(replyWindowLeft('not a time', NOW)).toBeNull();
  });
});

describe('windowLeftText', () => {
  it('fills the hours and the minutes', () => {
    expect(windowLeftText({ hours: 21, minutes: 8 }, 'تبقّى {hours} ساعة و{minutes} دقيقة')).toBe(
      'تبقّى 21 ساعة و8 دقيقة',
    );
  });
});
