import { useEffect, useState } from 'react';
import { browserTabPort, logWarning, useScreenFocused, type GateStatus } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';

/**
 * Opens a lesson's own meeting link, or a meeting's web page, in an in-app browser tab once it is
 * known (null: not yet, or not external). The reader's landing (only a teacher reaches a lesson's
 * target) replaces the link screen beneath the tab, so back never returns to its spinner. A tab
 * that cannot open keeps the link screen and answers the link, for the invalid-link screen's
 * browser action. Under another screen it opens nothing.
 */
export function useOpenExternal(url: string | null, gate: GateStatus = 'teacher'): string | null {
  const [failed, setFailed] = useState<string | null>(null);
  const focused = useScreenFocused();
  useEffect(() => {
    if (url === null || !focused) return;
    const fail = (error: unknown): void => {
      logWarning(error);
      setFailed(url);
    };
    void browserTabPort().open(url).then(goHomeFrom(gate), fail);
  }, [url, gate, focused]);
  return failed;
}
