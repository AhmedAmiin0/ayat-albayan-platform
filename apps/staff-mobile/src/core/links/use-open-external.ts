import { useEffect, useState } from 'react';
import { browserTabPort, logWarning, type GateStatus } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';

/**
 * Opens a lesson's own meeting link, or a meeting's web page, in an in-app browser tab once it is
 * known (null: not yet, or not external). The reader's landing (only a teacher reaches a lesson's
 * target) replaces the link screen beneath the tab, so back never returns to its spinner. A tab
 * that cannot open keeps the link screen and answers the link, for the invalid-link screen's
 * browser action.
 */
export function useOpenExternal(url: string | null, gate: GateStatus = 'teacher'): string | null {
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (url === null) return;
    const fail = (error: unknown): void => {
      logWarning(error);
      setFailed(url);
    };
    void browserTabPort().open(url).then(goHomeFrom(gate), fail);
  }, [url, gate]);
  return failed;
}
