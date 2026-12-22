import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ChannelCardsRepo } from '@/modules/teaching/student-channels/cards/channel-cards.repo';

const LESSON = '00000000-0000-4000-8000-0000000000d1';

describe('ChannelCardsRepo.lessonChannelIds', () => {
  it("reads the lesson's students, then their channels, in two flat trips", async () => {
    const f = fakeDb({
      lesson_students: [{ data: [{ student_id: 's1' }, { student_id: 's2' }] }],
      student_channels: [{ data: [{ id: 'ch-1' }, { id: 'ch-2' }] }],
    });
    await expect(new ChannelCardsRepo(f.db).lessonChannelIds(LESSON)).resolves.toEqual([
      'ch-1',
      'ch-2',
    ]);
    expect(f.trips).toEqual(['lesson_students', 'student_channels']);
  });

  it('asks for no channels when the lesson has no students', async () => {
    const f = fakeDb({ lesson_students: [{ data: [] }] });
    await expect(new ChannelCardsRepo(f.db).lessonChannelIds(LESSON)).resolves.toEqual([]);
    expect(f.trips).toEqual(['lesson_students']);
  });
});

describe('ChannelCardsRepo.insert (index channel_messages_card_once_idx)', () => {
  const row = {
    ...{ channel_id: 'ch-1', sender_profile_id: null, sender_role: 'system' as const },
    ...{ kind: 'card' as const, body: 'b' },
    card: { type: 'lesson_ended' as const, lesson_id: LESSON, minutes: 3 },
  };
  const dup = (constraint: string) => ({
    code: '23505',
    message: `duplicate key value violates unique constraint "${constraint}"`,
  });

  it.each(['channel_messages_card_once_v2_idx', 'channel_messages_card_once_idx'])(
    'a card another delivery already posted is no error (%s)',
    async (index) => {
      const f = fakeDb({ channel_messages: [{ error: dup(index) }] });
      await expect(new ChannelCardsRepo(f.db).insert([row])).resolves.toBeUndefined();
    },
  );

  it('any other failure still fails', async () => {
    const f = fakeDb({
      channel_messages: [{ error: dup('channel_messages_pkey') }, { error: { message: 'down' } }],
    });
    const repo = new ChannelCardsRepo(f.db);
    await expect(repo.insert([row])).rejects.toThrow();
    await expect(repo.insert([row])).rejects.toThrow();
  });
});
