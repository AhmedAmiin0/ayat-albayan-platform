import { afterEach, describe, expect, it, vi } from 'vitest';
import { Logger } from '@nestjs/common';
import { aRenewalLink, aWorld, NOT_SENT, OFF, paymentsOn, QUEUED } from './job.fakes';
import { ago, aRow, aText, NOW } from './renewal.builder';

const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);
const aQueuedLink = { row: aRow({ state: 'link_sent' }), sent: { ...NOT_SENT, link: QUEUED } };

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('PackageRenewalsJob: what the switches allow', () => {
  it('the rules cannot be read: nothing at all is done', async () => {
    const { job, did, rows } = aWorld({ rule: null });
    await job.runOnce(NOW);
    expect(did).toEqual([]);
    expect(rows.open).not.toHaveBeenCalled();
  });

  it('off: new ends are stored as off, and a waiting row closes without a word', async () => {
    const { job, did } = aWorld({ rule: OFF });
    await job.runOnce(NOW);
    expect(did).toEqual(['note false', 'close finished off']);
  });

  it('off: our queued messages are withdrawn, and nothing leaves', async () => {
    const { row, sent } = aQueuedLink;
    const cases = { finished: { link: aRenewalLink(), sent } };
    const { job, did } = aWorld({ rule: OFF, rows: [row], cases });
    await job.runOnce(NOW);
    expect(did).toEqual(['note false', 'withdraw finished']);
  });

  it('on or blocked: a queued message is left to the sender', async () => {
    const { row, sent } = aQueuedLink;
    const cases = { finished: { link: aRenewalLink(), sent } };
    const { job, did } = aWorld({ rows: [row], cases });
    await job.runOnce(NOW);
    expect(did).toEqual(['note true']);
  });

  it.each([
    ['the send gate is closed', { open: false, automaticOn: true }],
    ['automatic messages are off', { open: true, automaticOn: false }],
    ['the switches cannot be read', new Error('no settings')],
  ])('%s: noted, nothing closed or sent; it goes once all is open', async (_name, switches) => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const { job, did, world } = aWorld({ switches });
    await job.runOnce(NOW);
    expect(did).toEqual(['note true']);
    world.switches = { open: true, automaticOn: true };
    await job.runOnce(later(1));
    expect(did).toEqual(['note true', 'send link']);
  });

  it('online payment is off: its address would be dead, so nothing that leads to it leaves', async () => {
    const rows = [aRow({ state: 'link_sent', link_id: 'l1', changed_at: ago(2) })];
    const held = { ...QUEUED, status: 'failed', error_code: '131049' } as const;
    const sent = { ...NOT_SENT, link: held };
    const cases = { finished: { link: aRenewalLink(), sent } };
    const { job, did, world } = aWorld({ rows, cases });
    vi.stubEnv('STRIPE_ENABLED', 'false');
    await job.runOnce(NOW);
    world.cases = { finished: { ...cases.finished, answer: aText({ at: ago(1) }) } };
    await job.runOnce(later(1));
    expect(did).toEqual(['note true', 'tell not_ready']);
    paymentsOn();
    await job.runOnce(later(2));
    expect(did.at(-1)).toBe('send reply');
  });

  it.each([
    ['on', {}],
    ['blocked', { switches: { open: false, automaticOn: true } }],
    ['off', { rule: OFF }],
  ])('%s: a link that is out is followed', async (_name, mode) => {
    const rows = [aRow({ state: 'link_sent', link_id: 'l1' })];
    const cases = { finished: { link: aRenewalLink({ status: 'paid' }) } };
    const { job, did } = aWorld({ ...mode, rows, cases });
    await job.runOnce(NOW);
    expect(did.slice(1)).toEqual(['close finished paid']);
  });

  it('ends are noted every 5 minutes, the rows are read every time', async () => {
    const { job, did, rows } = aWorld({ rows: [] });
    for (const minute of [0, 1, 4.9, 5]) await job.runOnce(later(minute));
    expect(did).toEqual(['note true', 'note true']);
    expect(rows.open).toHaveBeenCalledTimes(4);
  });

  it('switched on: what finished since the last note still counts as before the switch', async () => {
    const { job, did, world } = aWorld({ rule: OFF, rows: [] });
    const on = aWorld().world.rule;
    for (const minute of [0, 1]) await job.runOnce(later(minute));
    world.rule = on;
    for (const minute of [2, 3, 6.9, 7]) await job.runOnce(later(minute));
    expect(did).toEqual(['note false', 'note false', 'note true']);
  });

  it('a start while the rule is on closes nothing that finished meanwhile', async () => {
    const { job, did } = aWorld({ rows: [] });
    await job.runOnce(NOW);
    expect(did).toEqual(['note true']);
  });
});

describe('PackageRenewalsJob.runOnce never throws', () => {
  it('a failed note is tried again in the next run', async () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { job, rows, did } = aWorld({ rows: [aRow({ found_at: ago(1) })] });
    rows.note.mockRejectedValueOnce(new Error('db down'));
    await expect(job.runOnce(NOW)).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('db down'));
    await job.runOnce(later(1));
    expect(did).toEqual(['note true']);
  });
});
