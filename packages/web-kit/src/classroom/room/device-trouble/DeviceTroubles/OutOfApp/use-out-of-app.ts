import { chromeIntentUrl, handToChrome } from '@ab/web-kit/classroom/flow/InAppNotice';
import { useCopyLink } from '@ab/web-kit/classroom/flow/use-copy-link';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { OutOfAppProps } from './OutOfApp.types';

const { openChrome, copyLink: copyWords } = t.classroom.inApp;

export function useOutOfApp({ onLeave }: OutOfAppProps) {
  const { href } = window.location;
  const { copied, copyLink } = useCopyLink(href);
  const chrome = chromeIntentUrl(navigator.userAgent, href);
  const way =
    chrome === null
      ? { label: copyWords, go: copyLink }
      : { label: openChrome, go: () => handToChrome(chrome, onLeave) };
  return { copied, way };
}
