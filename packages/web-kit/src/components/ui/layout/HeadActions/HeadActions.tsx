import { MoreMenu } from '@ab/web-kit/components/ui/overlay/more-menu';
import type { HeadActionsProps } from './HeadActions.types';
import { useHeadActions } from './use-head-actions';

/**
 * A page head's actions: the secondary ones, then the primary at
 * the inline-end. On phones (< 640px) only the primary and a «⋯» stay in the head.
 */
export function HeadActions({ primary, more, label }: HeadActionsProps) {
  const { phone } = useHeadActions();
  return (
    <div
      role={label ? 'group' : undefined}
      aria-label={label}
      className="ms-auto flex flex-wrap items-center gap-2.5"
    >
      {more && (phone ? <MoreMenu>{more}</MoreMenu> : more)}
      {primary}
    </div>
  );
}
