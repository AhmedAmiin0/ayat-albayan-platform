import { useEffect, useEffectEvent, useState } from 'react';
import { browserTabPort, logWarning, useFocusCheck, type GateStatus } from '@ab/mobile-kit';
import { goBackFrom } from '@/core/links/link-home';

/**
 * Opens a lesson's own meeting link, or a link's web page, in an in-app browser tab once it is
 * known (null: not yet, or not external). Its reader, a teacher where no gate is given, comes back
 * to the screen they pressed it on: the link's own leaves from beneath the tab, unless another
 * screen covers it by then. A tab that cannot open keeps the link screen and answers the link, for
 * the invalid-link screen's browser action.
 */
export function useOpenExternal(url: string | null, gate: GateStatus = 'teacher'): string | null {
  const [failed, setFailed] = useState<string | null>(null);
  const inFront = useFocusCheck();
  const onOpened = useEffectEvent(() => {
    if (inFront()) goBackFrom(gate)();
  });
  useEffect(() => {
    if (url === null) return;
    const fail = (error: unknown): void => {
      logWarning(error);
      setFailed(url);
    };
    void browserTabPort()
      .open(url)
      .then(() => onOpened(), fail);
  }, [url]);
  return failed;
}
