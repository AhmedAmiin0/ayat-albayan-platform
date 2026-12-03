import { cn } from '@ab/web-kit/lib/utils';
import { HEADING } from './section-header.helpers';
import type { SectionHeaderProps } from './SectionHeader.types';

/** A section's heading: one small semibold line in ink-2 with an optional action at the end. */
export function SectionHeader({ title, id, action, level = 2, className }: SectionHeaderProps) {
  const Heading = HEADING[level];
  return (
    <div className={cn('flex min-h-8 items-center justify-between gap-3', className)}>
      <Heading id={id} className="text-sm font-semibold text-ink-2">
        {title}
      </Heading>
      {action}
    </div>
  );
}
