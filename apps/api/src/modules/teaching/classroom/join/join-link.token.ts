import { DEFAULT_JOIN_WINDOW, roomClosesAt, type JoinWindowConfig } from '@ab/schedule';

export {
  hashLinkToken,
  looksLikeLinkToken,
  newLinkToken,
} from '@/common/infra/crypto/link-token';

/**
 * A link dies when its classroom closes (settings.join_closes_after_min after the lesson ends, at
 * creation).
 */
export const linkExpiry = (
  lesson: { ends_at: string },
  win: JoinWindowConfig = DEFAULT_JOIN_WINDOW,
): string => roomClosesAt(lesson, win);
