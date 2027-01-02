import type { NotificationsOverview, RenewalPreview, RenewalProblem } from '@ab/shared';
import { ApiError, t } from '@ab/web-kit';
import { fillText } from '@/features/messaging/notification-rules/rule-text';

const P = t.paymentLinks.auto.preview;

interface ReadPreview {
  data: RenewalPreview | undefined;
  error: unknown;
}

/** A build without the payments does not know the list at all. */
export const isNotBuiltIn = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 404;

const problemsOf = ({ data, error }: ReadPreview): readonly RenewalProblem[] =>
  isNotBuiltIn(error) ? ['payments_off'] : (data?.problems ?? []);

/** The templates as the page of the templates calls them; `old` waits with rows nobody wants. */
const TEMPLATES = {
  link: t.templates.names.academy_package_renewal_link_v1,
  finished: t.templates.names.package_finished,
  old: t.templates.names.renewal_due,
};

/** What stands in the way of every message, in words; no line when nothing does. */
export const problemWords = (read: ReadPreview): string[] =>
  problemsOf(read).map((problem) => fillText(P.problems[problem], TEMPLATES));

/** The doubtful cases reach the assistant by this notification; null while it is on. */
export function bellOffText(overview: NotificationsOverview | undefined): string | null {
  const bell = overview?.entries.find((entry) => entry.key === 'payment_due');
  const { name } = t.notificationCatalogue.entries.payment_due;
  return bell?.state === 'off' ? fillText(P.bellOff, { name }) : null;
}

/** What the resting yes is described by: what stands in the way, else the question still open. */
export function heldByOf(
  { problems, isStopped }: { problems: readonly string[]; isStopped: boolean },
  ids: { problems: string; old: string },
): string | undefined {
  if (problems.length > 0) return ids.problems;
  return isStopped ? undefined : ids.old;
}
