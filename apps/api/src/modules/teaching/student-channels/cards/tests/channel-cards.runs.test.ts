import { describe, expect, it } from 'vitest';
import type { ChannelCardsRepo } from '@/modules/teaching/student-channels/cards/channel-cards.repo';
import { ChannelCards } from '@/modules/teaching/student-channels/cards/channel-cards.service';

const LESSON = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const REOPEN = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const START = '2026-12-18T07:30:00.000Z';

const matchOf = async (card: Parameters<ChannelCards['postOnce']>[0]['card']) => {
  const asked: object[] = [];
  const repo = {
    lessonChannelIds: () => Promise.resolve(['ch-1']),
    channelsWithCard: (_ids: readonly string[], match: object) => {
      asked.push(match);
      return Promise.resolve([]);
    },
    insert: () => Promise.resolve(),
  };
  await new ChannelCards(repo as unknown as ChannelCardsRepo).postOnce({
    lessonId: LESSON,
    card,
    body: 'b',
  });
  return asked[0];
};

describe('ChannelCards.postOnce after a reopen (migration 20261229000110)', () => {
  it('an ended card is once per end: its ended_at joins the run', async () => {
    const card = {
      type: 'lesson_ended',
      lesson_id: LESSON,
      starts_at: START,
      minutes: 9,
      ended_at: START,
    } as const;
    expect(await matchOf(card)).toEqual({
      type: 'lesson_ended',
      lesson_id: LESSON,
      starts_at: START,
      ended_at: START,
    });
  });

  it('an older ended card without ended_at keeps the run only', async () => {
    const card = { type: 'lesson_ended', lesson_id: LESSON, starts_at: START, minutes: 9 } as const;
    expect(await matchOf(card)).toEqual({
      type: 'lesson_ended',
      lesson_id: LESSON,
      starts_at: START,
    });
  });

  it('a reopened card is once per reopen', async () => {
    const card = {
      type: 'lesson_reopened',
      lesson_id: LESSON,
      starts_at: START,
      reopen_id: REOPEN,
    } as const;
    expect(await matchOf(card)).toEqual({
      type: 'lesson_reopened',
      lesson_id: LESSON,
      starts_at: START,
      reopen_id: REOPEN,
    });
  });
});
