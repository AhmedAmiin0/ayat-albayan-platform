import { useEffect } from 'react';
import { browserTabPort, logWarning } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';

/**
 * Opens a lesson's own meeting link in an in-app browser tab once it is known (null: not yet, or
 * not external). Only a teacher reaches a join target, so the teacher's landing replaces the link
 * screen beneath the tab and back never returns to its spinner.
 */
export function useOpenExternal(url: string | null): void {
  useEffect(() => {
    if (url === null) return;
    void browserTabPort().open(url).catch(logWarning).finally(goHomeFrom('teacher'));
  }, [url]);
}
