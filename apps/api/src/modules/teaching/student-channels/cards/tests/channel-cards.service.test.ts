import { describe, expect, it } from 'vitest';
import type { ChannelCardsRepo } from '@/modules/teaching/student-channels/cards/channel-cards.repo';
import { ChannelCards } from '@/modules/teaching/student-channels/cards/channel-cards.service';
import type { NewChannelCard } from '@/modules/teaching/student-channels/cards/channel-cards.types';

const LESSON = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-18T08:00:00.000Z';

function cardsWith(channels: string[]) {
  const inserted: NewChannelCard[] = [];
  const repo = {
    lessonChannelIds: () => Promise.resolve(channels),
    insert: (rows: readonly NewChannelCard[]) => {
      inserted.push(...rows);
      return Promise.resolve();
    },
  } satisfies Pick<ChannelCardsRepo, 'lessonChannelIds' | 'insert'>;
  return { cards: new ChannelCards(repo as unknown as ChannelCardsRepo), inserted };
}

describe('ChannelCards.post', () => {
  it('posts one system card into every student channel of the lesson', async () => {
    const { cards, inserted } = cardsWith(['ch-1', 'ch-2']);
    const card = { type: 'lesson_started', lesson_id: LESSON, ends_at: AT } as const;
    await expect(cards.post({ lessonId: LESSON, card, body: 'started' })).resolves.toBe(2);
    expect(inserted).toEqual(
      ['ch-1', 'ch-2'].map((channel_id) => ({
        channel_id,
        sender_profile_id: null,
        sender_role: 'system',
        kind: 'card',
        card,
        body: 'started',
      })),
    );
  });

  it('posts nothing for a lesson without a channel', async () => {
    const { cards, inserted } = cardsWith([]);
    const card = { type: 'lesson_ended', lesson_id: LESSON, minutes: 30 } as const;
    await expect(cards.post({ lessonId: LESSON, card, body: 'ended' })).resolves.toBe(0);
    expect(inserted).toEqual([]);
  });

  it('refuses a card outside the shared contract', async () => {
    const { cards } = cardsWith(['ch-1']);
    const card = { type: 'lesson_ended', lesson_id: LESSON, minutes: -5 } as const;
    await expect(cards.post({ lessonId: LESSON, card, body: 'x' })).rejects.toThrow();
  });
});
