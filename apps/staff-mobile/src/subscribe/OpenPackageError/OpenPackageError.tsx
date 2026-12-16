import { openPackageConflict, openPackageOverlap } from '@ab/client-core';
import { ErrorLine } from '@ab/mobile-kit';
import { DuplicateError } from '@/subscribe/OpenPackageError/DuplicateError';
import { OverlapError } from '@/subscribe/OpenPackageError/OverlapError';
import { priceChangedText } from '@/subscribe/price-changed';
import type { OpenPackageErrorProps } from './OpenPackageError.types';

/**
 * A save's failure; a package in the way (409 identical, 400 overlap) says so, with a way out,
 * and a price moved by a newer version says the new price.
 */
export function OpenPackageError({ error, text, onOpen, ...actions }: OpenPackageErrorProps) {
  const id = openPackageConflict(error);
  const overlap = openPackageOverlap(error);
  const changed = priceChangedText(error);
  const { cancelUnpaid } = actions;
  if (id !== null) return <DuplicateError {...{ id, onOpen, cancelUnpaid }} />;
  if (overlap !== null) return <OverlapError overlap={overlap} {...actions} />;
  return <ErrorLine message={changed ?? text} />;
}
