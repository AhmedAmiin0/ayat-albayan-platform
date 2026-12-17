import { courseChangeSchema } from '@ab/schedule';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BODY, SALES, setup } from '@/modules/teaching/booking/course-change/course-change.fakes';

// Families keep the stored link whatever the teacher's meeting mode (docs/71 Part 3).

const templateOf = (apply: ReturnType<typeof setup>['writer']['apply']) =>
  (apply.mock.calls[0]?.[0].payload as { messages: { template_key: string }[] }).messages[0]
    ?.template_key;

describe('CourseChange — the course teacher’s meeting mode', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it.each([false, true])('academy auto %s: the confirmation names the fixed Meet link', async (auto) => {
    const { service, writer, deps } = setup();
    vi.spyOn(deps.planner.settings, 'read').mockResolvedValue({
      ...(await deps.planner.settings.read()),
      meeting_link_auto: auto,
    });
    await service.change(courseChangeSchema.parse(BODY), SALES);
    expect(templateOf(writer.apply)).toBe('booking_confirmation_meet');
  });
});
