import { useNavigation } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';

interface TabLeave {
  /** Shows this screen's tab again, as it was left. */
  comeBack: () => void;
  /** Never asks again while this screen stays open. */
  leaveIt: () => void;
}

/** `onLeave` once the tab that holds this screen gave way to another tab, while `active`. */
export function useTabLeave(active: boolean, onLeave: (leave: TabLeave) => void): void {
  const tabs = useNavigation().getParent();
  const [settled, setSettled] = useState(false);
  const left = useEffectEvent((tabKey: string | undefined) => {
    const state = tabs?.getState();
    const own = state?.routes.find((r) => r.key === tabKey);
    // A screen over the tabs blurs them too: only another tab on show is a leave.
    if (!tabs || !own || state?.routes[state.index]?.key === tabKey) return;
    onLeave({ comeBack: () => tabs.navigate(own.name), leaveIt: () => setSettled(true) });
  });
  const watching = active && !settled;
  useEffect(
    () => (watching ? tabs?.addListener('blur', (e) => left(e.target)) : undefined),
    [tabs, watching],
  );
}
