import type { InvalidLinkScreenProps } from '@ab/mobile-kit';

/** The invalid-link screen's link, its reason and, when nobody answered, the way to try again. */
export type LinkFailure = Pick<InvalidLinkScreenProps, 'url' | 'reason' | 'onRetry'>;
