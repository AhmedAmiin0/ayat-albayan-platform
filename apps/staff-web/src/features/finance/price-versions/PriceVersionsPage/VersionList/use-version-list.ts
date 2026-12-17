import { useId } from 'react';
import { t } from '@ab/web-kit';

/** The list's words and its heading id, unique per mount so two lists never share a label. */
export function useVersionList() {
  return { w: t.priceVersions, headingId: useId() };
}
