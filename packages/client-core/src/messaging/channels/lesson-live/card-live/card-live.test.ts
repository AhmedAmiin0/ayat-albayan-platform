import { describe, expect, it, vi } from 'vitest';
import { CARD_INSERTS, subscribeCardInserts } from './card-live';
import type { CardRealtimeLike } from './card-live.types';

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const ENDED = { type: 'lesson_ended', lesson_id: LESSON, minutes: 30 };

function fakeRealtime() {
  const fired: { row?: (payload?: unknown) => void; filter?: unknown; topic?: string } = {};
  const channel = {
    on: vi.fn((_type: string, filter: unknown, cb: (payload?: unknown) => void) => {
      fired.filter = filter;
      fired.row = cb;
      return channel;
    }),
    subscribe: vi.fn(() => channel),
  };
  const raw = {
    channel: vi.fn((topic: string) => {
      fired.topic = topic;
      return channel;
    }),
    removeChannel: vi.fn(async () => 'ok'),
  };
  return { realtime: raw as unknown as CardRealtimeLike, raw, fired };
}

describe('subscribeCardInserts: the chat list hears new cards, never polls', () => {
  it('joins new card rows of every readable channel on its own topic', () => {
    const { realtime, fired } = fakeRealtime();
    subscribeCardInserts(realtime, { onCard: vi.fn() });
    expect(fired.filter).toEqual({
      event: 'INSERT',
      schema: 'public',
      table: 'channel_messages',
      filter: 'kind=eq.card',
    });
    expect(fired.filter).toBe(CARD_INSERTS);
    expect(fired.topic).toMatch(/^channel_cards:/);
  });

  it('hands over each card; a row without a known card is ignored', () => {
    const { realtime, fired } = fakeRealtime();
    const onCard = vi.fn();
    subscribeCardInserts(realtime, { onCard });
    fired.row?.({ eventType: 'INSERT', new: { kind: 'card', card: ENDED } });
    fired.row?.({ eventType: 'INSERT', new: { kind: 'card', card: { type: 'unknown' } } });
    fired.row?.();
    expect(onCard.mock.calls).toEqual([[ENDED]]);
  });

  it('the leave removes the channel once', () => {
    const { realtime, raw } = fakeRealtime();
    subscribeCardInserts(realtime, { onCard: vi.fn() })();
    expect(raw.removeChannel).toHaveBeenCalledTimes(1);
  });

  it('no realtime or a throwing client joins nothing and never crashes', () => {
    const none = subscribeCardInserts({} as CardRealtimeLike, { onCard: vi.fn() });
    expect(none).not.toThrow();
    const broken = {
      channel: () => {
        throw new Error('no socket');
      },
      removeChannel: vi.fn(),
    } as unknown as CardRealtimeLike;
    expect(() => subscribeCardInserts(broken, { onCard: vi.fn() })()).not.toThrow();
    expect(broken.removeChannel).not.toHaveBeenCalled();
  });
});
