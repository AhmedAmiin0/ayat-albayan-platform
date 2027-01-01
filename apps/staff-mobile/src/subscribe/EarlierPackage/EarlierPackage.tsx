import { ErrorLine } from '@ab/mobile-kit';
import { madeEarlierText } from './made-earlier-text';
import type { EarlierPackageProps } from './EarlierPackage.types';

/** Said in place of «saved»: which package exists by now, and that the chosen one was not made. */
export function EarlierPackage({ made }: EarlierPackageProps) {
  return made ? <ErrorLine message={madeEarlierText(made)} /> : null;
}
