import { z } from 'zod';
import { t } from '../../../lib/i18n/i18n';
import { useTheme } from '../../../theme';
import { useAnnounce } from '../../feedback/use-announce';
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
  reason = 'gone',
  onRetry,
  onSignOut,
}: InvalidLinkScreenProps): InvalidLinkScreenView {
  const { color } = useTheme();
  const body = BODY[reason];
  useAnnounce(body);
  return { color, body, retry: onRetry, signOut: onSignOut };
}
