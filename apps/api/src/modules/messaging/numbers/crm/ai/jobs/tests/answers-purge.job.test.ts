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

  it('runs batch after batch while a batch comes back full, and stops at a bound', async () => {
    const purge = vi.fn().mockResolvedValueOnce(5000).mockResolvedValueOnce(3);
    expect(await new AnswersPurgeJob({ purge } as unknown as AnswersRepo).runOnce()).toBe(5003);
    const full = vi.fn(async () => 5000);
    await new AnswersPurgeJob({ purge: full } as unknown as AnswersRepo).runOnce();
    expect(full).toHaveBeenCalledTimes(20);
  });
});
