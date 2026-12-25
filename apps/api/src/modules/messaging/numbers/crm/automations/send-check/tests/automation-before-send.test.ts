import { describe, expect, it, vi } from 'vitest';
import {
  aClaimedRun,
  NOW,
  RUN_ID,
} from '@/modules/messaging/numbers/crm/automations/job/tests/claimed-run.builder';
import { AutomationBeforeSend } from '@/modules/messaging/numbers/crm/automations/send-check/automation-before-send';

const { run, facts } = aClaimedRun().build();
const row = {
  messageId: 'c7100000-0000-4000-8000-000000000001',
  originKind: 'automation' as const,
  originId: RUN_ID,
};

function setup(opts: { on?: boolean; state?: string; facts?: Partial<typeof facts> } = {}) {
  const registry = { register: vi.fn() };
  const repo = {
    runOf: vi.fn(async () => ({ run, state: opts.state ?? 'waiting' })),
    facts: vi.fn(async () => new Map([[RUN_ID, { ...facts, ...opts.facts }]])),
  };
  const reads = {
    sectionOn: vi.fn(async () => opts.on ?? true),
    dayStart: vi.fn(async () => NOW),
    followUpsOn: vi.fn(async () => false),
  };
  // The doubles stand in for the Nest providers; only their used methods exist.
  const check = Reflect.construct(AutomationBeforeSend, [
    registry,
    repo,
    reads,
  ]) as AutomationBeforeSend;
  check.onModuleInit();
  return { check, registry };
}

describe('AutomationBeforeSend: the last word before a row goes (rules 9, 10)', () => {
  it('registers itself for automation rows', () => {
    const t = setup();
    expect(t.registry.register).toHaveBeenCalledWith('automation', t.check);
  });

  it('sends a row whose run moved on or finished', async () => {
    expect(await setup({ state: 'done' }).check.beforeSend(row, NOW)).toEqual({ kind: 'send' });
  });

  it.each([
    { name: 'the section off', opts: { on: false }, reason: 'section_off' },
    { name: 'an ended run', opts: { state: 'ended' }, reason: 'run_over' },
    {
      name: 'the person replied',
      opts: { facts: { last_inbound_at: '2027-01-04T08:30:00.000Z' } },
      reason: 'replied',
    },
    { name: 'a staff member wrote', opts: { facts: { staff_wrote: true } }, reason: 'staff_wrote' },
    { name: 'a marketing stop', opts: { facts: { stopped: true } }, reason: 'stopped' },
    {
      name: 'the automation off',
      opts: { facts: { automation_state: 'off' } },
      reason: 'turned_off',
    },
  ])('drops it after $name', async ({ opts, reason }) => {
    expect(await setup(opts).check.beforeSend(row, NOW)).toEqual({ kind: 'drop', reason });
  });

  it('drops every row while the section is off, reading no run', async () => {
    const t = setup({ on: false });
    expect(await t.check.beforeSend(row, NOW)).toEqual({ kind: 'drop', reason: 'section_off' });
  });

  it('drops a row without a run', async () => {
    expect(await setup().check.beforeSend({ ...row, originId: null }, NOW)).toEqual({
      kind: 'drop',
      reason: 'run_over',
    });
  });

  it('waits until 08:00 in the person’s rest hours', async () => {
    const night = new Date('2027-01-04T21:30:00.000Z');
    expect(await setup().check.beforeSend(row, night)).toEqual({
      kind: 'wait',
      until: new Date('2027-01-05T05:00:00.000Z'),
    });
  });
});
