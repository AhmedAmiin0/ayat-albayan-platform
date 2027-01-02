import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetSenderWake } from '@/common/jobs';
import {
  renewalFacts,
  renewalRow,
  SAUDI_QUOTE,
} from '@/modules/finance/stripe/testing/renewal.fakes';
import { DAY_END, senderWorld } from './sender.fakes';

vi.mock('@/modules/finance/stripe/renewals/plan', () => ({ dayEnd: () => DAY_END }));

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
    expect(await w.sender.link(row, facts, SAUDI_QUOTE)).toBe(true);
    expect([w.links.table.length, w.messages.length, w.entries.length]).toEqual([1, 1, 1]);
  });

  it('stopped after the message: it counts as sent, and the row moves on', async () => {
    const w = senderWorld();
    w.rows.move.mockRejectedValueOnce(new Error('no database'));
    await expect(w.sender.link(row, facts, SAUDI_QUOTE)).rejects.toThrow('no database');
    expect(await w.sender.link(row, facts, SAUDI_QUOTE)).toBe(true);
    expect([w.messages.length, w.moves.length]).toEqual([1, 1]);
  });

  it('two runs at once make one link and one message', async () => {
    const w = senderWorld();
    const both = [1, 2].map(() => w.sender.link(row, facts, SAUDI_QUOTE));
    expect(await Promise.all(both)).toEqual([true, true]);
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
    expect(await w.sender.link(row, facts, SAUDI_QUOTE)).toBe(false);
    expect([w.links.table.length, w.messages.length]).toEqual([1, 0]);
    expect(w.moves).toEqual([expect.objectContaining({ to: 'link_sent', linkId: made?.id })]);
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
