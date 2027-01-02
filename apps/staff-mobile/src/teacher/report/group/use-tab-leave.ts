import { useNavigation } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';

interface TabLeave {
  /** Shows this screen's tab again, as it was left. */
  comeBack: () => void;
  /** Never asks again while this screen stays open. */
  leaveIt: () => void;
}

interface TabsState {
  index: number;
  routes: readonly { key: string; name: string }[];
}

/** The left tab's name. A screen over the tabs blurs them too: only another tab is a leave. */
function leftTab(state: TabsState | undefined, tabKey: string | undefined): string | null {
  const { routes, index } = state ?? { routes: [], index: 0 };
  const moved = routes[index]?.key !== tabKey;
  return moved ? (routes.find((r) => r.key === tabKey)?.name ?? null) : null;
}

/** `onLeave` once the tab that holds this screen gave way to another tab, while `active`. */
export function useTabLeave(active: boolean, onLeave: (leave: TabLeave) => void): void {
  const tabs = useNavigation().getParent();
  const [settled, setSettled] = useState(false);
  const left = useEffectEvent((tabKey: string | undefined) => {
    const own = leftTab(tabs?.getState(), tabKey);
    if (own) onLeave({ comeBack: () => tabs?.navigate(own), leaveIt: () => setSettled(true) });
  });
  const watching = active && !settled;
  useEffect(
    () => (watching ? tabs?.addListener('blur', (e) => left(e.target)) : undefined),
    [tabs, watching],
  );
}
