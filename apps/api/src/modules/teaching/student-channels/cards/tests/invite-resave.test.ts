import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ChannelCards } from '@/modules/teaching/student-channels/cards/channel-cards.service';
import { ChannelCardsRepo } from '@/modules/teaching/student-channels/cards/channel-cards.repo';

const MEETING = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const START = '2026-12-21T09:00:00+00:00';
const card = { type: 'meeting_invite' as const, meeting_id: MEETING, starts_at: null };

describe('ChannelCardsRepo.invitedStudents', () => {
  it('the start and every student ever invited, a cancelled invitee too: their card is there', async () => {
    const invitees = [
      { student_id: 's1', kind: 'student' },
      { student_id: null, kind: 'staff' },
      { student_id: null, kind: 'phone' },
    ];
    const f = fakeDb({ meetings: [{ data: { starts_at: START, invitees } }] });
    const found = await new ChannelCardsRepo(f.db).invitedStudents(MEETING);
    expect(found).toEqual({ starts_at: START, studentIds: ['s1'] });
    expect(f.calls.some((c) => c.args.includes('status'))).toBe(false);
  });

  it('null for a meeting gone', async () => {
    const f = fakeDb({ meetings: [{ data: null }] });
    expect(await new ChannelCardsRepo(f.db).invitedStudents(MEETING)).toBeNull();
  });
});

describe('ChannelCards.resaveInvite', () => {
  it('updates only this meeting’s invite cards in those students’ chats', async () => {
    const f = fakeDb({ student_channels: [{ data: [{ id: 'c1' }] }], channel_messages: [{}] });
    const cards = new ChannelCards(new ChannelCardsRepo(f.db));
    await cards.resaveInvite({ studentIds: ['s1'], card });
    expect(f.argsOf('channel_messages', 'update')).toEqual([{ card }]);
    expect(f.argsOf('channel_messages', 'in')).toEqual(['channel_id', ['c1']]);
    expect(f.argsOf('channel_messages', 'eq')).toEqual(['kind', 'card']);
    expect(f.argsOf('channel_messages', 'contains')).toEqual([
      'card',
      { type: 'meeting_invite', meeting_id: MEETING },
    ]);
    expect(f.argsOf('channel_messages', 'insert')).toBeUndefined();
  });

  it('no student invitee, or none with a chat: nothing is written', async () => {
    const none = fakeDb({});
    await new ChannelCards(new ChannelCardsRepo(none.db)).resaveInvite({ studentIds: [], card });
    expect(none.trips).toEqual([]);
    const chatless = fakeDb({ student_channels: [{ data: [] }] });
    const cards = new ChannelCards(new ChannelCardsRepo(chatless.db));
    await cards.resaveInvite({ studentIds: ['s1'], card });
    expect(chatless.trips).toEqual(['student_channels']);
  });
});
