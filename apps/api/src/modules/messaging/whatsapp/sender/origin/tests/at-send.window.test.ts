import { describe, expect, it } from 'vitest';
import { job, LATER, NOW, origin, world } from './at-send.fakes';

const HOUR = 60 * 60_000;
const ago = (ms: number): Date => new Date(NOW.getTime() - ms);
const send = { beforeSend: async () => ({ kind: 'send' as const }) };
const text = { ...origin('automation'), line: 'chat' as const, body: 'نص', template_key: null };

describe('AtSend: a free text of a job and the 24-hour window', () => {
  it('the window closed while it waited: dropped as window_closed, the owner not asked', async () => {
    const w = world({ lastInbound: ago(25 * HOUR) });
    let asked = false;
    w.owners.register('automation', {
      beforeSend: async () => {
        asked = true;
        return { kind: 'send' };
      },
    });
    await expect(w.atSend.check(job(text))).resolves.toBe('stale');
    expect(w.queries.expire).toHaveBeenCalledWith(expect.any(String), {
      code: 'dropped',
      text: 'window_closed',
    });
    expect(asked).toBe(false);
    expect(w.repo.lastInboundAt).toHaveBeenCalledWith(expect.any(String), 'chat');
  });

  it('a buttons text after the window, or to a person who never wrote: dropped too', async () => {
    const buttons = { ...text, interactive_payload: { type: 'buttons', buttons: ['نعم'] } };
    const closed = world({ lastInbound: ago(25 * HOUR) });
    closed.owners.register('automation', send);
    await expect(closed.atSend.check(job(buttons))).resolves.toBe('stale');
    const never = world({ lastInbound: null });
    never.owners.register('automation', send);
    await expect(never.atSend.check(job(text))).resolves.toBe('stale');
  });

  it('the window of the notifications number for a row of that line (line null)', async () => {
    const w = world({ lastInbound: ago(HOUR) });
    w.owners.register('automation', send);
    await expect(w.atSend.check(job({ ...text, line: null }))).resolves.toBeNull();
    expect(w.repo.lastInboundAt).toHaveBeenCalledWith(expect.any(String), 'notifications');
  });

  it('inside the window it goes; a template never asks the window', async () => {
    const open = world({ lastInbound: ago(HOUR) });
    open.owners.register('automation', send);
    await expect(open.atSend.check(job(text))).resolves.toBeNull();
    const template = world({ lastInbound: null });
    template.owners.register('automation', send);
    const row = { ...origin('automation'), template_key: 'slots', body: null };
    await expect(template.atSend.check(job(row))).resolves.toBeNull();
    expect(template.repo.lastInboundAt).not.toHaveBeenCalled();
  });
});

describe('AtSend: a wait never piles up and never outlives the row', () => {
  it('a wait to a time already past still moves the row at least a minute on', async () => {
    const w = world();
    w.owners.register('automation', { beforeSend: async () => ({ kind: 'wait', until: ago(1) }) });
    await expect(w.atSend.check(job(origin('automation')))).resolves.toBe('skipped');
    expect(w.repo.reschedule).toHaveBeenCalledWith(
      expect.any(String),
      new Date(NOW.getTime() + 60_000),
    );
  });

  it('a wait past the row expiry comes due at the expiry, so the row ends by itself', async () => {
    const w = world();
    const expires = new Date(NOW.getTime() + 30 * 60_000);
    w.owners.register('automation', { beforeSend: async () => ({ kind: 'wait', until: LATER }) });
    const row = { ...origin('automation'), expires_at: expires.toISOString() };
    await expect(w.atSend.check(job(row))).resolves.toBe('skipped');
    expect(w.repo.reschedule).toHaveBeenCalledWith(expect.any(String), expires);
  });

  it('an expired row ends before its owner is asked', async () => {
    const w = world();
    w.owners.register('automation', { beforeSend: async () => ({ kind: 'wait', until: LATER }) });
    const row = { ...origin('automation'), expires_at: ago(1).toISOString() };
    await expect(w.atSend.check(job(row))).resolves.toBe('expired');
    expect(w.repo.reschedule).not.toHaveBeenCalled();
  });
});

describe('AtSend: the stop list not wired', () => {
  it('a marketing origin waits five minutes, never sent and never dropped', async () => {
    const w = world({ stops: false });
    w.owners.register('broadcast', send);
    const row = { ...origin('broadcast'), template_key: 'offer', body: null };
    await expect(w.atSend.check(job(row))).resolves.toBe('skipped');
    expect(w.repo.reschedule).toHaveBeenCalledWith(
      expect.any(String),
      new Date(NOW.getTime() + 5 * 60_000),
    );
    expect(w.queries.expire).not.toHaveBeenCalled();
  });

  it('a follow-up keeps its path: it goes', async () => {
    const w = world({ stops: false });
    const row = { template_key: 'follow_up_slots', body: null };
    await expect(w.atSend.check(job(row))).resolves.toBeNull();
  });
});
