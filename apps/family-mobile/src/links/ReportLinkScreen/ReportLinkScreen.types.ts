import type { ReportPageView } from '@ab/shared';
import type { UseQueryResult } from '@tanstack/react-query';

export interface ReportLinkScreenView {
  page: UseQueryResult<ReportPageView>;
  /** Malformed, unknown, another family's or withdrawn: the invalid-link screen. */
  invalid: boolean;
  subtitle: string | undefined;
  /** The https link the route came from, for the invalid screen's browser fallback. */
  linkUrl: string;
  goHome: () => void;
}
