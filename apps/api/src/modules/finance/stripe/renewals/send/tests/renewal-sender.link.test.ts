import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onSenderWake, resetSenderWake } from '@/common/jobs';
import { uuidFor } from '@/modules/finance/stripe/links/link-ids';
import {
  CHILD,
  FINISHED_ID,
  GUARDIAN_ID,
  omaniQuote,
  PHONE,
  renewalFacts,
  renewalRow,
  SAUDI_QUOTE,
} from '@/modules/finance/stripe/testing/renewal.fakes';
import { STUDENT_ID } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { DAY_END, MAKER, senderWorld } from './sender.fakes';

vi.hoisted(() => {
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});
vi.mock('@/modules/finance/stripe/renewals/plan', () => ({
  dayEnd: (tz: string, now: Date) =>
    tz === 'Asia/Riyadh' && now.toISOString().startsWith('2027-01-02') ? DAY_END : 'wrong',
}));

const NOW = new Date('2027-01-02T09:00:00Z');
const row = renewalRow();
const facts = renewalFacts();

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => {
  vi.useRealTimers();
  resetSenderWake();
});

describe('RenewalSender.link', () => {
  it('makes one link without a package, at today’s price, for seven days', async () => {
    const w = senderWorld();
    expect(await w.sender.link(row, facts, SAUDI_QUOTE)).toBe(true);
    expect(w.links.insert).toHaveBeenCalledWith({
      token: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
      student_id: STUDENT_ID,
      subscription_id: null,
      kind: 'renewal',
      package: '4',
      lessons: 4,
      duration: 90,
      amount: 145,
      reference_price: 145,
      currency: 'SAR',
      original_amount: null,
      original_currency: null,
      created_by: MAKER,
      client_request_id: uuidFor(`renewal:${FINISHED_ID}`),
      expires_at: '2027-01-09T09:00:00.000Z',
    });
  });

  it('a package quoted in rials is charged in riyals and keeps what the family was quoted', async () => {
    const w = senderWorld();
    const quote = omaniQuote();
    await w.sender.link(row, facts, quote);
    expect(w.links.table[0]).toMatchObject({
      amount: quote.afterDiscount,
      currency: 'SAR',
      original_amount: quote.converted_from?.quote.afterDiscount,
      original_currency: 'OMR',
    });
  });

  it('queues one message nobody wrote, to the main number, that dies at the end of the day', async () => {
    const w = senderWorld();
    await w.sender.link(row, facts, SAUDI_QUOTE);
    const url = `https://api.test.example/pay/${w.links.table[0]?.token ?? ''}`;
    expect(w.messages).toEqual([
      {
        direction: 'outbound',
        status: 'queued',
        phone_e164: PHONE,
        guardian_id: GUARDIAN_ID,
        template_key: 'academy_package_renewal_link_v1',
        template_params: { '1': CHILD, '2': '4 حلقات', '3': '145 ر.س', '4': url },
        dedup_key: `renewal_link:${FINISHED_ID}`,
        created_by: null,
        scheduled_for: NOW.toISOString(),
        expires_at: DAY_END,
      },
    ]);
  });

  it('link, then message, then the row’s next state, then the sender is woken', async () => {
    const w = senderWorld();
    onSenderWake(async () => void w.log.push('wake'));
    await w.sender.link(row, facts, SAUDI_QUOTE);
    await vi.advanceTimersByTimeAsync(0);
    expect(w.log).toEqual(['link', 'message', 'move', 'wake']);
    const linkId = w.links.table[0]?.id;
    expect(w.moves).toEqual([{ id: FINISHED_ID, from: 'waiting', to: 'link_sent', linkId }]);
  });

  it('the link’s audit row names no person, and no address', async () => {
    const w = senderWorld();
    await w.sender.link(row, facts, SAUDI_QUOTE);
    expect(w.entries).toEqual([
      expect.objectContaining({ actorId: null, entity: 'payment_links', action: 'create' }),
    ]);
    expect(JSON.stringify(w.entries)).not.toContain(w.links.table[0]?.token);
  });
});
