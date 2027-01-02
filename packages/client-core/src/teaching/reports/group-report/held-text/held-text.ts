import type { ReportView } from '@ab/shared';
import type { ZodType } from 'zod';
import type { HeldFacts, NewerCopy } from './held-text.types';

type Versioned = Pick<ReportView, 'version'>;

/** The copy read last beside the open form's own; `same` compares what is typed with it. */
export function newerCopy(own: Versioned, read: Versioned, same: () => boolean): NewerCopy {
  if (read.version <= own.version) return 'none';
  return same() ? 'same' : 'other';
}

const REASONS: readonly ((facts: HeldFacts) => boolean)[] = [
  (f) => f.final,
  (f) => f.tried && f.newer === 'other',
  (f) => f.changed && f.unsent,
  (f) => f.changed && f.newer === 'other',
];

/**
 * Whether the server lacks what the form holds. That is another question than whether to send it
 * again: a send refused for good is not repeated, yet its text is in the open form alone.
 */
export const heldText = (facts: HeldFacts): boolean =>
  facts.newer !== 'same' && REASONS.some((holds) => holds(facts));

/** The same text once the server has trimmed it. */
export function sameBody(schema: ZodType, typed: object, read: object): boolean {
  const kept = (body: object) => JSON.stringify(schema.safeParse(body).data ?? body);
  return kept(typed) === kept(read);
}
