import type { TablesInsert } from '@ab/db';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';
import { toSubscriptionView } from '@/modules/finance/subscriptions';
import type { SubRow } from '@/modules/finance/subscriptions/shared/subscriptions.repo';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import {
  SUB_ID,
  STUDENT_ID,
  subRow,
  WEEKLY_SA,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { renewalFacts, renewalRow } from '@/modules/finance/stripe/testing/renewal.fakes';
import {
  LINK_ID,
  linkRow,
  stripeDefaults,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

const NO_BALANCES = { balances: new Map(), paid: new Map() };
export const LINK_AMOUNT = 130;

/** Puts one renewal link, its packages and its pages at Stripe in memory behind the mocks. */
export function payWorld(m: Mocks, s: StripeMocks) {
  resetMocks(m);
  stripeDefaults(s);
  const w = {
    link: linkRow({ subscription_id: null, kind: 'renewal', amount: LINK_AMOUNT }),
    packages: [] as SubRow[],
    facts: {} as Partial<RenewalFacts>,
    pages: new Map<string, 'open' | 'expired'>(),
  };
  packagesInMemory(m, w);
  linkInMemory(s, w);
  pagesInMemory(s, w);
  const own = () => w.packages.find((p) => p.client_request_id === w.link.client_request_id);
  s.renewals.byLink.mockImplementation(async (id: string) =>
    id === LINK_ID ? renewalRow({ state: 'link_sent', link_id: id }) : null,
  );
  s.facts.of.mockImplementation(async (rows: { subscription_id: string }[]) => {
    const made = own();
    const view = made ? toSubscriptionView(made, NO_BALANCES) : null;
    const facts = renewalFacts({ own: view, ...w.facts });
    return new Map(rows.map((r) => [r.subscription_id, facts]));
  });
  return w;
}
export type PayWorld = ReturnType<typeof payWorld>;

function packagesInMemory(m: Mocks, w: Pick<PayWorld, 'packages'>): void {
  const find = (by: (p: SubRow) => boolean) => w.packages.find(by) ?? null;
  m.subs.studentForQuote.mockResolvedValue({ id: STUDENT_ID, country: 'SA' });
  m.pricing.quote.mockResolvedValue(WEEKLY_SA);
  m.subs.byRequest.mockImplementation(async (id: string) =>
    find((p) => p.client_request_id === id),
  );
  m.subs.get.mockImplementation(async (id: string) => find((p) => p.id === id));
  m.subs.forStudent.mockImplementation(async () => [...w.packages]);
  m.subs.insert.mockImplementation(async (row: TablesInsert<'subscriptions'>) => {
    if (find((p) => p.client_request_id === row.client_request_id)) return null;
    const made = subRow({ ...row, id: SUB_ID });
    w.packages.push(made);
    return made;
  });
  m.cancels.cancel.mockImplementation(async ({ id }: { id: string }) => {
    for (const p of w.packages) if (p.id === id) p.status = 'cancelled';
    return { block: null, cancelled: [] };
  });
}

function linkInMemory(s: StripeMocks, w: Pick<PayWorld, 'link'>): void {
  const change = (patch: object, when: boolean) => {
    if (when) w.link = { ...w.link, ...patch };
    return when;
  };
  s.links.byToken.mockImplementation(async () => w.link);
  s.links.get.mockImplementation(async () => w.link);
  s.links.cancel.mockImplementation(async () =>
    change({ status: 'cancelled' }, w.link.status === 'open') ? w.link : null,
  );
  s.links.setSession.mockImplementation(
    async (i: { prev: string | null; session: string | null }) =>
      change({ stripe_session_id: i.session }, w.link.stripe_session_id === i.prev),
  );
  s.renewals.attach.mockImplementation(async (_link: string, subscription_id: string) =>
    change({ subscription_id }, w.link.status === 'open' && w.link.subscription_id === null),
  );
}

function pagesInMemory(s: StripeMocks, w: Pick<PayWorld, 'pages'>): void {
  const { sessions } = s.stripe.checkout;
  const page = (id: string) => ({ id, status: w.pages.get(id), url: `https://stripe.test/${id}` });
  sessions.create.mockImplementation(async () => {
    const id = `cs_test_${w.pages.size + 1}`;
    w.pages.set(id, 'open');
    return page(id);
  });
  sessions.retrieve.mockImplementation(async (id: string) => page(id));
  sessions.expire.mockImplementation(async (id: string) => void w.pages.set(id, 'expired'));
}
