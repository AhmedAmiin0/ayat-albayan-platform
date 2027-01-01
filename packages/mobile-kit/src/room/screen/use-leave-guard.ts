import { useEffect, useEffectEvent, useRef } from 'react';

/** What the guard reads of react-navigation's `beforeRemove` event. */
export interface BeforeRemove {
  preventDefault: () => void;
  data: { action: { type: string } };
}

/** The app's navigator, as a `beforeRemove` subscription (navigation.addListener). */
export type BackSource = (listener: (e: BeforeRemove) => void) => () => void;

/** Only a step back is held: a sign-out (reset) or a replace still navigates away. */
const BACK: readonly string[] = ['GO_BACK', 'POP'];

/**
 * Android back asks first instead of dropping the lesson; no navigator source does nothing. The
 * returned `exit` lets the screen's own way out pass (open in the browser): the back it starts
 * runs the navigator's beforeRemove at once, before the leave has rendered. A rejoin holds again.
 */
export function useLeaveGuard(
  source: BackSource | undefined,
  active: boolean,
  onAsk: () => void,
): () => void {
  const ask = useEffectEvent(onAsk);
  const exiting = useRef(false);
  useEffect(() => {
    if (!source || !active) return undefined;
    exiting.current = false;
    return source((e) => {
      if (exiting.current || !BACK.includes(e.data.action.type)) return;
      e.preventDefault();
      ask();
    });
  }, [source, active]);
  return () => {
    exiting.current = true;
  };
}
