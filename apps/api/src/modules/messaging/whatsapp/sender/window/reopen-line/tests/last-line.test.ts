import { describe, expect, it } from 'vitest';
import {
  answeredLine,
  lastLine,
  onLastLine,
} from '@/modules/messaging/whatsapp/sender/window/reopen-line/last-line';

const at = (chat: string | null, notifications: string | null) => ({
  last_chat_inbound_at: chat,
  last_notifications_inbound_at: notifications,
});
const EARLY = '2026-12-01T08:00:00Z';
const LATE = '2026-12-02T08:00:00Z';

describe('onLastLine', () => {
  it('the notifications number written to last: the chat inbound is dropped', () => {
    expect(onLastLine(at(EARLY, LATE))).toEqual(at(null, LATE));
  });

  it('the chat number written to last, or the same instant: unchanged', () => {
    expect(onLastLine(at(LATE, EARLY))).toEqual(at(LATE, EARLY));
    expect(onLastLine(at(LATE, LATE))).toEqual(at(LATE, LATE));
  });
});

describe('lastLine: the number a closed chat is on', () => {
  it.each([
    ['notifications written last', at(EARLY, LATE), 'notifications'],
    ['only the notifications number', at(null, LATE), 'notifications'],
    ['chat written last', at(LATE, EARLY), 'chat'],
    ['the same instant', at(LATE, LATE), 'chat'],
    ['nothing known', at(null, null), 'chat'],
  ] as const)('%s', (_name, row, line) => {
    expect(lastLine(row)).toBe(line);
  });
});

describe('answeredLine: the number the person answered on after the hold began', () => {
  const since = Date.parse('2026-12-01T12:00:00Z');

  it.each([
    ['an answer on the notifications number', at(EARLY, LATE), 'notifications'],
    ['an answer on the chat number', at(LATE, EARLY), 'chat'],
    ['both answered, notifications last', at('2026-12-02T07:00:00Z', LATE), 'notifications'],
    ['both answered, chat last', at(LATE, '2026-12-02T07:00:00Z'), 'chat'],
    ['both answered at the same instant', at(LATE, LATE), 'chat'],
  ] as const)('%s', (_name, row, line) => {
    expect(answeredLine(row, since)).toBe(line);
  });

  it('no answer after the hold began (or exactly at it): null', () => {
    expect(answeredLine(at(EARLY, EARLY), since)).toBeNull();
    expect(answeredLine(at(null, null), since)).toBeNull();
    const exactly = new Date(since).toISOString();
    expect(answeredLine(at(exactly, exactly), since)).toBeNull();
  });
});
