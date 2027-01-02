import { livePackages } from '@ab/money';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';
import { RENEWAL_KEYS } from '@/modules/messaging/whatsapp';
import { saidInWords } from './answers';
import { receiptsIn, staffWroteSince, writtenTo } from './family-messages';
import type { FactSources, FactsWithMessages, FamilyMessage, KnownPackage } from './store.types';

const DAY_MS = 86_400_000;
/** A family often pays for the next package just before or after the last lesson. */
const RECEIPT_DAYS = { before: 3, after: 2 } as const;
/** How far back the message before the first one may lie: it says whom that one answers. */
const CONTEXT_DAYS = 2;

const shifted = (at: string, days: number): string =>
  new Date(Date.parse(at) + days * DAY_MS).toISOString();
const earliest = (times: readonly string[]): string =>
  new Date(Math.min(...times.map((at) => Date.parse(at)))).toISOString();

const receiptsFrom = (k: KnownPackage): string => shifted(k.endedAt, -RECEIPT_DAYS.before);

/** From when payments and messages of these packages matter. */
export const paymentsSince = (known: readonly KnownPackage[]): string =>
  earliest(known.map(receiptsFrom));

export const messagesSince = (known: readonly KnownPackage[]): string =>
  shifted(earliest(known.flatMap((k) => [receiptsFrom(k), k.row.changed_at])), -CONTEXT_DAYS);

type Family = Pick<FactsWithMessages, 'messages'> & { phones: readonly string[] };

function familyOf({ student }: KnownPackage, s: FactSources): Family {
  const { id, phone_e164 } = student.guardian;
  const phones = [...new Set([phone_e164, ...(s.phones.get(id) ?? [])])];
  return { phones, messages: s.messages.filter((m) => phones.includes(m.phone_e164)) };
}

/** No payment of the family was entered after this message. */
function isUnanswered({ student }: KnownPackage, s: FactSources): (m: FamilyMessage) => boolean {
  const paid = (s.paymentTimes.get(student.guardian.id) ?? []).map((at) => Date.parse(at));
  return (m) => !paid.some((at) => at > Date.parse(m.created_at));
}

/** A photo or PDF around the last lesson that no payment entered later answers. */
function receiptWaiting(k: KnownPackage, s: FactSources, { messages }: Family): boolean {
  const window = { from: receiptsFrom(k), until: shifted(k.endedAt, RECEIPT_DAYS.after) };
  return receiptsIn(messages, window).some(isUnanswered(k, s));
}

/** The words of the family since the last lesson: a request to pay must not cross them. */
function saidSoFar(k: KnownPackage, s: FactSources, { messages }: Family): RenewalFacts['said'] {
  const isOpen = isUnanswered(k, s);
  return saidInWords(
    messages,
    (m) => Date.parse(m.created_at) > Date.parse(k.endedAt) && isOpen(m),
  );
}

const isPaused = ({ student, finished }: KnownPackage, s: FactSources): boolean =>
  student.status === 'paused' || finished.status === 'paused' || s.paused.has(student.id);

/** The other packages of the child: what came later, and what the link itself made. */
function packagesOf(k: KnownPackage, s: FactSources): Pick<RenewalFacts, 'after' | 'own'> {
  const ownId = s.ownIds.get(k.finished.id);
  const later = k.packages.slice(k.packages.indexOf(k.finished) + 1);
  return {
    after: livePackages(later).filter((p) => p.id !== ownId),
    own: k.packages.find((p) => p.id === ownId) ?? null,
  };
}

const writtenIn = (k: KnownPackage, s: FactSources, { messages }: Family) =>
  writtenTo(messages, {
    since: k.endedAt,
    children: s.children.filter((c) => c.guardian_id === k.student.guardian.id),
    studentId: k.student.id,
    ownKey: `${RENEWAL_KEYS.link}${k.finished.id}`,
  });

/** One finished package, out of everything that was read for the run. */
export function factsOf(k: KnownPackage, s: FactSources): FactsWithMessages {
  const { id, name, status, guardian } = k.student;
  const family = familyOf(k, s);
  const facts: RenewalFacts = {
    student: { id, name, status },
    guardian: { id: guardian.id, tz: guardian.tz, phones: family.phones },
    finished: k.finished,
    ...packagesOf(k, s),
    paused: isPaused(k, s),
    lessonOpen: s.openLessons.has(id),
    optedOut: family.phones.some((phone) => s.stopped.has(phone)),
    receiptWaiting: receiptWaiting(k, s, family),
    written: writtenIn(k, s, family),
    said: saidSoFar(k, s, family),
    staffWrote: staffWroteSince(family.messages, k.row.changed_at),
  };
  return { facts, messages: family.messages };
}
