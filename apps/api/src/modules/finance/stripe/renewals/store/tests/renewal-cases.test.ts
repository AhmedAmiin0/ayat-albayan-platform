import { describe, expect, it, vi } from 'vitest';
import type { RenewalFactsService } from '@/modules/finance/stripe/renewals/store/renewal-facts';
import { RenewalCases } from '@/modules/finance/stripe/renewals/store/renewal-cases';
import type { RenewalReadsRepo } from '@/modules/finance/stripe/renewals/store/renewal-reads.repo';
import type {
  FactsWithMessages,
  OwnMessages,
  RenewalLink,
} from '@/modules/finance/stripe/renewals/store/store.types';
import { ago, aRow, NOW, someFacts } from '@/modules/finance/stripe/renewals/tests/renewal.builder';
import { aSent, PHONE, wrote } from './family-message.builder';

const LINK: RenewalLink = {
  id: 'l1',
  client_request_id: 'r1',
  status: 'open',
  expires_at: ago(-99),
  processing: false,
  subscription_id: null,
  created_by: 'sales-1',
  token: 'token-of-the-link-0123456789abcdef',
};
const NONE: OwnMessages = { link: null, notice: null, reply: null };
const SENT: OwnMessages = {
  ...NONE,
  link: { status: 'sent', error_code: null, error_text: null, expires_at: null },
};

function casesOver(read: Map<string, FactsWithMessages>, link?: RenewalLink) {
  const facts = { withMessages: vi.fn<RenewalFactsService['withMessages']>(async () => read) };
  const reads = {
    links: vi.fn<RenewalReadsRepo['links']>(async () => new Map(link ? [['finished', link]] : [])),
    sent: vi.fn<RenewalReadsRepo['sent']>(async () => new Map(link ? [['finished', SENT]] : [])),
  };
  const service = new RenewalCases(
    facts as unknown as RenewalFactsService,
    reads as unknown as RenewalReadsRepo,
  );
  return { service, facts, reads };
}
const read = (messages = [wrote('نعم')]) =>
  new Map([['finished', { facts: someFacts(), messages }]]);

describe('RenewalCases: everything the job asks about an open row', () => {
  it('the facts, the link, our own messages and the answer since the last step', async () => {
    const { service } = casesOver(read(), LINK);
    const answer = { kind: 'text', phone: PHONE, line: 'chat', at: ago(1) };
    const expected = {
      ...{ facts: someFacts(), link: LINK, sent: SENT, answer },
      isPassedOn: false,
    };
    expect((await service.of([aRow()], NOW)).get('finished')).toEqual(expected);
    const later = aRow({ changed_at: ago(0.5) });
    expect((await service.of([later], NOW)).get('finished')).toMatchObject({ answer: null });
  });

  it('before anything was made: no link, no message', async () => {
    const { service } = casesOver(read([]));
    const expected = {
      ...{ facts: someFacts(), link: null, sent: NONE, answer: null },
      isPassedOn: false,
    };
    expect((await service.of([aRow()], NOW)).get('finished')).toEqual(expected);
  });

  const address = `https://api.example.test/pay/${LINK.token}`;
  it.each([
    ['the office sent this link by hand, before the last step too', { created_at: ago(9) }, true],
    ['her message failed', { status: 'failed', error_code: '131049' }, false],
    ['it is our own answer', { dedup_key: 'renewal_reply:finished', created_by: null }, false],
    ['the family sent it back to us', { direction: 'inbound' }, false],
    ['it is another link', { body: 'https://api.example.test/pay/another' }, false],
  ] as const)('passed on by a person: %s', async (_name, over, isPassedOn) => {
    const messages = [aSent({ body: `للدفع: ${address}`, ...over })];
    const { service } = casesOver(read(messages), LINK);
    expect((await service.of([aRow()], NOW)).get('finished')).toMatchObject({ isPassedOn });
  });

  it('a row that cannot be read is left out', async () => {
    const { service } = casesOver(read());
    const cases = await service.of([aRow(), aRow({ subscription_id: 'gone' })], NOW);
    expect([...cases.keys()]).toEqual(['finished']);
  });

  it('no rows: no read', async () => {
    const { service, facts, reads } = casesOver(read());
    expect(await service.of([], NOW)).toEqual(new Map());
    expect(facts.withMessages).not.toHaveBeenCalled();
    expect(reads.links).not.toHaveBeenCalled();
  });
});
