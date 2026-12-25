import { describe, expect, it, vi } from 'vitest';
import { job, LATER, NOW, origin, world } from './at-send.fakes';

describe('AtSend: rows a job wrote', () => {
  it('no owner registered: dropped with a named reason, never sent', async () => {
    const w = world();
    await expect(w.atSend.check(job(origin('broadcast')))).resolves.toBe('stale');
    expect(w.queries.expire).toHaveBeenCalledWith(expect.any(String), {
      code: 'dropped',
      text: 'no_owner:broadcast',
    });
  });

  it('the owner says wait: the row comes due again then', async () => {
    const w = world();
    w.owners.register('automation', { beforeSend: async () => ({ kind: 'wait', until: LATER }) });
    await expect(w.atSend.check(job(origin('automation')))).resolves.toBe('skipped');
    expect(w.repo.reschedule).toHaveBeenCalledWith(expect.any(String), LATER);
  });

  it('the owner says drop: dropped with its reason', async () => {
    const w = world();
    w.owners.register('answer', { beforeSend: async () => ({ kind: 'drop', reason: 'replied' }) });
    await expect(w.atSend.check(job(origin('answer')))).resolves.toBe('stale');
    expect(w.queries.expire).toHaveBeenCalledWith(expect.any(String), {
      code: 'dropped',
      text: 'replied',
    });
  });

  it('a failing owner: the row waits a minute, it never goes unasked', async () => {
    const w = world();
    w.owners.register('api', {
      beforeSend: async () => {
        throw new Error('down');
      },
    });
    await expect(w.atSend.check(job(origin('api')))).resolves.toBe('skipped');
    expect(w.repo.reschedule).toHaveBeenCalledWith(
      expect.any(String),
      new Date(NOW.getTime() + 60_000),
    );
  });

  it('a marketing origin the owner sends is asked against the stop list again', async () => {
    const w = world({ allowed: false });
    w.owners.register('broadcast', { beforeSend: async () => ({ kind: 'send' }) });
    await expect(w.atSend.check(job(origin('broadcast')))).resolves.toBe('stale');
    expect(w.queries.expire).toHaveBeenCalledWith(expect.any(String), {
      code: 'dropped',
      text: 'opted_out',
    });
  });

  it('an answer is not marketing: sent although the person stopped marketing', async () => {
    const w = world({ allowed: false });
    w.owners.register('answer', { beforeSend: async () => ({ kind: 'send' }) });
    await expect(w.atSend.check(job(origin('answer')))).resolves.toBeNull();
  });

  it('the owner sees ids only', async () => {
    const w = world();
    const beforeSend = vi.fn(async () => ({ kind: 'send' as const }));
    w.owners.register('broadcast', { beforeSend });
    await w.atSend.check(job({ ...origin('broadcast'), id: 'm1' }));
    expect(beforeSend).toHaveBeenCalledWith({
      messageId: 'm1',
      originKind: 'broadcast',
      originId: '3e9f4d85-0ca1-4f31-80b1-4d5e6f708192',
    });
  });
});
