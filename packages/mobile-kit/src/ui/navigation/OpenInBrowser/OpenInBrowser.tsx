import { t } from '../../../lib/i18n/i18n';
import { ErrorLine } from '../../feedback/ErrorLine';
import { Button } from '../../primitives/Button';
import type { OpenInBrowserProps } from './OpenInBrowser.types';
import { useOpenInBrowser } from './use-open-in-browser';

/** docs/72 Part 6: a claimed link's way out of the app, and a line under it when none opened. */
export function OpenInBrowser({ url, variant }: OpenInBrowserProps) {
  const { open, problem } = useOpenInBrowser(url);
  return (
    <>
      <Button variant={variant} label={t.appLinks.openInBrowser} onPress={open} />
      {problem ? <ErrorLine message={problem} /> : null}
    </>
  );
}
