import { afterEach, describe, expect, it, vi } from 'vitest';
import { jobBeats } from '@/common/jobs/beats';
import { backgroundJobs } from '@/config/role/background-job';
import { bootIn } from './roles.boot.probe';

/** The interval jobs: each starts a Ticker, whose heartbeat ticker.beats.test.ts covers. */
const INTERVAL_JOBS = [
  'expenses',
  'work',
  'work-upkeep',
  'crm-media-copy',
  'calls-sweeper',
  'google-sync',
  'staff-paper-reminders',
];

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('heartbeats on the real AppModule (docs/09 «Readiness»)', () => {
  it('api: no job registers a heartbeat (its jobs run in the worker)', async () => {
    const register = vi.spyOn(jobBeats, 'register');
    await bootIn('api');
    expect(register).not.toHaveBeenCalled();
  }, 60_000);

  it('worker: every interval job beats through its Ticker', async () => {
    const probe = await bootIn('worker');
    expect(INTERVAL_JOBS.filter((n) => !probe.tickers.includes(n))).toEqual([]);
    expect(probe.tickers).not.toContain('report-pdf');
  }, 60_000);

  it('worker with WORK_OFF=report.paper: the old timer prints, and no lane takes papers', async () => {
    vi.stubEnv('WORK_OFF', 'report.paper');
    const probe = await bootIn('worker');
    expect(probe.beats).toContainEqual(['report-pdf', 'ReportPdfJob']);
    expect(probe.tickers).not.toContain('work');
  }, 60_000);

  // A job logs its own error under its class name, and BeatBook.failLogged finds the beat by it:
  // under another name a pass that failed counts as a success.
  it('worker: every beat is named after the class that logs its errors', async () => {
    const { beats } = await bootIn('worker');
    const ownName = ([job, beat]: [string, string]): boolean =>
      beat.split(':')[0] === backgroundJobs().get(job)?.name;
    expect(beats.length).toBeGreaterThan(30);
    expect(beats.filter((b) => !ownName(b))).toEqual([]);
  }, 60_000);
});
