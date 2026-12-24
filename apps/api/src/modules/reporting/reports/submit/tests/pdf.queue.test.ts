import { describe, expect, it, vi } from 'vitest';
import type { ReportPdfJob } from '@/modules/reporting/report-pdf/report-pdf.job';
import type { WorkQueue } from '@/common/jobs/work';
import { PendingPdfQueue } from '@/modules/reporting/reports/submit/report-pdf.queue';
import type { ReportsRepo } from '@/modules/reporting/reports/shared/reports.repo';

describe('PendingPdfQueue', () => {
  it('marks the report pending, then has it looked for; the way that is switched off sleeps', async () => {
    const order: string[] = [];
    const queries = { requestPdf: vi.fn(async () => void order.push('pending')) };
    const job = { kick: vi.fn(async () => void order.push('kick')) };
    const work = { look: vi.fn(async (lane: string) => void order.push(`look ${lane}`)) };
    const queue = new PendingPdfQueue(
      queries as unknown as ReportsRepo,
      job as unknown as ReportPdfJob,
      work as unknown as WorkQueue,
    );
    await queue.enqueue('r1');
    expect(queries.requestPdf).toHaveBeenCalledWith('r1');
    expect(order).toEqual(['pending', 'look paper', 'kick']);
  });

  it('neither when the pending write fails', async () => {
    const queries = { requestPdf: vi.fn().mockRejectedValue(new Error('db')) };
    const job = { kick: vi.fn() };
    const work = { look: vi.fn() };
    const queue = new PendingPdfQueue(
      queries as unknown as ReportsRepo,
      job as unknown as ReportPdfJob,
      work as unknown as WorkQueue,
    );
    await expect(queue.enqueue('r1')).rejects.toThrow('db');
    expect(job.kick).not.toHaveBeenCalled();
    expect(work.look).not.toHaveBeenCalled();
  });
});
