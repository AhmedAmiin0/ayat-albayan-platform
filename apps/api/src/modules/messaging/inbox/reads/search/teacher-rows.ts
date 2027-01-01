import { maskBody, maskPhones } from '@/common/rules/phone-mask';
import { shownBody } from '@/common/infra/crm-history/crm-history-link';
import type { SearchRow } from './chat-search.repo';

const masked = (mask: (text: string) => string, text: string | null): string | null =>
  text === null ? null : mask(text);

/**
 * A message as a teacher may search it (docs/71 Part 2). It is masked before it is matched and
 * cut: matched on the raw text, a hit or no hit would tell her a number digit by digit, and a
 * snippet cut inside a number would keep the digits before the cut. An old-CRM file has no text
 * (its body is only its storage link, and once masked it would no longer be known as one).
 */
export const teacherRow = <R extends SearchRow>(row: R): R => ({
  ...row,
  body: masked(maskBody, shownBody(row)),
  media_name: masked(maskPhones, row.media_name),
});
