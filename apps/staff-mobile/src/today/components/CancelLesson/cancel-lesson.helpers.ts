import { t } from '@ab/mobile-kit';
import { CANCEL_BY, type CancelRequest } from '@ab/schedule';
import type { CancelDraft } from './CancelLesson.types';

export const scopePills = () =>
  (['one', 'rule'] as const).map((s) => ({ value: s, label: t.lessons.scope[s] }));
export const byPills = () => CANCEL_BY.map((b) => ({ value: b, label: t.lessons.by[b] }));

/** The request once a canceller is picked and a reason written; null until then. */
export function cancelRequest({ scope, by, reason }: CancelDraft): CancelRequest | null {
  const trimmed = reason.trim();
  return by === '' || trimmed === '' ? null : { scope, by, reason: trimmed };
}
