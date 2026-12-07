import { t } from '@ab/web-kit';
import { bellFilterSchema } from './bell-filter.schemas';

/** The desktop popover caps its height; the phone sheet passes `bare` and flows (docs/66 §1). */
export const POPOVER_CLASS = 'max-h-[min(26rem,60dvh)] overflow-y-auto overscroll-contain';

export const BELL_FILTER_OPTIONS = bellFilterSchema.options.map((value) => ({
  value,
  label: t.bell.filter[value],
}));
