import { describe, expect, it } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { PHONE } from '@/modules/messaging/inbox/inbox.fakes';
import {
  NOW,
  reactionHarness,
  request,
  target,
} from '@/modules/messaging/inbox/reactions/reaction.fakes';
import type { TeacherScope } from '@/modules/messaging/inbox/teacher-threads/teacher-scope';

const scope: TeacherScope = {
  teacherId: 't1',
  teacherName: 'معلمة تجريبية',
  phones: new Set([PHONE]),
  ownPhone: null,
};
const address = `https://api.example.test/pay/${'k'.repeat(43)}`;

describe('ThreadReactionService: a teacher and a message about money', () => {
  it.each([
    ['the renewal template', { template_key: 'academy_package_renewal_link_v1' }],
    ['a payment link somebody typed', { body: `رابط دفع باقة ريم: 120 ر.س ${address}` }],
  ])('%s: not found, nothing written or sent', async (_name, over) => {
    const h = reactionHarness(target(over));
    const { status, body } = await answerOfRejection(h.service.react(request({ scope }), NOW));
    expect([status, body]).toEqual([404, expect.objectContaining({ code: 'message_not_found' })]);
    expect(h.reactions.setOurs).not.toHaveBeenCalled();
    expect(h.outbox.send).not.toHaveBeenCalled();
  });

  it('any other message of her families takes her reaction, and staff may react to that one', async () => {
    const h = reactionHarness(target({ body: 'السلام عليكم' }));
    await h.service.react(request({ scope }), NOW);
    expect(h.outbox.send).toHaveBeenCalledTimes(1);
    const staff = reactionHarness(target({ body: address }));
    await staff.service.react(request(), NOW);
    expect(staff.outbox.send).toHaveBeenCalledTimes(1);
  });
});
