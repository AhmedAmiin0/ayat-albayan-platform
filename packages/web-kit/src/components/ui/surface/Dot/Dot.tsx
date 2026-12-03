import { cn } from '@ab/web-kit/lib/utils';
import { DOT } from './dot.helpers';
import type { DotProps } from './Dot.types';

export function Dot({ tone, children, live = false, className }: DotProps) {
  return (
    <span
      data-tone={tone}
      className={cn('inline-flex items-center gap-1.5 text-xs font-medium text-ink-2', className)}
    >
      <span
        aria-hidden="true"
        className={cn('size-2 shrink-0 rounded-full', DOT[tone], live && 'animate-pop-in')}
      />
      {children}
    </span>
  );
}
