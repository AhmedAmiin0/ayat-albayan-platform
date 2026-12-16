import { useEffect, useState } from 'react';
import { browserTabPort, logWarning } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';

/**
 * Opens a lesson's own meeting link in an in-app browser tab once it is known (null: not yet, or
 * not external). Only a teacher reaches a join target, so the teacher's landing replaces the link
 * screen beneath the tab and back never returns to its spinner. A tab that cannot open keeps the
 * link screen and answers the meeting link, for the invalid-link screen's browser action.
 */
export function useOpenExternal(url: string | null): string | null {
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (url === null) return;
    const fail = (error: unknown): void => {
      logWarning(error);
      setFailed(url);
    };
    void browserTabPort().open(url).then(goHomeFrom('teacher'), fail);
  }, [url]);
  return failed;
}
