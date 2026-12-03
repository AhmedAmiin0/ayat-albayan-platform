import { cn } from '@ab/web-kit/lib/utils';
import { PILL } from './pill.helpers';
import type { PillProps } from './Pill.types';

export function Pill({ tone, children, className }: PillProps) {
  return (
    <span
      data-tone={tone}
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs',
        'font-semibold tabular-nums',
        PILL[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
