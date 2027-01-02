import { vi } from 'vitest';
import type { ChargeQuote } from '@ab/money';
import type { RenewalProblem } from '@ab/shared';
import type { LinkCancel } from '@/modules/finance/stripe/links/link-cancel';
import { PackageRenewalsJob } from '@/modules/finance/stripe/renewals/package-renewals.job';
import type { LinkEnd, RenewalRow } from '@/modules/finance/stripe/renewals/renewals.types';
import {
  RenewalClosing,
  RenewalModes,
  RenewalRun,
  RenewalSteps,
} from '@/modules/finance/stripe/renewals/run';
import type {
  RenewalNotices,
  RenewalQuotes,
  RenewalSender,
  RenewalTemplates,
} from '@/modules/finance/stripe/renewals/send';
import type {
  RenewalCase,
  RenewalCases,
  RenewalLink,
  RenewalsRepo,
} from '@/modules/finance/stripe/renewals/store';
import type { NotificationPolicy } from '@/modules/messaging/notification-rules';
import type { SendGate } from '@/modules/messaging/whatsapp';
import { aQuote, aRow, someFacts } from './renewal.builder';

const RULE = { enabled: true, channels: ['whatsapp'], timing: null, number_id: null } as const;

/** What the fakes answer; a test changes it between two runs. */
const START = {
  rule: RULE as typeof RULE | (Omit<typeof RULE, 'enabled'> & { enabled: false }) | null,
  switches: { open: true, automaticOn: true } as { open: boolean; automaticOn: boolean } | Error,
  rows: [aRow()] as RenewalRow[],
  cases: {} as Record<string, Partial<RenewalCase>>,
  quote: aQuote() as ChargeQuote | null | Error,
  problems: [] as RenewalProblem[] | Error,
  end: 'ended' as LinkEnd,
  sending: 'queued' as Awaited<ReturnType<RenewalSender['link']>>,
};
export const OFF = { ...RULE, enabled: false } as const;

/** An open link of three days that nobody paid yet. */
export const aRenewalLink = (over: Partial<RenewalLink> = {}): RenewalLink => ({
  id: 'l1',
  client_request_id: 'r1',
  status: 'open',
  expires_at: '2027-01-14T09:00:00Z',
  processing: false,
  subscription_id: null,
  created_by: 'sales-1',
  token: 'token-of-the-link-0123456789abcdef',
  ...over,
});
export const QUEUED = {
  status: 'queued',
  error_code: null,
  error_text: null,
  expires_at: null,
} as const;
export const NOT_SENT = { link: null, notice: null, reply: null };

const answered = <T>(value: T | Error): Promise<T> =>
  value instanceof Error ? Promise.reject(value) : Promise.resolve(value);

const caseOf = (over: Partial<RenewalCase> = {}): RenewalCase => ({
  facts: someFacts(),
  link: null,
  sent: NOT_SENT,
  isPassedOn: false,
  answer: null,
  ...over,
});

type World = typeof START;

/** Fakes that only write down, in order, what the job asks them to do. */
function fakesOf(world: World, did: string[]) {
  const act =
    <T>(name: string, answer: () => T) =>
    (...args: unknown[]): Promise<T> => {
      did.push([name, ...args.filter((a) => !(a instanceof Object))].join(' '));
      return Promise.resolve(answer());
    };
  const done = (name: string) => vi.fn(act(name, () => undefined));
  const known = (open: readonly RenewalRow[]) =>
    new Map(open.map(({ subscription_id: id }) => [id, caseOf(world.cases[id])]));
  const tell = done('tell');
  return {
    rows: {
      note: vi.fn(act('note', () => 0)),
      open: vi.fn(() => Promise.resolve(world.rows)),
      move: vi.fn(act('move', () => true)),
      attach: vi.fn(act('attach', () => true)),
      ...{ close: done('close'), forget: done('forget') },
      ...{ withdraw: done('withdraw'), reopenTasks: done('reopen') },
    },
    cases: { of: vi.fn((open: readonly RenewalRow[]) => Promise.resolve(known(open))) },
    sender: {
      link: vi.fn(act('send link', () => world.sending)),
      notice: vi.fn(act('send notice', () => true)),
      reply: vi.fn(act('send reply', () => true)),
    },
    notices: { tell },
    links: { close: vi.fn(act('end link', () => world.end)) },
    quotes: { of: vi.fn(() => answered(world.quote)) },
    templates: { ready: vi.fn(() => answered(world.problems)) },
    policy: { known: vi.fn(() => Promise.resolve(world.rule)) },
    gate: { switches: vi.fn(() => answered(world.switches)) },
  };
}

type Parts = Readonly<Record<keyof ReturnType<typeof fakesOf>, unknown>>;

function jobOver(fakes: Parts): PackageRenewalsJob {
  const rows = fakes.rows as RenewalsRepo;
  const notices = fakes.notices as RenewalNotices;
  const links = fakes.links as LinkCancel;
  const sender = fakes.sender as RenewalSender;
  const quotes = fakes.quotes as RenewalQuotes;
  const cases = fakes.cases as RenewalCases;
  const templates = fakes.templates as RenewalTemplates;
  const policy = fakes.policy as NotificationPolicy;
  const gate = fakes.gate as SendGate;
  const closing = new RenewalClosing(rows, links, notices);
  const steps = new RenewalSteps(rows, closing, sender, quotes);
  const run = new RenewalRun(rows, cases, templates, steps);
  return new PackageRenewalsJob(new RenewalModes(policy, gate), rows, run);
}

/** Online payment is switched on, with the keys of a sandbox. */
export function paymentsOn(): void {
  vi.stubEnv('STRIPE_ENABLED', 'true');
  vi.stubEnv('STRIPE_API_KEY', 'rk_test_abc123');
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_test0123456789');
}

/**
 * The job over those fakes, with the payments on; `did` is what it did, and `world` may change
 * between two runs. `real` puts real parts in the place of some.
 */
export function aWorld(over: Partial<World> = {}, real: Partial<Parts> = {}) {
  paymentsOn();
  const world: World = { ...START, ...over };
  const did: string[] = [];
  const fakes = fakesOf(world, did);
  return { ...fakes, world, did, job: jobOver({ ...fakes, ...real }) };
}
