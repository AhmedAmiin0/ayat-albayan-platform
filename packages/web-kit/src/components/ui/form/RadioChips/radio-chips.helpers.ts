import { cn } from '@ab/web-kit/lib/utils';
import type { ChipLook } from './RadioChips.types';

const PHONE_GRID = 'max-[480px]:grid max-[480px]:grid-cols-3';
const PHONE_SCROLL =
  'max-[480px]:flex-nowrap max-[480px]:overflow-x-auto max-[480px]:pb-1 max-[480px]:[&>label]:shrink-0';
const PHONE_EQUAL_CHIP =
  'max-[480px]:flex max-[480px]:h-full max-[480px]:justify-center max-[480px]:px-2 max-[480px]:py-2 max-[480px]:text-center';

// The act edge and wash (5.15:1, docs/07) say «not every week» before the text is read.
const EDGE = {
  plain: 'border-input',
  act: 'border-act bg-act-soft text-act',
} as const;

export const rowClass = ({ equal, scroll }: ChipLook) =>
  cn('flex flex-wrap gap-2', equal && PHONE_GRID, scroll && PHONE_SCROLL);

export const chipClass = ({ equal, invalid, tone, stacked }: ChipLook) =>
  cn(
    'inline-flex min-h-12 items-center rounded-md border px-4 text-sm font-medium text-ink-2',
    equal && PHONE_EQUAL_CHIP,
    stacked && 'flex-col justify-center py-1 leading-tight',
    invalid ? 'border-danger' : EDGE[tone ?? 'plain'],
    // Selected: the lapis edge doubled by an inset ring (≥ 3:1 in both themes, stronger
    // than the unselected input edge) on the green wash, the label in semibold ink.
    'peer-checked:border-lapis peer-checked:bg-lapis-wash peer-checked:ring-1 peer-checked:ring-inset',
    'peer-checked:ring-lapis peer-checked:font-semibold peer-checked:text-ink',
    'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
    'hover:bg-sunk peer-disabled:cursor-not-allowed peer-disabled:opacity-60',
  );
