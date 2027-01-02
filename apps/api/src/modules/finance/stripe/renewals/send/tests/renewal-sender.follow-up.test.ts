import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import {
  CHILD,
  FINISHED_ID,
  GUARDIAN_ID,
  PHONE,
  renewalFacts,
  renewalRow,
} from '@/modules/finance/stripe/testing/renewal.fakes';
import { LINK_ID, linkRow, TOKEN } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import { DAY_END, senderWorld } from './sender.fakes';

vi.hoisted(() => {
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});
vi.mock('@/modules/finance/stripe/renewals/plan', () => ({ dayEnd: () => DAY_END }));

const NOW = new Date('2027-01-02T09:00:00Z');
const facts = renewalFacts();
const row = renewalRow({ state: 'link_sent', link_id: LINK_ID });

function world(link = linkRow({ subscription_id: null, client_request_id: 'of-the-row' })) {
  const w = senderWorld();
  w.links.table.push(link);
  return w;
}

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => {
  vi.useRealTimers();
  setNumbersOverlay(null);
});

describe('RenewalSender.notice: «the package is finished»', () => {
  it('queues the template with the child’s name, under the key used by hand before', async () => {
    const w = world();
    expect(await w.sender.notice(row, facts)).toBe(true);
    expect(w.messages).toEqual([
      expect.objectContaining({
        phone_e164: PHONE,
        guardian_id: GUARDIAN_ID,
        template_key: 'package_finished',
        template_params: { '1': CHILD },
        dedup_key: `package_finished:${FINISHED_ID}`,
        created_by: null,
        expires_at: DAY_END,
      }),
    ]);
    expect(w.moves).toEqual([{ id: FINISHED_ID, from: 'link_sent', to: 'notice_sent' }]);
  });

  it('a family that has this message already gets no second one, and the row moves on', async () => {
    const w = world();
    w.messages.push({ dedup_key: `package_finished:${FINISHED_ID}` } as never);
    expect(await w.sender.notice(row, facts)).toBe(true);
    expect([w.messages.length, w.moves.length]).toEqual([1, 1]);
  });

  it('the link’s seven days do not count while we wait for an answer', async () => {
    const w = world(linkRow({ expires_at: '2026-12-01T00:00:00Z' }));
    expect(await w.sender.notice(row, facts)).toBe(true);
  });

  it('nothing is queued once the link is cancelled or gone', async () => {
    const cancelled = world(linkRow({ status: 'cancelled' }));
    const gone = world();
    expect(await cancelled.sender.notice(row, facts)).toBe(false);
    expect(await gone.sender.notice({ ...row, link_id: null }, facts)).toBe(false);
    for (const w of [cancelled, gone]) expect([w.messages, w.moves]).toEqual([[], []]);
  });
});

describe('RenewalSender.reply: the link as the answer to the family', () => {
  const to = { kind: 'text', phone: '+966550000002', line: 'chat', at: NOW.toISOString() } as const;

  it('starts the link’s seven days again, then answers where the family wrote', async () => {
    setNumbersOverlay({ values: {}, numberIds: { chat: 'n-chat', notifications: 'n-other' } });
    const w = world();
    expect(await w.sender.reply({ ...row, state: 'notice_sent' }, facts, to)).toBe(true);
    expect(w.rows.renewLink).toHaveBeenCalledWith(LINK_ID, new Date('2027-01-09T09:00:00Z'));
    expect(w.messages).toEqual([
      {
        direction: 'outbound',
        status: 'queued',
        phone_e164: '+966550000002',
        guardian_id: GUARDIAN_ID,
        body: expect.stringContaining(`https://api.test.example/pay/${TOKEN}`),
        line: 'chat',
        number_id: 'n-chat',
        dedup_key: `renewal_reply:${FINISHED_ID}`,
        created_by: null,
        scheduled_for: NOW.toISOString(),
        expires_at: '2027-01-02T10:00:00.000Z',
      },
    ]);
    expect(w.moves).toEqual([{ id: FINISHED_ID, from: 'notice_sent', to: 'reply_sent' }]);
  });

  it('answers also before the fallback went out', async () => {
    const w = world();
    await w.sender.reply(row, facts, { ...to, line: 'notifications' });
    expect(w.messages[0]).toMatchObject({ line: 'notifications', number_id: null });
    expect(w.moves[0]).toMatchObject({ from: 'link_sent', to: 'reply_sent' });
  });

  it('a link that is no longer open brings no message', async () => {
    const w = world();
    w.rows.renewLink.mockResolvedValue(false);
    expect(await w.sender.reply(row, facts, to)).toBe(false);
    expect([w.messages, w.moves]).toEqual([[], []]);
  });

  it('a link cancelled right after its days were renewed brings none either', async () => {
    const w = world(linkRow({ status: 'cancelled' }));
    expect(await w.sender.reply(row, facts, to)).toBe(false);
    expect(w.messages).toEqual([]);
  });
});
