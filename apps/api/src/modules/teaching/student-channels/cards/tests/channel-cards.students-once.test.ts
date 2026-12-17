import { describe, expect, it } from 'vitest';
import type { ChannelCardsRepo } from '@/modules/teaching/student-channels/cards/channel-cards.repo';
import { ChannelCards } from '@/modules/teaching/student-channels/cards/channel-cards.service';
import type { NewChannelCard } from '@/modules/teaching/student-channels/cards/channel-cards.types';

const MEETING = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const S1 = '52000000-0000-4000-8000-000000000001';
const S2 = '52000000-0000-4000-8000-000000000002';
const card = { type: 'meeting_invite', meeting_id: MEETING, starts_at: null } as const;

function cardsWith(carded: string[]) {
  const inserted: NewChannelCard[] = [];
  const asked: unknown[] = [];
  const repo = {
    studentChannelIds: (ids: readonly string[]) =>
      Promise.resolve(ids.map((s) => (s === S1 ? 'ch-1' : 'ch-2'))),
    channelsWithCard: (ids: readonly string[], match: object) => {
      asked.push(match);
      return Promise.resolve(carded.filter((c) => ids.includes(c)));
    },
    insert: (rows: readonly NewChannelCard[]) => Promise.resolve(void inserted.push(...rows)),
  };
  return { cards: new ChannelCards(repo as unknown as ChannelCardsRepo), inserted, asked };
}

describe('ChannelCards.postToStudentsOnce', () => {
  it('skips a student whose chat already has this meeting’s invite (a redelivered event)', async () => {
    const { cards, inserted, asked } = cardsWith(['ch-1']);
    await expect(cards.postToStudentsOnce({ studentIds: [S1, S2], card, body: 'm' })).resolves.toBe(1);
    expect(inserted.map((r) => r.channel_id)).toEqual(['ch-2']);
    expect(asked).toEqual([{ type: 'meeting_invite', meeting_id: MEETING }]);
  });

  it('no student reads nothing', async () => {
    const { cards, asked } = cardsWith([]);
    await expect(cards.postToStudentsOnce({ studentIds: [], card, body: 'm' })).resolves.toBe(0);
    expect(asked).toEqual([]);
  });
});
