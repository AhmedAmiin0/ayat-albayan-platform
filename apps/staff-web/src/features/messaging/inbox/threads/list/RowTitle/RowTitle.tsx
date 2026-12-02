import { cn } from '@ab/web-kit';
import type { RowTitleProps } from './RowTitle.types';

export function RowTitle({ name, unread, phoneTitle }: RowTitleProps) {
  return (
    <span className="flex min-w-0 items-baseline gap-2">
      {unread && (
        <i aria-hidden="true" className="size-[7px] shrink-0 self-center rounded-full bg-act" />
      )}
      <span
        dir={phoneTitle ? 'ltr' : undefined}
        className={cn('min-w-0 truncate tabular-nums', unread ? 'font-bold' : 'font-semibold')}
      >
        {name}
      </span>
    </span>
  );
}
