import type { StaffTree as InboxMode } from '@ab/client-core';
import type { ForwardResponse } from '@ab/shared';
import { formatPhone } from '@ab/core';
import { t } from '@ab/web-kit';
import { showsPhone } from '@/features/messaging/inbox/shared/mode';

export interface ForwardSummary {
  text: string;
  /** Nothing went out: the error toast. */
  tone: 'info' | 'error';
}

/** A number inside the Arabic toast line, isolated LTR (docs/07 §14.4: never «966+»). */
const ltr = (text: string): string => `\u2066${text}\u2069`;

/** An unnamed chat: its number, or for a teacher (whose key is an opaque ref) a generic label. */
const unnamed = (key: string, mode: InboxMode): string =>
  showsPhone(mode) ? ltr(formatPhone(key)) : t.inbox.unknownNumber;

/** The toast after a forward; `names` maps each picked chat key to the name the picker showed. */
export function forwardSummary(
  res: ForwardResponse,
  names: ReadonlyMap<string, string | null>,
  mode: InboxMode,
): ForwardSummary {
  const sent = res.results.filter((r) => r.sent).length;
  const skipped = res.results.flatMap((r) =>
    r.sent
      ? []
      : [`${names.get(r.phone) ?? unnamed(r.phone, mode)}: ${t.inbox.forward.skip[r.reason]}`],
  );
  const head = t.inbox.forward.result
    .replace('{sent}', String(sent))
    .replace('{skipped}', String(skipped.length));
  return { text: [head, ...skipped].join('\n'), tone: sent === 0 ? 'error' : 'info' };
}
