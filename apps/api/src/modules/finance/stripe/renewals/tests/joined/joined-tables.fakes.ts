import { FINISHED_ID, GUARDIAN_ID, PHONE } from '@/modules/finance/stripe/testing/renewal.fakes';
import type { RenewalRow, RenewalState } from '@/modules/finance/stripe/renewals/renewals.types';
import {
  FamilyReadsRepo,
  RenewalFactsService,
  RenewalReadsRepo,
} from '@/modules/finance/stripe/renewals/store';
import { PackagesService } from '@/modules/finance/subscriptions';
import { STUDENT_ID } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { SALES_A } from '@/modules/finance/subscriptions/tests/test-app';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { RENEWAL_KEYS, SendGate, TemplatesRepo } from '@/modules/messaging/whatsapp';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import type { StripeMocks } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import {
  FAMILY,
  type Harness,
  joinedWorld,
  type JoinedWorld,
  queued,
  type StoredMessage,
} from './joined-family.fakes';

const TEMPLATES = [
  {
    key: 'academy_package_renewal_link_v1',
    body_ar: 'انتهت باقة {{1}} ({{2}}). التجديد بقيمة {{3}}: {{4}} شكرًا.',
    buttons: [],
  },
  { key: 'package_finished', body_ar: 'انتهت باقة {{1}}.', buttons: [] },
];

/** The real job, sender, facts, pay page and cancel of one app over these tables in memory. */
export function joined(h: Harness): JoinedWorld {
  const w = joinedWorld(h);
  renewalRows(h.s, w);
  linkTable(h.s, w);
  familyReads(h, w);
  switchesAndTemplates(h, w);
  const facts = new RenewalFactsService(
    h.app.get(RenewalReadsRepo),
    h.app.get(FamilyReadsRepo),
    h.app.get(PackagesService),
  );
  h.s.facts.of.mockImplementation((rows, now) => facts.of(rows, now));
  h.s.facts.withMessages.mockImplementation((rows, now) => facts.withMessages(rows, now));
  return w;
}

/** package_renewals, with the compare-and-set of its repo. */
function renewalRows({ renewals }: StripeMocks, w: JoinedWorld): void {
  const change = (patch: Partial<RenewalRow>, when: (row: RenewalRow) => boolean): boolean => {
    const has = w.rows.some(when);
    const changed_at = new Date().toISOString();
    w.rows = w.rows.map((row) => (when(row) ? { ...row, changed_at, ...patch } : row));
    return has;
  };
  const isOpen = (row: RenewalRow): boolean => row.state !== 'closed';
  renewals.open.mockImplementation(async () => w.rows.filter(isOpen));
  renewals.byLink.mockImplementation(async (id) => w.rows.find((r) => r.link_id === id) ?? null);
  renewals.maker.mockResolvedValue(SALES_A.id);
  renewals.close.mockImplementation(async (_id, why) => change({ state: 'closed', why }, isOpen));
  renewals.told.mockImplementation(async (_id, told_why) => {
    w.rows = w.rows.map((row) => ({ ...row, told_why }));
  });
  renewals.move.mockImplementation(async (i: { to: RenewalState; from: string; linkId?: string }) =>
    change({ state: i.to, ...(i.linkId && { link_id: i.linkId }) }, (row) => row.state === i.from),
  );
  renewals.withdraw.mockImplementation(async () => {
    for (const m of w.messages.filter((sent) => sent.status === 'queued'))
      Object.assign(m, { status: 'failed', error_code: 'stale' });
  });
}

/** payment_links: the one link of the world exists once it was inserted. */
function linkTable({ links, renewals, renewalMessages }: StripeMocks, w: JoinedWorld): void {
  links.byRequest.mockImplementation(async () => (w.isLinkMade ? w.link : null));
  links.insert.mockImplementation(async (row: Partial<LinkRow>) => {
    w.link = { ...w.link, ...row, status: 'open' };
    w.isLinkMade = true;
    return w.link;
  });
  links.packageRequestId.mockImplementation(
    async (id: string) => w.packages.find((p) => p.id === id)?.client_request_id,
  );
  renewals.renewLink.mockImplementation(async (_id, until: Date) => {
    if (w.link.status !== 'open') return false;
    w.link = { ...w.link, expires_at: until.toISOString() };
    return true;
  });
  renewalMessages.queue.mockImplementation(async (row: Partial<StoredMessage>) => queued(w, row));
}

function familyReads({ app }: Harness, w: JoinedWorld): void {
  const byKey = (prefix: string) =>
    w.messages.find((m) => m.dedup_key === `${prefix}${FINISHED_ID}`) ?? null;
  const own = () => w.packages.find((p) => p.client_request_id === w.link.client_request_id);
  const reads: Partial<RenewalReadsRepo> = {
    students: async () => new Map([[FINISHED_ID, FAMILY]]),
    ownPackages: async () => new Map([own()].flatMap((p) => (p ? [[FINISHED_ID, p.id]] : []))),
    links: async () => new Map(w.isLinkMade ? [[FINISHED_ID, w.link]] : []),
    pausedStudents: async () => new Set(),
    openLessonStudents: async () => new Set(),
    sent: async () => {
      const { link, finished, reply } = RENEWAL_KEYS;
      const sent = { link: byKey(link), notice: byKey(finished), reply: byKey(reply) };
      return new Map([[FINISHED_ID, sent]]);
    },
  };
  const families: Partial<FamilyReadsRepo> = {
    phones: async () => new Map([[GUARDIAN_ID, [PHONE]]]),
    children: async () => [{ id: STUDENT_ID, name: FAMILY.name, guardian_id: GUARDIAN_ID }],
    messages: async () => [...w.messages],
    paymentTimes: async () => new Map(),
    stoppedPhones: async () => new Set(),
  };
  Object.assign(app.get(RenewalReadsRepo), reads);
  Object.assign(app.get(FamilyReadsRepo), families);
}

function switchesAndTemplates({ app }: Harness, w: JoinedWorld): void {
  Object.assign(app.get(NotificationPolicy), { known: async () => w.rule });
  Object.assign(app.get(SendGate), { switches: async () => w.switches });
  Object.assign(app.get(TemplatesRepo), {
    sendable: async () => TEMPLATES,
    cached: async (key: string) => TEMPLATES.find((t) => t.key === key) ?? null,
  });
}
