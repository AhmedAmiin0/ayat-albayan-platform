import { cn } from '@ab/web-kit/lib/utils';

/** Grid placement of the header parts, with or without the glyph tile. */
export const headerClasses = (hasGlyph: boolean) => ({
  root: cn(
    'grid shrink-0 items-start gap-x-3.5 gap-y-1',
    // Phones: the glyph tile shares the first row with the close button, the title gets
    // the full width under them (docs/07 §6 Dialog, phone crop).
    'grid-cols-[minmax(0,1fr)_auto]',
    hasGlyph && 'sm:grid-cols-[auto_minmax(0,1fr)_auto]',
  ),
  title: cn(
    'font-display text-[22px] font-bold leading-normal wrap-anywhere sm:text-[27px]',
    hasGlyph && 'max-sm:col-span-full max-sm:row-start-2',
  ),
  close: cn(
    'mt-0.5',
    hasGlyph && 'max-sm:col-start-2 max-sm:row-start-1 max-sm:justify-self-end',
  ),
  description: cn('col-span-full text-body text-ink-2', hasGlyph && 'sm:col-start-2'),
});
