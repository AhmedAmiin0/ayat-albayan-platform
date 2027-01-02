import { useState } from 'react';
import { t } from '../../../lib/i18n/i18n';
import { logWarning } from '../../../lib/log/log';
import { browserTabPort } from '../browser-tab';
import type { OpenInBrowserView } from './OpenInBrowser.types';

export function useOpenInBrowser(url: string): OpenInBrowserView {
  const [failed, setFailed] = useState(false);
  const onFailed = (error: unknown) => {
    logWarning(error);
    setFailed(true);
  };
  const open = () => {
    setFailed(false);
    void browserTabPort().open(url).catch(onFailed);
  };
  return { open, problem: failed ? t.appLinks.browserFailed : null };
}
