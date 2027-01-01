import { describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { fakePolicy } from '@/modules/messaging/notification-rules/policy/policy.fakes';
import { CourseChangeWriter } from '@/modules/teaching/booking/course-change/course-change.writer';
import type { CourseTold } from '@/modules/teaching/booking/course-change/notices/course-change.notice-plan';
import type { CourseChangeNotices } from '@/modules/teaching/booking/course-change/notices/course-change.notices';

const RESULT = { rule_ids: ['n1'], ends_on: '2026-11-17' };
const told = { moved: [{ id: 'l9' }] } as unknown as CourseTold;

function setup(rpc: { data?: unknown; error?: { code: string; message: string } }) {
  const { db } = fakeDb({ 'rpc:change_course': [rpc] });
  const notices = {
    prepare: vi.fn(async () => ({ messages: [], changes: [] })),
    announce: vi.fn().mockRejectedValue(new Error('push down')),
  };
  const writer = new CourseChangeWriter(
    db,
    new LessonEvents(),
    fakePolicy(),
    notices as unknown as CourseChangeNotices,
  );
  return { writer, notices, committed: vi.fn(async () => undefined) };
}

const write = (committed: () => Promise<void>) => ({
  payload: {},
  subscriptionId: 'sub1',
  told,
  committed,
});

describe('CourseChangeWriter: the follow-up of a committed change_course', () => {
  it('runs before the notices, so a failing notice never skips the status recompute', async () => {
    const { writer, notices, committed } = setup({ data: RESULT });
    await expect(writer.apply(write(committed))).rejects.toThrow('push down');
    expect(committed).toHaveBeenCalledOnce();
    const [announced] = notices.announce.mock.invocationCallOrder;
    expect(committed.mock.invocationCallOrder[0]).toBeLessThan(announced ?? 0);
  });

  it('never runs when change_course refuses: nothing was committed', async () => {
    const { writer, committed } = setup({ error: { code: 'P0001', message: 'course_changed' } });
    await expect(writer.apply(write(committed))).rejects.toThrow();
    expect(committed).not.toHaveBeenCalled();
  });
});
