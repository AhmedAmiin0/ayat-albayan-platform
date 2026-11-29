import { cn } from '@ab/web-kit/lib/utils';
import { TabBadge } from '@ab/web-kit/components/ui/layout/tab-parts/TabParts';
import type { TabTailProps } from './TabTail.types';

/** What follows a tab's label: its unread badge, then its count. */
export function TabTail({ badge, count, vertical }: TabTailProps) {
  return (
    <>
      {badge !== undefined && <TabBadge count={badge} />}
      {count !== undefined && (
        <>
          {/* The dotted leader points at a count, so it needs one. */}
          {vertical && (
            <span
              aria-hidden="true"
              className="hidden min-w-3 flex-1 -translate-y-1 border-b-[1.5px] border-dotted border-rule-strong shell:block"
            />
          )}
          <span className={cn('tabular-nums text-ink-3', !vertical && 'ms-1')}>{count}</span>
        </>
      )}
    </>
  );
}
