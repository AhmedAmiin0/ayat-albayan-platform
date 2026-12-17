import { SWIPE_MAX as MAX } from '../swipe';
import { useSwipeResponder } from '../use-swipe-responder';

/** The responder, plus the reply icon's opacity: shown once the bubble moves 16 pt either way. */
export function useSwipeReply(onReply: (() => void) | undefined) {
  const { x, pan } = useSwipeResponder(onReply);
  const shown = x.interpolate({
    inputRange: [-MAX, -16, 0, 16, MAX],
    outputRange: [1, 0, 0, 0, 1],
  });
  return { x, pan, shown };
}
