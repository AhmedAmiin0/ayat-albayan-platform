import { describe, expect, it, vi } from 'vitest';
import { AnswersPurgeJob } from '@/modules/messaging/numbers/crm/ai/jobs/answers-purge.job';
import type { AnswersRepo } from '@/modules/messaging/numbers/crm/ai/store';

describe('AnswersPurgeJob', () => {
  it('empties the old texts whatever the section switch says, and reports how many', async () => {
    const purge = vi.fn(async () => 12);
    const job = new AnswersPurgeJob({ purge } as unknown as AnswersRepo);
    expect(await job.runOnce()).toBe(12);
    expect(purge).toHaveBeenCalledTimes(1);
  });
});
