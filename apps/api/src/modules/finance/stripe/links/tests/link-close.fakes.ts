import type { SubscriptionView } from '@ab/money';
import { vi } from 'vitest';
import type { StripeClients } from '@/modules/finance/stripe/gate/stripe-clients';
import type { AutomaticLinks } from '@/modules/finance/stripe/links/automatic';
import { LinkCancel } from '@/modules/finance/stripe/links/link-cancel';
import type { LinkDeps } from '@/modules/finance/stripe/links/link-deps';
import { LinkPackages } from '@/modules/finance/stripe/links/link-packages';
import type { LinkRow, PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import type { SubscriptionCancel, SubscriptionCreator } from '@/modules/finance/subscriptions';

type Own = Pick<SubscriptionView, 'status' | 'paid'> & { booked?: number };

interface Start {
  link?: Partial<LinkRow>;
  /** The package made with the link's request id; null = none yet. */
  own?: Own | null;
  /** The student's other links. */
  others?: LinkRow[];
  /** What Stripe says of each session. */
  sessions?: Record<string, 'open' | 'complete' | 'expired'>;
}

const PACKAGE = 'own-package';

/** One link, its own package and its Stripe sessions in memory; every write is in `log`. */
export function closeWorld(start: Start = {}) {
  const log: string[] = [];
  const sessions = { ...start.sessions };
  const state = {
    link: linkRow({ subscription_id: null, ...start.link }) as LinkRow | null,
    own: start.own ?? null,
  };
  const links = {
    get: vi.fn(async () => (state.link ? { ...state.link } : null)),
    cancel: vi.fn(async () => {
      if (state.link?.status !== 'open') return null;
      log.push('link cancelled');
      state.link = { ...state.link, status: 'cancelled' };
      return { ...state.link };
    }),
    packageRequestId: vi.fn(async () => linkRow().client_request_id),
    forStudent: vi.fn(async () => [state.link, ...(start.others ?? [])].filter((l) => l !== null)),
  };
  const view = async () => ({ id: PACKAGE, student: { id: 'student' }, ...state.own });
  const cancels = {
    view,
    check: async () => ({ block: null, booked: state.own?.booked ?? 0 }),
    cancel: vi.fn(async () => {
      log.push('package cancelled');
      state.own = { status: 'cancelled', paid: 0 };
    }),
  };
  const checkout = {
    retrieve: vi.fn(async (id: string) => ({ id, status: sessions[id] })),
    expire: vi.fn(async (id: string) => {
      log.push(`${id} expired`);
      sessions[id] = 'expired';
    }),
  };
  const api = { checkout: { sessions: checkout } };
  const clients = { client: vi.fn(async () => api) };
  const audit = { record: vi.fn(async () => undefined) };
  const packages = new LinkPackages(
    links as unknown as PaymentLinksRepo,
    cancels as unknown as SubscriptionCancel,
    { replay: async () => (state.own ? view() : null) } as unknown as SubscriptionCreator,
  );
  const cancel = new LinkCancel(
    { links, audit } as unknown as LinkDeps,
    packages,
    clients as unknown as StripeClients,
    {} as AutomaticLinks,
  );
  return { cancel, state, sessions, log, links, cancels, checkout, clients, audit };
}
