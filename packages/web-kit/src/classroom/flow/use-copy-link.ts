import { useState } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { CopiedLinkProps } from './CopiedLink';

const COPIED = { note: t.classroom.inApp.copied, byHand: null };

/** Copies the page's own address, for a browser the page cannot open by itself. */
export function useCopyLink(href: string) {
  const [copied, setCopied] = useState<CopiedLinkProps>({ note: '', byHand: null });
  // An http page or an old WebView has no clipboard: the link is then shown to copy by hand.
  const copyLink = () =>
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(href))
      .then(
        () => setCopied(COPIED),
        () => setCopied({ note: t.classroom.inApp.copyFailed, byHand: href }),
      );
  return { copied, copyLink };
}
