import { useBlocker } from '@tanstack/react-router';
import type { RouteLeaveGuardProps } from './RouteLeaveGuard.types';

export function useRouteLeaveGuard({ when }: Pick<RouteLeaveGuardProps, 'when'>) {
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) => when && current.pathname !== next.pathname,
    enableBeforeUnload: when,
    withResolver: true,
  });
  return { blocker };
}
