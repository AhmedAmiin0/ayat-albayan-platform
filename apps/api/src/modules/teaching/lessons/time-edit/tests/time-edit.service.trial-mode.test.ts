import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  body,
  lessonRow,
  NOW,
  timeSetup,
} from '@/modules/teaching/lessons/time-edit/time-edit.fakes';

// The new-time notice of a trial asks meetingLinkAuto with the trial's package.
describe('«عدّل الوقت» notice of a trial lesson', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it("passes the lesson's rule package with its teacher", async () => {
    const row = lessonRow({ rule: { byday: [0], package: 'trial' } });
    const { run, queries } = timeSetup(row);
    await run(body());
    expect(queries.meetingLinkAuto).toHaveBeenCalledWith({
      teacherId: row.teacher_id,
      pkg: 'trial',
    });
  });

  it('a lesson without a rule passes no package', async () => {
    const row = lessonRow({ rule_id: null, rule: null });
    const { run, queries } = timeSetup(row);
    await run(body());
    expect(queries.meetingLinkAuto).toHaveBeenCalledWith({ teacherId: row.teacher_id, pkg: null });
  });
});
