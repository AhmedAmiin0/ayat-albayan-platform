import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/** iOS presents one modal at a time, so what an item opens waits for this one to close. */
const AFTER_MENU_MS = Platform.OS === 'ios' ? 350 : 0;

/** Runs an action once the menu has closed; a chat left within the wait never runs it. */
export function useAfterClose(): (action: () => void) => void {
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
    },
    [],
  );
  return (action) => {
    pending.current = setTimeout(action, AFTER_MENU_MS);
  };
}
