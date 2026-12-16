import { z } from 'zod';
import { t } from '../../../lib/i18n/i18n';
import { logWarning } from '../../../lib/log/log';
import { useTheme } from '../../../theme';
import { browserTabPort } from '../browser-tab';
import { invalidLinkReasonSchema } from './invalid-link.schemas';
import type { InvalidLinkScreenProps, InvalidLinkScreenView } from './InvalidLinkScreen.types';

const BODY = z.record(invalidLinkReasonSchema, z.string()).readonly().decode({
  gone: t.appLinks.invalidBody,
  wrongAccount: t.appLinks.wrongAccountBody,
});

export function useInvalidLinkScreen({
  url,
  reason = 'gone',
  onSignOut,
}: InvalidLinkScreenProps): InvalidLinkScreenView {
  const { color } = useTheme();
  return {
    color,
    body: BODY[reason],
    openInBrowser: () => void browserTabPort().open(url).catch(logWarning),
    signOut: onSignOut,
  };
}
