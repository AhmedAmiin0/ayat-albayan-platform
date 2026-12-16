import { useId } from 'react';
import { t } from '@ab/web-kit';

/** The alert's words and its title id, unique per mount. */
export function usePriceChanged() {
  return { pc: t.priceVersions.priceChanged, titleId: useId() };
}
