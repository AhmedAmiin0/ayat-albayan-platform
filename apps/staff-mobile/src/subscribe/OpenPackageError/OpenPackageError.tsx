import { openPackageConflict, openPackageOverlap } from '@ab/client-core';
import { ErrorLine } from '@ab/mobile-kit';
import { DuplicateError } from '@/subscribe/OpenPackageError/DuplicateError';
import { OverlapError } from '@/subscribe/OpenPackageError/OverlapError';
import type { OpenPackageErrorProps } from './OpenPackageError.types';

/** A save's failure; a package in the way (409 identical, 400 overlap) says so, with a way out. */
export function OpenPackageError({
  error,
  text,
  onOpen,
  onLink,
  ...actions
}: OpenPackageErrorProps) {
  const id = openPackageConflict(error);
  const overlap = openPackageOverlap(error);
  const { cancelUnpaid } = actions;
  if (id !== null) return <DuplicateError {...{ id, onOpen, onLink, cancelUnpaid }} />;
  if (overlap !== null) return <OverlapError overlap={overlap} {...actions} />;
  return <ErrorLine message={text} />;
}
