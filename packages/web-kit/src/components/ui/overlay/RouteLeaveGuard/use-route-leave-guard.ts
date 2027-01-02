import { useBlocker } from '@tanstack/react-router';
import type { RouteLeaveGuardProps } from './RouteLeaveGuard.types';

export function useRouteLeaveGuard(props: RouteLeaveGuardProps) {
  const { when, lossless = false, onStay } = props;
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) => when && current.pathname !== next.pathname,
    enableBeforeUnload: when && !lossless,
    withResolver: true,
  });
  const stay = () => {
    blocker.reset?.();
    onStay?.();
  };
  const leaveLook: 'secondary' | 'danger-quiet' = lossless ? 'secondary' : 'danger-quiet';
  const stayLook: 'primary' | 'secondary' = lossless ? 'primary' : 'secondary';
  return { blocker, words: props.words, stay, leaveLook, stayLook };
}
