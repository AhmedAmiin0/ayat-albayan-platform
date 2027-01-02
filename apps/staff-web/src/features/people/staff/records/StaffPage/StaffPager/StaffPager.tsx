import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import type { StaffPagerProps } from './StaffPager.types';
import { WalkButtons } from './WalkButtons';

/** How many work now, and the way to the other pages when there is more than one. */
export function StaffPager({ page, after, onWalk }: StaffPagerProps) {
  const { working } = page.counts;
  const isOnlyPage = after.length === 0 && page.next_cursor === null;
  return (
    <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-ink-2 tabular-nums">
        {working > 0 && counted(t.hr.list.working, working)}
      </p>
      {!isOnlyPage && <WalkButtons next={page.next_cursor} after={after} onWalk={onWalk} />}
    </div>
  );
}
