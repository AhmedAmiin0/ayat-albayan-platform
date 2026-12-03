import { t, type FilterPill } from '@ab/mobile-kit';
import { z } from 'zod';

/** Every month, or one month the arrows step through. */
const monthSpan = z.enum(['all', 'one']);
type MonthSpan = z.infer<typeof monthSpan>;

/** Read on each render so a language switch relabels them. */
export const spanPills = (): FilterPill<MonthSpan>[] => [
  { value: 'all', label: t.assistants.ledger.allMonths },
  { value: 'one', label: t.mobileSalesMoney.oneMonth },
];

export const spanOf = (month: string): MonthSpan => (month === '' ? 'all' : 'one');

export const monthOf = (span: MonthSpan, latest: string): string => (span === 'all' ? '' : latest);
