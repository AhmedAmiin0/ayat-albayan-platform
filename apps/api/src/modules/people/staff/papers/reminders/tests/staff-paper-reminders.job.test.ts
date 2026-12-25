import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HrPartGate } from '@/modules/people/staff/gate';
import type { StaffPaperReminders } from '@/modules/people/staff/papers/reminders/staff-paper-reminders';
import { StaffPaperRemindersJob } from '@/modules/people/staff/papers/reminders/staff-paper-reminders.job';

const HOUR = 3_600_000;
const FIRST = 11 * 60_000;

function jobOf(isOn = true) {
  const gate = { on: vi.fn<HrPartGate['on']>(async () => isOn) };
  const reminders = { run: vi.fn<StaffPaperReminders['run']>(async () => 2) };
  const job = new StaffPaperRemindersJob(
    gate as unknown as HrPartGate,
    reminders as unknown as StaffPaperReminders,
  );
  return { job, gate, reminders };
}

describe('StaffPaperRemindersJob', () => {
  afterEach(() => vi.useRealTimers());

  it('does nothing while the staff file is off', async () => {
    const { job, gate, reminders } = jobOf(false);
    expect(await job.runOnce()).toBe(0);
    expect(gate.on).toHaveBeenCalledExactlyOnceWith('staff_file');
    expect(reminders.run).not.toHaveBeenCalled();
  });

  it('logs a failed run and never throws, so the next one catches up', async () => {
    const { job, reminders } = jobOf();
    reminders.run.mockRejectedValueOnce(new Error('db down'));
    expect([await job.runOnce(), await job.runOnce()]).toEqual([0, 2]);
  });

  it('runs soon after boot, then every hour, and never after shutdown', async () => {
    vi.useFakeTimers();
    const { job, reminders } = jobOf();
    job.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(FIRST);
    expect(reminders.run).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2 * HOUR);
    expect(reminders.run).toHaveBeenCalledTimes(3);
    await job.beforeApplicationShutdown();
    await vi.advanceTimersByTimeAsync(2 * HOUR);
    expect(reminders.run).toHaveBeenCalledTimes(3);
  });
});
