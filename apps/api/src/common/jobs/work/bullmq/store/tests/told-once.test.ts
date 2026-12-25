import { describe, expect, it, vi } from 'vitest';
import { ToldOnce } from '@/common/jobs/work/bullmq/store/told-once';

describe('ToldOnce', () => {
  it('says each line once, and again only after it was over', () => {
    const log = { warn: vi.fn() };
    const trouble = new ToldOnce(log);
    for (const line of ['full', 'full', 'read only', 'full']) trouble.warn(line);
    expect(log.warn.mock.calls).toEqual([['full'], ['read only']]);
    trouble.over();
    trouble.warn('full');
    expect(log.warn).toHaveBeenCalledTimes(3);
  });
});
