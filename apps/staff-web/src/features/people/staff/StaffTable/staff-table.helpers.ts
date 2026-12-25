import { stackedClass } from '@/components/data-table/stacked-class';

/** A cell of any staff table; under 640 px the row stacks and the padding goes. */
export const CELL = 'border-b border-rule px-3 py-3 text-start align-middle';

export const HEAD = 'border-b border-rule px-3 py-2.5 text-start text-xs font-semibold text-ink-2';

/** The card around a table: clipped to its corners, which is no scroll box of its own. */
export const STAFF_TABLE_BOX = `overflow-clip ${stackedClass}`;

/** A column's name beside its value, once the row stacks and the head is gone. */
export const PHONE_LABEL = 'text-xs text-ink-3 sm:hidden';
