import { describe, expect, it } from 'vitest';
import { replyWindow } from './reply-window';

const NOW = '2026-12-18T10:00:00.000Z';
const ago = (ms: number) => new Date(Date.parse(NOW) - ms).toISOString();
const H = 3_600_000;
const M = 60_000;

describe('replyWindow: the 24 h hint («تبقّى N ساعة و M دقيقة»)', () => {
  it('a message an hour and a half ago leaves 22 h 30 min', () => {
    expect(replyWindow(ago(1.5 * H), NOW)).toEqual({
      kind: 'open',
      hoursLeft: 22,
      minutesLeft: 30,
    });
  });

  it('a message just now leaves the whole 24 h', () => {
    expect(replyWindow(NOW, NOW)).toEqual({ kind: 'open', hoursLeft: 24, minutesLeft: 0 });
  });

  it('rounds a part minute up, so an open window never reads 0 h 0 min', () => {
    expect(replyWindow(ago(24 * H - 1_000), NOW)).toEqual({
      kind: 'open',
      hoursLeft: 0,
      minutesLeft: 1,
    });
    expect(replyWindow(ago(2 * H + 30 * M + 1), NOW)).toEqual({
      kind: 'open',
      hoursLeft: 21,
      minutesLeft: 30,
    });
  });

  it.each([
    ['exactly 24 h ago', ago(24 * H)],
    ['more than 24 h ago', ago(30 * H)],
    ['no message from them yet', null],
    ['an unreadable time', 'yesterday'],
  ])('only a template can go out: %s', (_label, last) => {
    expect(replyWindow(last, NOW)).toEqual({ kind: 'template_only' });
  });

  it('an unreadable server time closes it too', () => {
    expect(replyWindow(NOW, 'now')).toEqual({ kind: 'template_only' });
  });
});
