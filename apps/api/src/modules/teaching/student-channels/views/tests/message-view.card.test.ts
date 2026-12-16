import { describe, expect, it } from 'vitest';
import { messageRow } from '@/modules/teaching/student-channels/channel.fakes';
import { roleOf, toMessageView } from '@/modules/teaching/student-channels/views/message-view';

const LESSON = 'b1000000-0000-4000-8000-000000000001';
const card = { type: 'lesson_ended', lesson_id: LESSON, minutes: 45 };
const ctx = { me: 'p-t1', names: new Map([['p-g', 'أم سلمى +201001234567']]) };
const cardRow = messageRow({
  ...{ id: 'm5', body: 'انتهت الحلقة', sender_profile_id: null, sender_role: 'system' },
  ...{ kind: 'card', card },
});

describe('a lesson flow card in the thread view', () => {
  it('carries its card, the card kind and the system sender, never a person name', () => {
    const view = toMessageView(cardRow, ctx);
    expect([view.kind, view.sender_role, view.sender_name, view.mine]).toEqual([
      'card',
      'system',
      '',
      false,
    ]);
    expect([view.card, view.body]).toEqual([card, 'انتهت الحلقة']);
  });

  it('a stored card this API cannot read, and any other row: no card', () => {
    const broken = toMessageView({ ...cardRow, card: { type: 'lesson_ended' } }, ctx);
    expect([broken.card, toMessageView(messageRow(), ctx).card]).toEqual([null, null]);
  });

  it('system is a known role (not read as a guardian); an unknown role still is', () => {
    expect([roleOf('system'), roleOf('teacher'), roleOf('x'), roleOf(null)]).toEqual([
      'system',
      'teacher',
      'guardian',
      'guardian',
    ]);
  });
});

describe('a teacher viewer never reads a phone in the thread', () => {
  const row = messageRow({
    ...{ body: 'رقمي 0100 123 4567', kind: 'pdf', attachment_path: 'c/f.pdf' },
    ...{ attachment_name: '+966501234567.pdf', attachment_mime: 'application/pdf' },
    ...{ quote_kind: 'text', reply_to_id: 'm0', quote_body: 'واتساب 966501234567' },
    ...{ quote_sender_name: '+966501234567', quote_sender_role: 'guardian' },
  });

  it('masks the name, the file name, the text and the quote for a teacher', () => {
    const json = JSON.stringify(toMessageView(row, { ...ctx, masked: true }));
    expect(json).not.toMatch(/\d{8}|\d{3,4} \d{3} \d{4}/);
    expect(json).toContain('•••.pdf');
  });

  it('the family reads its own words as written', () => {
    const view = toMessageView(row, { ...ctx, me: 'p-g' });
    expect([view.body, view.attachment?.name]).toEqual(['رقمي 0100 123 4567', '+966501234567.pdf']);
  });
});
