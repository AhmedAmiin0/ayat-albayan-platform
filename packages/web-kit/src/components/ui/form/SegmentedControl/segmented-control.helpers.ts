import type { SegmentOption, SegmentSize } from './SegmentedControl.types';

// Compact segments match the kit's icon buttons: 44 px on touch and under 640 px, 34 px otherwise.
export const SEGMENT: Readonly<Record<SegmentSize, string>> = {
  regular: 'gap-1.5 px-3 py-1 sm:min-h-[30px]',
  compact:
    'min-w-11 justify-center px-1.5 sm:min-h-8.5 sm:min-w-8.5 pointer-coarse:min-h-11 pointer-coarse:min-w-11',
};

export const TRACK: Readonly<Record<SegmentSize, string>> = {
  regular: 'p-[3px]',
  compact: 'shrink-0 p-0.5',
};

export const isShortened = <V extends string>(o: SegmentOption<V>, size: SegmentSize) =>
  size === 'compact' && (o.icon !== undefined || o.short !== undefined);

export const textOf = <V extends string>(o: SegmentOption<V>, size: SegmentSize) =>
  isShortened(o, size) ? o.short : o.label;
