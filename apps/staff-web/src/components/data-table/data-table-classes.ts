import { cn } from '@ab/web-kit';
import { tableBoxClass } from './TableBox';

/**
 * Under 640px rows stack (docs/07 §6 Data table): CSS only, td's become flex items; order them with
 * per-column `max-sm:order-n` meta classes. The head stays sr-only, so column names reach screen
 * readers (journey 6 counts its row on Pixel 7).
 */
const stackedClass = [
  'max-sm:[&_table]:block max-sm:[&_tbody]:block max-sm:[&_thead]:sr-only',
  'max-sm:[&_tbody_tr]:flex max-sm:[&_tbody_tr]:flex-wrap max-sm:[&_tbody_tr]:items-center',
  'max-sm:[&_tbody_tr]:gap-x-2.5 max-sm:[&_tbody_tr]:gap-y-0.5 max-sm:[&_tbody_tr]:border-b max-sm:[&_tbody_tr]:border-rule max-sm:[&_tbody_tr]:px-1 max-sm:[&_tbody_tr]:py-3',
  // Cells may wrap here, so Arabic gets its 1.5 line-height back (docs/07 §14.7); column widths
  // (w-px, w-[1%]) are for the table layout and would crush a flex item.
  'max-sm:[&_td]:w-auto max-sm:[&_td]:border-0 max-sm:[&_td]:p-0 max-sm:[&_td]:whitespace-normal max-sm:[&_td]:leading-normal',
].join(' ');

/** `relative` keeps absolute sr-only text inside the scroll clip (phone width). */
export const boxClass = (fill?: boolean, stacked?: boolean): string =>
  cn('relative overflow-x-auto', fill && tableBoxClass, stacked && stackedClass);

/** An empty fixed-height box: the one «nothing here» row fills it, its text centred. */
export const tableClass = (fill: boolean | undefined, empty: boolean): string =>
  cn('w-full border-collapse text-sm', fill && empty && 'h-full');
