import { useBlocker } from '@tanstack/react-router';
import { useRelease } from '@ab/web-kit/components/ui/overlay/use-release';
import type { RouteLeaveGuardProps } from './RouteLeaveGuard.types';

/** With nothing to lose staying leads; else leaving is marked as the danger it is. */
const LOOK = {
  kept: { leaveLook: 'secondary', stayLook: 'primary' },
  lost: { leaveLook: 'danger-quiet', stayLook: 'secondary' },
} as const;

export function useRouteLeaveGuard(props: RouteLeaveGuardProps) {
  const { when, lossless = false, onStay } = props;
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) => when && current.pathname !== next.pathname,
    enableBeforeUnload: when && !lossless,
    withResolver: true,
  });
  useRelease(!when && blocker.status === 'blocked', blocker.proceed);
  const stay = () => {
    blocker.reset?.();
    onStay?.();
  };
  return { blocker, words: props.words, stay, ...LOOK[lossless ? 'kept' : 'lost'] };
}
