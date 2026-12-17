import { describe, expect, it, vi } from 'vitest';
import { LessonAttendJob } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.job';
import type { LessonAttendService } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.service';

describe('LessonAttendJob', () => {
  it('one pass returns the summary; a failure (a repo error) is logged, never thrown', async () => {
    const summary = { lessons: 1, targets: 2 };
    const runOnce = vi.fn().mockResolvedValueOnce(summary).mockRejectedValueOnce(new Error('db down'));
    const job = new LessonAttendJob({ runOnce } as unknown as LessonAttendService);
    expect(await job.runOnce()).toEqual(summary);
    expect(await job.runOnce()).toBeNull();
  });
});
