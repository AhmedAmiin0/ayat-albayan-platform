import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetSenderWake } from '@/common/jobs';
import {
  renewalFacts,
  renewalRow,
  SAUDI_QUOTE,
} from '@/modules/finance/stripe/testing/renewal.fakes';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import { uuidFor } from '@/modules/finance/stripe/links/link-ids';
import { senderWorld } from './sender.fakes';

const NOW = new Date('2027-01-02T09:00:00Z');
const row = renewalRow();
const facts = renewalFacts();

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => {
  vi.useRealTimers();
  resetSenderWake();
});

describe('RenewalSender.link when it runs again', () => {
  it('stopped after the link: the next run sends that link, and audits nothing twice', async () => {
    const w = senderWorld();
    w.queue.mockRejectedValueOnce(new Error('no database'));
    await expect(w.sender.link(row, facts, SAUDI_QUOTE)).rejects.toThrow('no database');
    expect(await w.sender.link(row, facts, SAUDI_QUOTE)).toBe('queued');
    expect([w.links.table.length, w.messages.length, w.entries.length]).toEqual([1, 1, 1]);
  });

  it('stopped after the message: it counts as sent, and the row moves on', async () => {
    const w = senderWorld();
    w.rows.move.mockRejectedValueOnce(new Error('no database'));
    await expect(w.sender.link(row, facts, SAUDI_QUOTE)).rejects.toThrow('no database');
    expect(await w.sender.link(row, facts, SAUDI_QUOTE)).toBe('queued');
    expect([w.messages.length, w.moves.length]).toEqual([1, 1]);
  });

  it('two runs at once make one link and one message', async () => {
    const w = senderWorld();
    const both = [1, 2].map(() => w.sender.link(row, facts, SAUDI_QUOTE));
    expect(await Promise.all(both)).toEqual(['queued', 'queued']);
    expect([w.links.table.length, w.messages.length, w.entries.length]).toEqual([1, 1, 1]);
  });

  it('a link that cannot be written is an error, and nothing is sent', async () => {
    const w = senderWorld();
    w.links.insert.mockRejectedValue(new Error('no database'));
    await expect(w.sender.link(row, facts, SAUDI_QUOTE)).rejects.toThrow('no database');
    expect(w.log).toEqual([]);
  });

  it.each([
    ['cancelled meanwhile', { status: 'cancelled' }],
    ['over', { expires_at: '2027-01-02T08:59:00Z' }],
  ])('a link that is %s sends nothing, and the row keeps it to be closed', async (_why, patch) => {
    const w = senderWorld();
    w.queue.mockRejectedValueOnce(new Error('no database'));
    await expect(w.sender.link(row, facts, SAUDI_QUOTE)).rejects.toThrow();
    const [made] = w.links.table;
    if (made) w.links.table[0] = { ...made, ...patch };
    expect(await w.sender.link(row, facts, SAUDI_QUOTE)).toBe('link_over');
    expect([w.links.table.length, w.messages.length]).toEqual([1, 0]);
    expect(w.moves).toEqual([expect.objectContaining({ to: 'link_sent', linkId: made?.id })]);
  });
});

describe('RenewalSender.link finds a link under its request id that is not the one it would make', () => {
  it.each([
    ['another amount', { amount: 1 }],
    ['another currency', { currency: 'USD' }],
    ['another number of lessons', { lessons: 8 }],
    ['another length', { duration: 30 }],
    ['another student', { student_id: 'somebody-else' }],
  ])('%s: nothing is sent, and the row stays where it is', async (_why, patch) => {
    const w = senderWorld();
    const terms = { amount: SAUDI_QUOTE.afterDiscount, lessons: 4, duration: 90 } as const;
    const request = { client_request_id: uuidFor(`renewal:${row.subscription_id}`) };
    w.links.table.push(linkRow({ subscription_id: null, ...terms, ...request, ...patch }));
    expect(await w.sender.link(row, facts, SAUDI_QUOTE)).toBe('other_terms');
    expect([w.links.table.length, w.messages, w.moves]).toEqual([1, [], []]);
  });
});

describe('RenewalSender.link without what it needs: an error, and no link is left behind', () => {
  it('nobody the link can be made by', async () => {
    const w = senderWorld();
    w.rows.maker.mockResolvedValue(null);
    await expect(w.sender.link(row, facts, SAUDI_QUOTE)).rejects.toThrow('no enabled admin');
    expect(w.log).toEqual([]);
  });

  it('a family without a number', async () => {
    const w = senderWorld();
    const guardian = { ...facts.guardian, phones: [] };
    await expect(w.sender.link(row, { ...facts, guardian }, SAUDI_QUOTE)).rejects.toThrow('number');
    expect(w.log).toEqual([]);
  });
});
