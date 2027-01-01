import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jobBeats } from '@/common/jobs/beats';
import {
  fakePolicy,
  type FakePolicyInput,
} from '@/modules/messaging/notification-rules/policy/policy.fakes';
import { ReportPdfJob } from './report-pdf.job';
import type { ReportPdfPublisher } from './report-pdf.publisher';
import type { Finish, ReportPdfRepo } from './report-pdf.repo';

type Status = Finish['status'] | 'rendering';

const paper = (id: string) => ({ path: `s/${id}.pdf`, messages: [] });

/** `size` reports waiting in a pdf_status queue, and the real job over it. */
function world(size: number, rules: FakePolicyInput = {}) {
  const rows = new Map<string, Status>(
    Array.from({ length: size }, (_, i) => [`r${String(i)}`, 'pending']),
  );
  const idsIn = (status: Status) => [...rows.keys()].filter((id) => rows.get(id) === status);
  const queries = {
    hasWork: vi.fn(async () => idsIn('pending').length > 0),
    recoverStale: vi.fn(async () => 0),
    pendingIds: vi.fn(async (limit: number) => idsIn('pending').slice(0, limit)),
    claim: vi.fn(async (id: string): Promise<number | null> => {
      rows.set(id, 'rendering');
      return 1;
    }),
    finish: vi.fn(async (f: Finish) => {
      rows.set(f.id, f.status);
      return true;
    }),
    queueMessages: vi.fn(async () => undefined),
  };
  const publisher = {
    publish: vi.fn(async (id: string) => paper(id)),
    close: vi.fn(async () => undefined),
  };
  const job = new ReportPdfJob(
    queries as unknown as ReportPdfRepo,
    publisher as unknown as ReportPdfPublisher,
    fakePolicy(rules),
  );
  job.wait = vi.fn(async () => undefined);
  const count = (status: Status) => idsIn(status).length;
  return {
    rows,
    queries,
    publisher,
    job,
    count,
    /** Every run starts with hasWork(), so one that finds nothing left counts too. */
    turns: () => queries.hasWork.mock.calls.length,
  };
}

beforeEach(() => vi.stubEnv('WORK_OFF', 'report.paper'));
afterEach(() => vi.unstubAllEnvs());

describe('ReportPdfJob — turn after turn until no report waits', () => {
  afterEach(() => vi.restoreAllMocks());

  it('one kick prints every waiting report, each turn with its own beat and browser', async () => {
    const ok = vi.spyOn(jobBeats, 'ok');
    const w = world(45);
    await w.job.kick();
    expect(w.count('ready')).toBe(45);
    expect(w.turns()).toBe(3);
    expect(w.publisher.close).toHaveBeenCalledTimes(3);
    expect(ok).toHaveBeenCalledTimes(3);
  });

  it('a stop ends it after the paper in hand; the rest wait for the next worker', async () => {
    const w = world(45);
    w.publisher.publish.mockImplementationOnce(async (id) => {
      void w.job.beforeApplicationShutdown();
      return paper(id);
    });
    await w.job.kick();
    expect([w.count('ready'), w.count('pending')]).toEqual([1, 44]);
    expect(w.turns()).toBe(1);
  });

  it('a turn that was not full is the last one', async () => {
    const w = world(19);
    await w.job.kick();
    expect(w.count('ready')).toBe(19);
    expect(w.turns()).toBe(1);
  });

  it('a full turn goes on when one paper was made and the rest failed', async () => {
    const w = world(45);
    w.publisher.publish.mockRejectedValue(new Error('storage 503'));
    w.publisher.publish.mockImplementationOnce(async (id) => paper(id));
    await w.job.kick();
    expect([w.count('ready'), w.count('failed'), w.count('pending')]).toEqual([1, 39, 5]);
    expect(w.turns()).toBe(2);
  });

  it('a full turn goes on when another worker took part of it', async () => {
    const w = world(25);
    const mine = w.queries.claim.getMockImplementation();
    w.queries.claim.mockImplementation(async (id) => {
      if (w.rows.size - w.count('pending') >= 19) return (await mine?.(id)) ?? null;
      w.rows.set(id, 'ready');
      return null;
    });
    await w.job.kick();
    expect(w.count('ready')).toBe(25);
    expect(w.turns()).toBe(2);
  });

  it('a full turn goes on when the rules were unread for part of it', async () => {
    const rules: FakePolicyInput = {};
    const w = world(25, rules);
    w.publisher.publish.mockImplementation(async (id) => {
      rules.fail = w.turns() === 1 && id !== 'r0';
      return paper(id);
    });
    await w.job.kick();
    expect(w.count('ready')).toBe(25);
    expect(w.turns()).toBe(3);
  });

  it('every paper fails: the turn starts no next one, that is left to the timer', async () => {
    const w = world(45);
    w.publisher.publish.mockRejectedValue(new Error('chromium missing'));
    await w.job.kick();
    expect([w.count('failed'), w.count('pending')]).toEqual([20, 25]);
    expect(w.turns()).toBe(1);
  });

  it('the notification rules cannot be read: one turn, every report still waits', async () => {
    const w = world(45, { fail: true });
    await w.job.kick();
    expect(w.count('pending')).toBe(45);
    expect(w.turns()).toBe(1);
  });

  it('another worker took every report of the turn: one turn', async () => {
    const w = world(45);
    w.queries.claim.mockResolvedValue(null);
    await w.job.kick();
    expect(w.count('pending')).toBe(45);
    expect(w.turns()).toBe(1);
  });
});
