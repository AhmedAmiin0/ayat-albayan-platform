import { useState } from 'react';
import { z } from 'zod';
import { t } from '../../../lib/i18n/i18n';
import { logWarning } from '../../../lib/log/log';
import { useTheme } from '../../../theme';
import { useAnnounce } from '../../feedback/use-announce';
import { browserTabPort } from '../browser-tab';
import { invalidLinkReasonSchema } from './invalid-link.schemas';
import type { InvalidLinkScreenProps, InvalidLinkScreenView } from './InvalidLinkScreen.types';

const BODY = z.record(invalidLinkReasonSchema, z.string()).readonly().decode({
  gone: t.appLinks.invalidBody,
  wrongAccount: t.appLinks.wrongAccountBody,
  notOpened: t.appLinks.notOpenedBody,
  lessonNotOpened: t.appLinks.lessonNotOpenedBody,
  meetingNotOpened: t.appLinks.meetingNotOpenedBody,
});

export function useInvalidLinkScreen({
  url,
  reason = 'gone',
  onRetry,
  onSignOut,
}: InvalidLinkScreenProps): InvalidLinkScreenView {
  const { color } = useTheme();
  const body = BODY[reason];
  useAnnounce(body);
  const [failed, setFailed] = useState(false);
  const onFailed = (error: unknown) => {
    logWarning(error);
    setFailed(true);
  };
  const openInBrowser = () => {
    setFailed(false);
    void browserTabPort().open(url).catch(onFailed);
  };
  return {
    color,
    body,
    openInBrowser,
    problem: failed ? t.appLinks.browserFailed : null,
    retry: onRetry,
    signOut: onSignOut,
  };
}
