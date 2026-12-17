import { describe, expect, it } from 'vitest';
import type { ChannelCardsRepo } from '@/modules/teaching/student-channels/cards/channel-cards.repo';
import { ChannelCards } from '@/modules/teaching/student-channels/cards/channel-cards.service';
import type { NewChannelCard } from '@/modules/teaching/student-channels/cards/channel-cards.types';

const LESSON = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const MEETING = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const S1 = '52000000-0000-4000-8000-000000000001';
const S2 = '52000000-0000-4000-8000-000000000002';
const AT = '2026-12-18T08:00:00.000Z';

function cardsWith(v: { lesson?: string[]; carded?: string[]; students?: Record<string, string> }) {
  const inserted: NewChannelCard[] = [];
  const asked: { carded: unknown[]; students: unknown[] } = { carded: [], students: [] };
  const repo = {
    lessonChannelIds: () => Promise.resolve(v.lesson ?? []),
    channelsWithCard: (ids: readonly string[], match: object) => {
      asked.carded.push([ids, match]);
      return Promise.resolve((v.carded ?? []).filter((c) => ids.includes(c)));
    },
    studentChannelIds: (ids: readonly string[]) => {
      asked.students.push(ids);
      return Promise.resolve(ids.flatMap((s) => (v.students?.[s] ? [v.students[s]] : [])));
    },
    insert: (rows: readonly NewChannelCard[]) => {
      inserted.push(...rows);
      return Promise.resolve();
    },
  };
  return { cards: new ChannelCards(repo as unknown as ChannelCardsRepo), inserted, asked };
}

describe('ChannelCards.postOnce', () => {
  const START = '2026-12-18T07:30:00.000Z';
  const card = { type: 'lesson_started', lesson_id: LESSON, starts_at: START, ends_at: AT } as const;

  it('skips every channel that already has this card of this run of the lesson', async () => {
    const { cards, inserted, asked } = cardsWith({ lesson: ['ch-1', 'ch-2'], carded: ['ch-1'] });
    await expect(cards.postOnce({ lessonId: LESSON, card, body: 'b' })).resolves.toBe(1);
    expect(inserted.map((r) => r.channel_id)).toEqual(['ch-2']);
    const match = { type: 'lesson_started', lesson_id: LESSON, starts_at: START };
    expect(asked.carded).toEqual([[['ch-1', 'ch-2'], match]]);
  });

  it('posts nothing the second time, and nothing for a lesson without a channel', async () => {
    const twice = cardsWith({ lesson: ['ch-1'], carded: ['ch-1'] });
    await expect(twice.cards.postOnce({ lessonId: LESSON, card, body: 'b' })).resolves.toBe(0);
    const none = cardsWith({});
    await expect(none.cards.postOnce({ lessonId: LESSON, card, body: 'b' })).resolves.toBe(0);
    expect([...twice.inserted, ...none.inserted]).toEqual([]);
    expect(none.asked.carded).toEqual([]);
  });
});

describe('ChannelCards.postToStudents', () => {
  const card = { type: 'meeting_invite', meeting_id: MEETING, starts_at: null } as const;

  it('posts one system card into each student’s channel', async () => {
    const { cards, inserted } = cardsWith({ students: { [S1]: 'ch-1', [S2]: 'ch-2' } });
    await expect(cards.postToStudents({ studentIds: [S1, S2], card, body: 'm' })).resolves.toBe(2);
    expect(inserted).toEqual(
      ['ch-1', 'ch-2'].map((channel_id) => ({
        channel_id,
        sender_profile_id: null,
        sender_role: 'system',
        kind: 'card',
        card,
        body: 'm',
      })),
    );
  });

  it('a student without a channel is skipped; no students reads nothing', async () => {
    const some = cardsWith({ students: { [S1]: 'ch-1' } });
    await expect(some.cards.postToStudents({ studentIds: [S1, S2], card, body: 'm' })).resolves.toBe(1);
    const none = cardsWith({});
    await expect(none.cards.postToStudents({ studentIds: [], card, body: 'm' })).resolves.toBe(0);
    expect(none.asked.students).toEqual([]);
  });

  it('refuses a card outside the shared contract', async () => {
    const { cards } = cardsWith({ students: { [S1]: 'ch-1' } });
    const bad = { type: 'meeting_invite', meeting_id: 'x', starts_at: null } as const;
    await expect(cards.postToStudents({ studentIds: [S1], card: bad, body: 'm' })).rejects.toThrow();
  });
});
