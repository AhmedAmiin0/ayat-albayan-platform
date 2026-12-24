import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PAYLOAD,
  paperWorld,
} from '@/modules/reporting/report-pdf/paper/testing/report-paper.world';

const NOW = new Date('2026-12-24T12:00:00Z');
const inMinutes = (n: number) => new Date(NOW.getTime() + n * 60_000);
const DONE = { state: 'done' };

const job = (over: Partial<typeof PAYLOAD> = {}, signal = new AbortController().signal) => ({
  item: 1,
  attempt: 1,
  payload: { ...PAYLOAD, ...over },
  signal,
});

beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

describe('ReportPaperTaker: when it prints', () => {
  it('inside the edit window: waits, the row stays pending, nothing is printed', async () => {
    const t = paperWorld();
    t.w.row.from = inMinutes(9);
    const end = { state: 'planned', wait_ms: 60_000 };
    await expect(t.taker.take(job())).resolves.toEqual(end);
    expect(t.w).toMatchObject({ row: { status: 'pending' }, printed: [] });
  });

  it('unreadable rules: later, before anything is printed or marked', async () => {
    const t = paperWorld({ fail: true });
    const end = { state: 'later', code: 'rules_unread' };
    await expect(t.taker.take(job())).resolves.toEqual(end);
    expect(t.w).toMatchObject({ row: { status: 'pending' }, printed: [] });
  });

  it('the family’s message is off: printed and ready, nobody is told', async () => {
    const t = paperWorld({ mode: 'module', rows: [{ key: 'report_ready', enabled: false }] });
    await expect(t.taker.take(job())).resolves.toEqual(DONE);
    expect(t.w.row).toMatchObject({ status: 'ready', path: 's1/l1.pdf' });
    expect(t.w.sent.size).toBe(0);
  });

});

describe('ReportPaperTaker: edited while it prints', () => {
  it('before the upload: the old text is not stored; the new one is, with one message', async () => {
    const t = paperWorld();
    t.publisher.print.mockImplementationOnce(() => {
      t.edit('second');
      return Promise.resolve({ text: 'first' });
    });
    await expect(t.taker.take(job())).resolves.toEqual(DONE);
    expect(t.w).toMatchObject({ row: { status: 'pending' }, stored: [] });
    await expect(t.taker.take(job({ round: 2 }))).resolves.toEqual(DONE);
    expect(t.w).toMatchObject({ row: { status: 'ready' }, stored: ['second'] });
    expect(t.w.sent.size).toBe(1);
  });

  it('during the upload: the family is told only when the new text is stored', async () => {
    const t = paperWorld();
    t.publisher.store.mockImplementationOnce(({ text }) => {
      t.w.stored.push(text);
      t.edit('second');
      return Promise.resolve({ path: 's1/l1.pdf', messages: [] });
    });
    await t.taker.take(job());
    expect(t.queries.queueMessages).not.toHaveBeenCalled();
    await t.taker.take(job({ round: 2 }));
    expect(t.w.stored).toEqual(['first', 'second']);
    expect(t.w.sent.size).toBe(1);
  });
});

describe('ReportPaperTaker: cut off by the clock or a stop', () => {
  it('cut before the print began: nothing is printed', async () => {
    const t = paperWorld();
    const cut = new AbortController();
    t.repo.start.mockImplementationOnce(() => {
      cut.abort(new Error('too long'));
      return Promise.resolve(true);
    });
    await expect(t.taker.take(job({}, cut.signal))).rejects.toThrow('too long');
    expect(t.publisher.print).not.toHaveBeenCalled();
  });

  it('the print and the upload hang on the same cut', async () => {
    const t = paperWorld();
    const cut = new AbortController();
    await t.taker.take(job({}, cut.signal));
    const print = [PAYLOAD.report_id, expect.any(Date), cut.signal];
    expect(t.publisher.print).toHaveBeenCalledWith(...print);
    expect(t.publisher.store).toHaveBeenCalledWith({ text: 'first' }, cut.signal);
  });

  it('a render that ends after the cut is not stored', async () => {
    const t = paperWorld();
    const cut = new AbortController();
    t.publisher.print.mockImplementationOnce(() => {
      cut.abort(new Error('too long'));
      return Promise.resolve({ text: 'first' });
    });
    await expect(t.taker.take(job({}, cut.signal))).rejects.toThrow('too long');
    expect(t.w).toMatchObject({ row: { status: 'rendering' }, stored: [] });
  });

  it('the cut closes the browser, so a stuck one does not spoil the next try', async () => {
    const t = paperWorld();
    const cut = new AbortController();
    t.publisher.print.mockImplementationOnce(() => new Promise(() => undefined));
    void t.taker.take(job({}, cut.signal));
    await vi.waitFor(() => expect(t.publisher.print).toHaveBeenCalled());
    cut.abort(new Error('too long'));
    expect(t.publisher.close).toHaveBeenCalledTimes(1);
  });

  it('a limit that ends after the paper is made leaves the browser to the next one', async () => {
    const t = paperWorld();
    const cut = new AbortController();
    await t.taker.take(job({}, cut.signal));
    cut.abort(new Error('too long'));
    expect(t.publisher.close).not.toHaveBeenCalled();
  });

  it('idle frees the browser; askMissing asks the repo', async () => {
    const t = paperWorld();
    t.repo.askMissing.mockResolvedValue(2);
    await t.taker.idle();
    expect(t.publisher.close).toHaveBeenCalledTimes(1);
    await expect(t.taker.askMissing()).resolves.toBe(2);
  });
});
